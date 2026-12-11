import subprocess, json, pathlib
r = pathlib.Path(__file__).parent
subprocess.run(["npx", "esbuild", "src/app.js", "--bundle", "--minify", "--format=iife", "--target=es2020", "--outfile=out/app.js"], cwd=r, check=True)
js = (r / "out/app.js").read_text()
assert "</script" not in js.lower()
html = (r / "src/page.html").read_text().replace("/*APP*/", js)
(r / "dist").mkdir(exist_ok=True); (r / "dist/index.html").write_text(html)
(r / "dist/manifest.webmanifest").write_text(json.dumps({"name": "Sears Tower – model dimensions", "short_name": "Sears Tower", "start_url": ".", "display": "standalone", "background_color": "#eef1f5", "theme_color": "#eef1f5", "icons": [{"src": "icon.png", "sizes": "512x512", "type": "image/png"}]}, indent=1))
print(len(html))
