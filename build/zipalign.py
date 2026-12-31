"""Φτιάχνει το APK με στοίχιση 4 bytes στα ασυμπίεστα αρχεία (το θέλει το Android 11 και μετά για το resources.arsc)"""
import sys, zipfile, os
src, dex, out = sys.argv[1], sys.argv[2], sys.argv[3]
STORE = ('.arsc', '.woff2', '.png', '.webp')
zin = zipfile.ZipFile(src); items = [(i.filename, zin.read(i.filename)) for i in zin.infolist()]
items.insert(1, ('classes.dex', open(dex, 'rb').read()))
if os.path.exists(out): os.remove(out)
z = zipfile.ZipFile(out, 'w')
for name, data in items:
    zi = zipfile.ZipInfo(name, (2026, 12, 31, 0, 0, 0)); zi.external_attr = 0o644 << 16
    zi.compress_type = zipfile.ZIP_STORED if name.endswith(STORE) else zipfile.ZIP_DEFLATED
    if zi.compress_type == zipfile.ZIP_STORED:
        off = z.fp.tell() + 30 + len(name.encode()); zi.extra = b'\0' * ((4 - off % 4) % 4)
    z.writestr(zi, data)
z.close(); print(len(items), 'αρχεία', os.path.getsize(out) // 1024, 'KB')
