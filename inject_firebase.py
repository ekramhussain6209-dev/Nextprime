import os
import re

# Agar firebase-auth.js kisi folder mein hai toh path change karein (e.g. "js/firebase-auth.js")
JS_FILE = "firebase-auth.js"

def add_script_to_html():
    updated_count = 0

    for root, _, files in os.walk("."):
        # Hidden folders (.git, .github) aur node_modules ko skip karein
        if any(part.startswith(".") or part == "node_modules" for part in root.split(os.sep)):
            continue

        for file in files:
            if file.endswith(".html"):
                filepath = os.path.join(root, file)

                with open(filepath, "r", encoding="utf-8") as f:
                    content = f.read()

                # Agar script pehle se added hai toh skip karein
                if JS_FILE in content:
                    continue

                # Root aur subfolders ke liye sahi relative path banayein
                rel_path = os.path.relpath(JS_FILE, os.path.dirname(filepath)).replace("\\", "/")
                script_tag = f'  <script type="module" src="{rel_path}"></script>\n'

                # </body> se theek pehle script inject karein
                if re.search(r"</body>", content, re.IGNORECASE):
                    new_content = re.sub(
                        r"</body>",
                        f"{script_tag}</body>",
                        content,
                        count=1,
                        flags=re.IGNORECASE,
                    )
                else:
                    new_content = content + f"\n{script_tag}"

                with open(filepath, "w", encoding="utf-8") as f:
                    f.write(new_content)

                print(f"Updated: {filepath}")
                updated_count += 1

    print(f"Total HTML files updated: {updated_count}")

if __name__ == "__main__":
    add_script_to_html()
