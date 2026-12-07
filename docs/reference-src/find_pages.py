# Usage: python3 find_pages.py doc.pdf toc.json pages.json
# Finds the page of each TOC heading (in order), skipping the TOC pages themselves.
import json, re, subprocess, sys

pdf, toc_path, out = sys.argv[1:4]
toc = json.load(open(toc_path))
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
norm = lambda s: re.sub(r"\s+", " ", s.replace("—", "-").replace("–", "-").replace("`", "").replace("**", "")).strip().lower()
texts = []
for p in range(1, n + 1):
    t = subprocess.run(["pdftotext", "-layout", "-f", str(p), "-l", str(p), pdf, "-"], capture_output=True, text=True).stdout
    texts.append([norm(l) for l in t.splitlines() if l.strip()])

# body starts at the page whose first line is the first heading ("overview")
start = next(i for i, ls in enumerate(texts) if ls and ls[0].startswith(norm(toc[0]["text"])))
res, cur, missing = [], start, []
for e in toc:
    h = norm(e["text"])
    found = None
    # exact line match first, so a body line that merely starts with a short heading ("Tables") is not taken
    for p in range(cur, n):
        if any(l == h for l in texts[p]):
            found = p; break
    if found is None:
        for p in range(cur, n):
            if any(l.startswith(h) for l in texts[p]):
                found = p; break
    if found is None:
        # fall back to a looser match (heading wrapped over two lines)
        for p in range(cur, n):
            if h[:40] in " ".join(texts[p]):
                found = p; break
    if found is None:
        missing.append(e["text"]); res.append("")
    else:
        res.append(found + 1); cur = found
json.dump(res, open(out, "w"))
print("pages", n, "body starts", start + 1, "missing", missing)
