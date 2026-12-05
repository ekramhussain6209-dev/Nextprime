document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const root = document.documentElement;
  const savedTheme = localStorage.getItem("nextprime-theme") || "dark";
  root.setAttribute("data-theme", savedTheme);

  const themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    themeBtn.textContent = savedTheme === "dark" ? "☀️" : "🌙";
    themeBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("nextprime-theme", next);
      themeBtn.textContent = next === "dark" ? "☀️" : "🌙";
    });
  }

  const menuBtn = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
  }

  const backBtn = document.getElementById("backToTop");
  if (backBtn) {
    window.addEventListener("scroll", () => {
      backBtn.style.display = window.scrollY > 350 ? "block" : "none";
    });
    backBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  const posts = Array.isArray(window.NEXTPRIME_POSTS) ? window.NEXTPRIME_POSTS : [];

  const postsGrid = document.getElementById("postsGrid");
  const totalPostsCount = document.getElementById("totalPostsCount");
  if (totalPostsCount) totalPostsCount.textContent = posts.length + "+";

  if (postsGrid) {
    let activeCategory = "all";
    let searchQuery = "";

    const renderPosts = () => {
      const filtered = posts.filter((post) => {
        const matchesCat = activeCategory === "all" || post.category.toLowerCase() === activeCategory.toLowerCase();
        const matchesSearch =
          post.title.toLowerCase().includes(searchQuery) ||
          post.summary.toLowerCase().includes(searchQuery) ||
          post.category.toLowerCase().includes(searchQuery);
        return matchesCat && matchesSearch;
      });

      if (filtered.length === 0) {
        postsGrid.innerHTML = `<p style="color:var(--text-muted);">No matching posts found. Try another keyword or category.</p>`;
        return;
      }

      postsGrid.innerHTML = filtered
        .map(
          (post) => `
        <article class="post-card">
          <div>
            <div class="post-card-top">
              <span class="dir-cat">${post.category}</span>
              <span>${post.date} • ${post.readtime || "3 min read"}</span>
            </div>
            <h3><a href="${post.url}">${post.title}</a></h3>
            <p>${post.summary}</p>
          </div>
          <a href="${post.url}" class="read-more">Read Full Post →</a>
        </article>`
        )
        .join("");
    };

    renderPosts();

    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderPosts();
      });
    }

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeCategory = btn.getAttribute("data-category");
        renderPosts();
      });
    });
  }

  const autoDir = document.getElementById("autoPostsDirectory");
  if (autoDir) {
    const dirTotalCount = document.getElementById("dirTotalCount");
    const dirLastUpdated = document.getElementById("dirLastUpdated");
    const coreCount = document.querySelectorAll("#corePagesList .dir-item").length;

    if (dirTotalCount) dirTotalCount.textContent = coreCount + posts.length;
    if (dirLastUpdated && posts.length > 0) dirLastUpdated.textContent = posts[0].date;

    const renderDirectory = (query = "") => {
      const q = query.trim().toLowerCase();
      const filtered = posts.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.url.toLowerCase().includes(q) ||
          p.date.toLowerCase().includes(q)
      );

      autoDir.innerHTML = filtered
        .map(
          (post) => `
        <a href="${post.url}" class="dir-item">
          <div>
            <span class="dir-cat">${post.category}</span>
            <span style="font-size:0.82rem; color:var(--text-muted); margin-left:0.5rem;">📅 ${post.date} • ⏱ ${post.readtime || "3 min read"}</span>
            <h3>${post.title}</h3>
            <span class="dir-url">/${post.url}</span>
          </div>
          <span class="dir-arrow">Read →</span>
        </a>`
        )
        .join("");
    };

    renderDirectory();

    const dirSearchInput = document.getElementById("dirSearchInput");
    if (dirSearchInput) {
      dirSearchInput.addEventListener("input", (e) => renderDirectory(e.target.value));
    }
  }

  const tocContainer = document.getElementById("tocContainer");
  const articleBody = document.getElementById("articleBody");
  if (tocContainer && articleBody) {
    const headings = articleBody.querySelectorAll("h2");
    if (headings.length > 0) {
      let tocHtml = "<strong>📑 Table of Contents</strong><ul>";
      headings.forEach((h2, idx) => {
        const id = "section-" + (idx + 1);
        h2.id = id;
        tocHtml += `<li><a href="#${id}">${h2.textContent}</a></li>`;
      });
      tocHtml += "</ul>";
      tocContainer.innerHTML = tocHtml;
    } else {
      tocContainer.style.display = "none";
    }
  }

  const copyLinkBtn = document.getElementById("copyLinkBtn");
  if (copyLinkBtn) {
    copyLinkBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(window.location.href);
      copyLinkBtn.textContent = "✅ Link Copied!";
      setTimeout(() => (copyLinkBtn.textContent = "🔗 Copy Post Link"), 2000);
    });
  }
});
