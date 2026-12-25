"""Uygulama simgesi: python3 tools/simge/yap.py resim.jpg  →  Android simgeleri, favicon ve 512'lik Play simgesi."""
import sys, os, cv2, numpy as np
from PIL import Image, ImageOps, ImageDraw
im = ImageOps.exif_transpose(Image.open(sys.argv[1])).convert('RGB'); R = 'android/res/'
fit = lambda n: im.resize((n, n), Image.LANCZOS)
def masked(n, round_):
    m = Image.new('L', (n * 4, n * 4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), n * 2 if round_ else n * .8, 255); a = fit(n).convert('RGBA'); a.putalpha(m.resize((n, n), Image.LANCZOS)); return a
# adaptive: phones show the middle 72 of 108 dp and may cut it to a circle, so the picture takes 67 dp and its edges are mirrored outwards
n = 432; k = round(n * 67 / 108); p = (n - k) // 2; big = cv2.copyMakeBorder(np.array(fit(k)), p, n - k - p, p, n - k - p, cv2.BORDER_REFLECT_101)
os.makedirs(R + 'drawable-xxxhdpi', exist_ok=True); os.makedirs(R + 'mipmap-anydpi-v26', exist_ok=True); Image.fromarray(big).save(R + 'drawable-xxxhdpi/ic_art.png')
for f in ('ic_launcher', 'ic_launcher_round'):
    open(R + f'mipmap-anydpi-v26/{f}.xml', 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@drawable/ic_art"/><foreground android:drawable="@android:color/transparent"/></adaptive-icon>\n')
    for d, s in dict(mdpi=48, hdpi=72, xhdpi=96, xxhdpi=144, xxxhdpi=192).items(): masked(s, 'round' in f).save(R + f'mipmap-{d}/{f}.png')
fit(512).save('tools/simge/simge-512.png'); masked(128, False).save('web/favicon.png')
v = Image.fromarray(big).crop((72, 72, 360, 360)); m = Image.new('L', v.size); ImageDraw.Draw(m).ellipse((0, 0, 287, 287), fill=255); o = Image.new('RGB', (596, 288), 'white'); o.paste(v, (0, 0), m); o.paste(v, (308, 0)); o.save('/tmp/simge-onizleme.png')
