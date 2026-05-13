import os
import re
import base64

# Configuration
input_file = "Home.html"
output_dir = "frontend"
images_dir = os.path.join(output_dir, "images")
css_dir = os.path.join(output_dir, "css")
js_dir = os.path.join(output_dir, "js")

os.makedirs(images_dir, exist_ok=True)
os.makedirs(css_dir, exist_ok=True)
os.makedirs(js_dir, exist_ok=True)

with open(input_file, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Extract Scripts
scripts = []
def script_replacer(match):
    scripts.append(match.group(1))
    return '<script src="js/app.js"></script>'

# Find all scripts. Note: SingleFile often puts many scripts at the end or inline.
# We'll collect them all and replace them with a single reference or multiple if needed.
# But the user asked for ONE app.js.
content = re.sub(r'<script\b[^>]*>(.*?)</script>', script_replacer, content, flags=re.DOTALL)
with open(os.path.join(js_dir, "app.js"), "w", encoding="utf-8") as f:
    f.write("\n\n/* --- Next Script --- */\n\n".join(scripts))

# 2. Extract Styles
styles = []
def style_replacer(match):
    styles.append(match.group(1))
    return '<link rel="stylesheet" href="css/style.css">'

content = re.sub(r'<style\b[^>]*>(.*?)</style>', style_replacer, content, flags=re.DOTALL)
combined_css = "\n\n/* --- Next Style --- */\n\n".join(styles)

# 3. Handle Base64 in CSS and HTML
# We merge them to handle replacements consistently
full_data = {
    "html": content,
    "css": combined_css
}

image_registry = []
base64_pattern = r'data:(?P<mime>[^;]+);base64,(?P<data>[A-Za-z0-9+/=]+)'

def get_extension(mime):
    mapping = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/gif": "gif",
        "image/svg+xml": "svg",
        "image/webp": "webp",
        "application/x-font-woff": "woff",
        "application/font-woff": "woff",
        "font/woff": "woff",
        "font/woff2": "woff2"
    }
    return mapping.get(mime, "bin")

def process_base64(text, source_name):
    def repl(match):
        mime = match.group("mime")
        b64_data = match.group("data")
        
        # Check if already registered
        for item in image_registry:
            if item["data"] == b64_data:
                return f"images/{item['filename']}"
        
        ext = get_extension(mime)
        idx = len(image_registry) + 1
        filename = f"img_{idx:03d}.{ext}"
        
        image_registry.append({
            "idx": idx,
            "filename": filename,
            "mime": mime,
            "data": b64_data,
            "source": source_name,
            "size": len(b64_data)
        })
        
        # Save file
        try:
            with open(os.path.join(images_dir, filename), "wb") as img_f:
                img_f.write(base64.b64decode(b64_data))
        except Exception as e:
            print(f"Error decoding {filename}: {e}")
            
        return f"images/{filename}"

    return re.sub(base64_pattern, repl, text)

# Process CSS first (often contains many base64)
full_data["css"] = process_base64(full_data["css"], "style.css")
# Process HTML
full_data["html"] = process_base64(full_data["html"], "index.html")

# Write final files
with open(os.path.join(output_dir, "index.html"), "w", encoding="utf-8") as f:
    f.write(full_data["html"])

with open(os.path.join(css_dir, "style.css"), "w", encoding="utf-8") as f:
    f.write(full_data["css"])

# Report results
# Report results to a file to avoid console encoding issues
with open("refactor_report.txt", "w", encoding="utf-8") as rf:
    rf.write("### IMAGE STATISTICS ###\n")
    rf.write("| STT | Tên file | Loại | Kích thước gốc (base64) | Tìm thấy ở đâu |\n")
    rf.write("|---|---|---|---|---|\n")
    for item in image_registry:
        rf.write(f"| {item['idx']} | {item['filename']} | {item['mime']} | {item['size']} | {item['source']} |\n")

    rf.write("\n### BASE64 DATA LIST ###\n")
    for item in image_registry:
        rf.write(f"frontend/images/{item['filename']} -> {item['data']}\n")

print("Refactor complete. Report saved to refactor_report.txt")
