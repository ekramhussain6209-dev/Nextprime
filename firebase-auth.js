import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Login page (index.html) par is script ko skip karein
if (!document.getElementById("auth-form")) {
  const firebaseConfig = {
    apiKey: "AIzaSyCmQmL5jK1VXAkrNjd1r50qBE8-tHaqDc0",
    authDomain: "next-prime-ad75f.firebaseapp.com",
    projectId: "next-prime-ad75f",
    storageBucket: "next-prime-ad75f.firebasestorage.app",
    messagingSenderId: "1001415555975",
    appId: "1:1001415555975:web:c19a60bcd0d715b2fc3122",
    measurementId: "G-MVT3MF3FQP"
  };

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  let currentUser = null;

  // Jin domains ke links ko login ke bina lock rakhna hai
  const PROTECTED_DOMAINS = [
    "drive.google.com",
    "docs.google.com",
    "mediafire.com",
    "mega.nz"
  ];

  function isProtectedLink(anchor) {
    if (anchor.classList.contains("protected-link") || anchor.hasAttribute("download")) {
      return true;
    }
    const url = anchor.dataset.lockedUrl || anchor.href || "";
    return PROTECTED_DOMAINS.some((domain) => url.includes(domain));
  }

  // Bina login kiye links lock karein aur 🔒 icon lagayein
  function lockAllDownloadLinks() {
    document.querySelectorAll("a").forEach((a) => {
      if (isProtectedLink(a)) {
        if (!a.dataset.lockedUrl) {
          a.dataset.lockedUrl = a.href;
        }
        if (!a.dataset.originalHtml) {
          a.dataset.originalHtml = a.innerHTML;
        }
        a.href = "#login-to-download";
        a.removeAttribute("target");

        if (!a.dataset.isLocked) {
          a.innerHTML = `🔒 ${a.dataset.originalHtml}`;
          a.dataset.isLocked = "true";
        }
      }
    });
  }

  // Login hone ke baad 🔒 icon hatayein aur asli Drive link chalu karein
  function unlockAllDownloadLinks() {
    document.querySelectorAll("a[data-locked-url]").forEach((a) => {
      a.href = a.dataset.lockedUrl;
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");

      if (a.dataset.originalHtml) {
        a.innerHTML = a.dataset.originalHtml;
      }
      delete a.dataset.isLocked;
    });
  }

  // Page load hote hi saare links lock rakhein
  lockAllDownloadLinks();

  // Agar page par koi link baad mein JS se load ho toh use bhi auto-lock karein
  const observer = new MutationObserver(() => {
    if (!currentUser) {
      lockAllDownloadLinks();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Bina login link click karne par login page par bhejein
  document.addEventListener("click", (e) => {
    const anchor = e.target.closest("a");
    if (!anchor) return;

    if (isProtectedLink(anchor) && !currentUser) {
      e.preventDefault();
      localStorage.setItem("np_redirect_after_login", window.location.href);
      alert("Is file ko download karne ke liye pehle Sign In / Login karein!");
      window.location.href = "/index.html";
    }
  });

  // Floating Signed-In Status Badge
  const badge = document.createElement("div");
  badge.id = "np-auth-status";
  badge.style.cssText = `
    position: fixed;
    bottom: 16px;
    right: 16px;
    z-index: 99999;
    background: #111827;
    color: #f8fafc;
    border: 1px solid #334155;
    padding: 8px 14px;
    border-radius: 999px;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 13px;
    display: none;
    align-items: center;
    gap: 10px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.45);
  `;
  document.body.appendChild(badge);

  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    badge.style.display = "flex";

    if (user) {
      unlockAllDownloadLinks();

      let displayName = user.email;
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data().name) {
          displayName = snap.data().name;
        }
      } catch (e) {
        console.error("Profile fetch error:", e);
      }

      badge.innerHTML = `
        <span style="width:8px; height:8px; background:#22c55e; border-radius:50%; display:inline-block;"></span>
        <span>Signed in: <strong>${displayName}</strong></span>
        <button id="np-logout-btn" style="
          background:#dc2626; color:#fff; border:none; padding:4px 10px;
          border-radius:999px; font-size:12px; font-weight:600; cursor:pointer;
        ">Logout</button>
      `;

      document.getElementById("np-logout-btn").onclick = async () => {
        await signOut(auth);
        window.location.reload();
      };
    } else {
      lockAllDownloadLinks();

      badge.innerHTML = `
        <span style="color:#94a3b8;">Not signed in</span>
        <a href="/index.html" onclick="localStorage.setItem('np_redirect_after_login', window.location.href)" style="
          background:#2563eb; color:#fff; text-decoration:none; padding:4px 12px;
          border-radius:999px; font-size:12px; font-weight:600;
        ">Sign In</a>
      `;
    }
  });
}
