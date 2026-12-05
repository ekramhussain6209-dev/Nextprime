import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCmQmL5jK1VXAkrNjd1r50qBE8-tHaqDc0",
  authDomain: "next-prime-ad75f.firebaseapp.com",
  projectId: "next-prime-ad75f",
  storageBucket: "next-prime-ad75f.firebasestorage.app",
  messagingSenderId: "1001415555975",
  appId: "1:1001415555975:web:c19a60bcd0d715b2fc3122",
  measurementId: "G-MVT3MF3FQP"
};

// 1. Render UI immediately before network/analytics calls
function injectAuthUI() {
  if (document.getElementById("fb-auth-container")) return;

  const style = document.createElement("style");
  style.textContent = `
    #fb-auth-bar {
      position: fixed; bottom: 18px; right: 18px; z-index: 99999;
      font-family: system-ui, -apple-system, sans-serif;
    }
    #fb-open-btn, #fb-logout-btn {
      background: #2563eb; color: #fff; border: 1px solid rgba(255,255,255,0.15);
      padding: 10px 18px; border-radius: 999px; cursor: pointer;
      font-weight: 600; font-size: 14px; box-shadow: 0 6px 20px rgba(37,99,235,0.4);
    }
    #fb-logout-btn { background: #dc2626; margin-left: 8px; padding: 6px 12px; font-size: 12px; }
    #fb-user-badge {
      background: #0f172a; color: #f8fafc; border: 1px solid #334155;
      padding: 8px 14px; border-radius: 999px; font-size: 13px;
      display: inline-flex; align-items: center; box-shadow: 0 6px 20px rgba(0,0,0,0.4);
    }
    #fb-modal-overlay {
      display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.75);
      z-index: 100000; align-items: center; justify-content: center;
      font-family: system-ui, -apple-system, sans-serif; padding: 16px;
    }
    #fb-modal-box {
      background: #0f172a; color: #f8fafc; border: 1px solid #1e293b;
      width: 100%; max-width: 360px; padding: 24px; border-radius: 14px;
      position: relative; box-shadow: 0 15px 35px rgba(0,0,0,0.5);
    }
    #fb-close-btn {
      position: absolute; top: 12px; right: 14px; background: none;
      border: none; font-size: 22px; cursor: pointer; color: #94a3b8;
    }
    .fb-tabs { display: flex; gap: 8px; margin-bottom: 16px; }
    .fb-tab {
      flex: 1; padding: 9px; border: 1px solid #334155; background: #1e293b;
      color: #cbd5e1; border-radius: 8px; cursor: pointer; font-weight: 600;
    }
    .fb-tab.active { background: #2563eb; color: #fff; border-color: #2563eb; }
    #fb-modal-box input {
      width: 100%; box-sizing: border-box; padding: 11px; margin: 8px 0;
      background: #1e293b; color: #fff; border: 1px solid #334155;
      border-radius: 8px; font-size: 14px;
    }
    #fb-submit-btn {
      width: 100%; padding: 11px; margin-top: 10px; background: #2563eb;
      color: #fff; border: none; border-radius: 8px; font-size: 15px;
      font-weight: 600; cursor: pointer;
    }
    #fb-msg { font-size: 13px; margin-top: 10px; text-align: center; }
  `;
  document.head.appendChild(style);

  const container = document.createElement("div");
  container.id = "fb-auth-container";
  container.innerHTML = `
    <div id="fb-auth-bar">
      <button id="fb-open-btn">Login / Sign Up</button>
      <div id="fb-user-badge" style="display:none;">
        <span id="fb-user-name">User</span>
        <button id="fb-logout-btn">Logout</button>
      </div>
    </div>

    <div id="fb-modal-overlay">
      <div id="fb-modal-box">
        <button id="fb-close-btn">&times;</button>
        <div class="fb-tabs">
          <button class="fb-tab active" id="tab-login">Login</button>
          <button class="fb-tab" id="tab-signup">Sign Up</button>
        </div>
        <input type="text" id="fb-name" placeholder="Your Name" style="display:none;">
        <input type="email" id="fb-email" placeholder="Email">
        <input type="password" id="fb-password" placeholder="Password (min 6 chars)">
        <button id="fb-submit-btn">Login</button>
        <p id="fb-msg"></p>
      </div>
    </div>
  `;
  document.body.appendChild(container);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", injectAuthUI);
} else {
  injectAuthUI();
}

// 2. Initialize Firebase safely
const app = initializeApp(firebaseConfig);
try { getAnalytics(app); } catch (e) { /* Ignore if blocked on mobile */ }
const auth = getAuth(app);
const db = getFirestore(app);

// 3. Attach UI Events
function setupAuthHandlers() {
  let mode = "login";
  const overlay = document.getElementById("fb-modal-overlay");
  const nameInput = document.getElementById("fb-name");
  const submitBtn = document.getElementById("fb-submit-btn");
  const msg = document.getElementById("fb-msg");

  document.getElementById("fb-open-btn").onclick = () => (overlay.style.display = "flex");
  document.getElementById("fb-close-btn").onclick = () => (overlay.style.display = "none");

  document.getElementById("tab-login").onclick = () => {
    mode = "login";
    document.getElementById("tab-login").classList.add("active");
    document.getElementById("tab-signup").classList.remove("active");
    nameInput.style.display = "none";
    submitBtn.textContent = "Login";
    msg.textContent = "";
  };

  document.getElementById("tab-signup").onclick = () => {
    mode = "signup";
    document.getElementById("tab-signup").classList.add("active");
    document.getElementById("tab-login").classList.remove("active");
    nameInput.style.display = "block";
    submitBtn.textContent = "Create Account";
    msg.textContent = "";
  };

  submitBtn.onclick = async () => {
    const name = nameInput.value.trim();
    const email = document.getElementById("fb-email").value.trim();
    const password = document.getElementById("fb-password").value;

    if (!email || !password || (mode === "signup" && !name)) {
      msg.style.color = "#f87171";
      msg.textContent = "Please fill in all fields.";
      return;
    }

    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, "users", cred.user.uid), {
          uid: cred.user.uid,
          name: name,
          email: email,
          createdAt: new Date().toISOString()
        });
        msg.style.color = "#4ade80";
        msg.textContent = "Account created & saved!";
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        msg.style.color = "#4ade80";
        msg.textContent = "Login successful!";
      }
      setTimeout(() => (overlay.style.display = "none"), 800);
    } catch (err) {
      msg.style.color = "#f87171";
      msg.textContent = err.message;
    }
  };

  document.getElementById("fb-logout-btn").onclick = () => signOut(auth);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupAuthHandlers);
} else {
  setupAuthHandlers();
}

// 4. Sync Logged-in State
onAuthStateChanged(auth, async (user) => {
  const openBtn = document.getElementById("fb-open-btn");
  const badge = document.getElementById("fb-user-badge");
  const userNameEl = document.getElementById("fb-user-name");
  if (!openBtn || !badge) return;

  if (user) {
    openBtn.style.display = "none";
    badge.style.display = "inline-flex";
    const snap = await getDoc(doc(db, "users", user.uid));
    userNameEl.textContent = snap.exists() ? `Hi, ${snap.data().name}` : user.email;
  } else {
    openBtn.style.display = "inline-block";
    badge.style.display = "none";
  }
});
