# Usage: python3 strip_props.py in.docx out.docx
# Removes created/modified dates and lastModifiedBy from docProps/core.xml (the document must carry no date).
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(src) as zin, zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "docProps/core.xml":
            s = data.decode("utf-8")
            s = re.sub(r"<dcterms:(created|modified)[^>]*>[^<]*</dcterms:\1>", "", s)
            s = re.sub(r"<cp:lastModifiedBy>[^<]*</cp:lastModifiedBy>", "", s)
            data = s.encode("utf-8")
        zout.writestr(item, data)
