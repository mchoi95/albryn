import sys, glob
from PIL import Image
d, out, cols = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 8
sel = sys.argv[4] if len(sys.argv) > 4 else None
fs = sorted(glob.glob(d + '/f*.jpg'))
if sel:
    a, b, st = map(int, sel.split(':')); fs = fs[a:b:st]
ims = [Image.open(f) for f in fs]
w, h = ims[0].size
s = 0.5
tw, th = int(w * s), int(h * s)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (tw * cols, th * rows))
for i, im in enumerate(ims): sheet.paste(im.resize((tw, th)), ((i % cols) * tw, (i // cols) * th))
sheet.save(out)
print(len(ims), sheet.size)
