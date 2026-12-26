# Kartenbild aus zwei Welten: links Seitenansicht in groben Punkten, rechts die Halle in 3D, schräg geteilt
import sys
from PIL import Image, ImageDraw, ImageFilter
B, H = 820, 706; links, rechts, ziel = sys.argv[1:4]; fx, fy, fw = map(float, sys.argv[4:7])
a = Image.open(links).convert('RGB'); w, h = a.size; a = a.crop((int(fx*w), int(fy*h), int((fx+fw)*w), int((fy+fw)*h))).resize((B, H), Image.LANCZOS)
r = Image.open(rechts).convert('RGB'); z = float(sys.argv[7]); sx, sy = float(sys.argv[8]), float(sys.argv[9]); r = r.resize((int(B*z), int(H*z)), Image.LANCZOS); hinten = Image.new('RGB', (B, H), (8, 7, 10)); hinten.paste(r, (int((0.745-sx*z)*B), int((0.36-sy*z)*H)))
o, u = 0.60*B, 0.36*B; G = 4; m = Image.new('L', (B*G, H*G), 0); ImageDraw.Draw(m).polygon([(0, 0), (o*G, 0), (u*G, H*G), (0, H*G)], fill=255); m = m.resize((B, H), Image.LANCZOS); hinten.paste(a, (0, 0), m)
glanz = Image.new('RGB', (B, H)); ImageDraw.Draw(glanz).line([(o, 0), (u, H)], fill=(255, 170, 90), width=16); glanz = glanz.filter(ImageFilter.GaussianBlur(12)); from PIL import ImageChops
hinten = ImageChops.add(hinten, glanz); d = ImageDraw.Draw(hinten); d.line([(o, -2), (u, H+2)], fill=(255, 236, 200), width=5); hinten.save(ziel, quality=84, optimize=True); print(ziel, hinten.size)
