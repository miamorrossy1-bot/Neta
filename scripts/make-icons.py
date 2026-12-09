# Genera los iconos PNG de la PWA (requiere: pip install pillow)
from PIL import Image, ImageDraw

def line(d, p, q, w, c):
    d.line([p, q], fill=c, width=int(w)); r = w / 2
    for x, y in (p, q): d.ellipse([x - r, y - r, x + r, y + r], fill=c)

def icon(size, path):
    S = size * 4
    im = Image.new('RGB', (S, S), '#0F172A'); d = ImageDraw.Draw(im)
    l, r, t, b, w = S * .33, S * .67, S * .30, S * .70, S * .09
    line(d, (l, b), (l, t), w, '#FFFFFF'); line(d, (r, b), (r, t), w, '#FFFFFF')
    line(d, (l, t), (r, b), w, '#10B981')
    im.resize((size, size), Image.LANCZOS).save(path)

for s, n in ((192, 'icon-192.png'), (512, 'icon-512.png'), (180, 'apple-touch-icon.png')):
    icon(s, 'public/' + n)
