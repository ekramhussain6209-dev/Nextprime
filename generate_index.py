#!/usr/bin/env python3
"""
Nextprime Flat-Structure Auto-Indexer
Scans all post-*.html files in the root directory and updates:
  1. sitemap.xml
  2. feed.xml (RSS)
  3. all-posts.html
  4. posts-data.js
  5. search-index.json
"""

import os
import re
import json
import html as html_lib
from datetime import datetime, timezone

SITE_URL = os.environ.get("SITE_URL", "https://nextprime.example.com").rstrip("/")
TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")

CORE_PAGES = [
    {"path": "", "priority": "1.0", "changefreq": "daily"},
    {"path": "all-posts.html", "priority": "0.9", "changefreq": "daily"},
    {"path": "about.html", "priority": "0.7", "changefreq": "monthly"},
    {"path": "contact.html", "priority": "0.7", "changefreq": "monthly"},
    {"path": "privacy-policy.html", "priority": "0.4", "changefreq": "yearly"},
    {"path": "terms.html", "priority": "0.4", "changefreq": "yearly"},
    {"path": "disclaimer.html", "priority": "0.4", "changefreq": "yearly"},
    {"path": "dmca.html", "priority": "0.4", "changefreq": "yearly"},
]

def extract_meta(html_text: str, name: str, default: str = "") -> str:
    pattern = rf'<meta\s+name=["\']{re.escape(name)}["\']\s+content=["\'](.*?)["\']'
    match = re.search(pattern, html_text, re.IGNORECASE | re.DOTALL)
    if match:
        return html_lib.unescape(match.group(1).strip())
    return default

def extract_title(html_text: str, fallback: str) -> str:
    meta_title = extract_meta(html_text, "post:title")
    if meta_title:
        return meta_title
    m = re.search(r"<title>(.*?)</title>", html_text, re.IGNORECASE | re.DOTALL)
    if m:
        return html_lib.unescape(m.group(1).replace("| Nextprime", "").strip())
    return fallback

def scan_posts():
    posts = []
    for filename in sorted(os.listdir(".")):
        if not (filename.startswith("post-") and filename.endswith(".html")):
            continue
        with open(filename, "r", encoding="utf-8") as f:
            content = f.read()

        title = extract_title(content, filename.replace("post-", "").replace(".html", "").replace("-", " ").title())
        category = extract_meta(content, "post:category", "General")
        date_str = extract_meta(content, "post:date", TODAY)
        readtime = extract_meta(content, "post:readtime", "3 min read")
        summary = extract_meta(content, "post:summary", extract_meta(content, "description", "Read this post on Nextprime."))

        posts.append({
            "title": title,
            "url": filename,
            "category": category,
            "date": date_str,
            "readtime": readtime,
            "summary": summary,
        })

    posts.sort(key=lambda x: x["date"], reverse=True)
    return posts

def update_posts_js(posts):
    js_content = (
        "// AUTO-GENERATED FILE — Updated automatically by generate_index.py\n"
        "window.NEXTPRIME_POSTS = " + json.dumps(posts, indent=2, ensure_ascii=False) + ";\n"
    )
    with open("posts-data.js", "w", encoding="utf-8") as f:
        f.write(js_content)

def update_search_json(posts):
    slim = [{"title": p["title"], "url": p["url"], "category": p["category"], "date": p["date"]} for p in posts]
    with open("search-index.json", "w", encoding="utf-8") as f:
        json.dump(slim, f, indent=2, ensure_ascii=False)

def update_sitemap(posts):
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for page in CORE_PAGES:
        loc = f"{SITE_URL}/{page['path']}" if page["path"] else f"{SITE_URL}/"
        lines.extend([
            "  <url>",
            f"    <loc>{loc}</loc>",
            f"    <lastmod>{TODAY}</lastmod>",
            f"    <changefreq>{page['changefreq']}</changefreq>",
            f"    <priority>{page['priority']}</priority>",
            "  </url>",
        ])

    for post in posts:
        lines.extend([
            "  <url>",
            f"    <loc>{SITE_URL}/{post['url']}</loc>",
            f"    <lastmod>{post['date']}</lastmod>",
            "    <changefreq>weekly</changefreq>",
            "    <priority>0.8</priority>",
            "  </url>",
        ])

    lines.append("</urlset>")
    with open("sitemap.xml", "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

def update_rss(posts):
    items = []
    for p in posts:
        items.extend([
            "    <item>",
            f"      <title>{html_lib.escape(p['title'])}</title>",
            f"      <link>{SITE_URL}/{p['url']}</link>",
            f"      <description>{html_lib.escape(p['summary'])}</description>",
            f"      <pubDate>{p['date']}</pubDate>",
            "    </item>",
        ])
    rss = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0">',
        "  <channel>",
        "    <title>Nextprime — Multi-Content Hub</title>",
        f"    <link>{SITE_URL}/</link>",
        "    <description>Latest tech guides, Android utilities, web coding tutorials, and AI tools by Ekram Hussain.</description>",
        "    <language>en-us</language>",
        *items,
        "  </channel>",
        "</rss>",
    ]
    with open("feed.xml", "w", encoding="utf-8") as f:
        f.write("\n".join(rss) + "\n")

def update_all_posts_html(posts):
    target = "all-posts.html"
    if not os.path.exists(target):
        return
    with open(target, "r", encoding="utf-8") as f:
        content = f.read()

    items_html = []
    for p in posts:
        items_html.append(
            f'          <a href="{p["url"]}" class="dir-item">\n'
            f'            <div>\n'
            f'              <span class="dir-cat">{html_lib.escape(p["category"])}</span>\n'
            f'              <span style="font-size:0.82rem; color:var(--text-muted); margin-left:0.5rem;">📅 {p["date"]} • ⏱ {html_lib.escape(p["readtime"])}</span>\n'
            f'              <h3>{html_lib.escape(p["title"])}</h3>\n'
            f'              <span class="dir-url">/{p["url"]}</span>\n'
            f'            </div>\n'
            f'            <span class="dir-arrow">Read →</span>\n'
            f'          </a>'
        )

    replacement = (
        "<!-- AUTO-GENERATED-POSTS-START -->\n"
        '        <div class="dir-list" id="autoPostsDirectory">\n'
        + "\n".join(items_html)
        + "\n        </div>\n"
        "        <!-- AUTO-GENERATED-POSTS-END -->"
    )

    pattern = r"<!-- AUTO-GENERATED-POSTS-START -->.*?<!-- AUTO-GENERATED-POSTS-END -->"
    updated = re.sub(pattern, replacement, content, flags=re.DOTALL)
    with open(target, "w", encoding="utf-8") as f:
        f.write(updated)

if __name__ == "__main__":
    all_posts = scan_posts()
    update_posts_js(all_posts)
    update_search_json(all_posts)
    update_sitemap(all_posts)
    update_rss(all_posts)
    update_all_posts_html(all_posts)
    print(f"Indexed {len(all_posts)} posts successfully!")
