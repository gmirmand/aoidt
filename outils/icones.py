# Icônes de prio. : le mot et un point d'exclamation en cire (couleurs de la lampe de prio.) ; pour l'onglet, le « ! » seul. Lancer depuis la racine : python3 outils/icones.py
import base64
from PIL import Image
from playwright.sync_api import sync_playwright
font = base64.b64encode(open('public/fonts/funnel-display-latin.woff2', 'rb').read()).decode()
PAL = ['#afae29', '#2ab172', '#30bfbf', '#34c9f8']
GOO = '<filter id="f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="{s}"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11"/></filter>'
def grad(x1, y1, x2, y2):
    return f'<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{PAL[0]}"/><stop offset=".42" stop-color="{PAL[1]}"/><stop offset=".74" stop-color="{PAL[2]}"/><stop offset="1" stop-color="{PAL[3]}"/></linearGradient>'
def bang(x, top, h, w):
    # trait qui s'affine vers le bas, puis le point
    k = h / 170
    cs = [(0, 34), (40, 30), (78, 25), (112, 20), (140, 15)]
    s = ''.join(f'<circle cx="{x}" cy="{top + dy * k:.1f}" r="{r * w:.1f}"/>' for dy, r in cs)
    return s + f'<circle cx="{x}" cy="{top + 206 * k:.1f}" r="{27 * w:.1f}"/>'
def app(scale):
    return f'''<html><head><style>@font-face{{font-family:F;src:url(data:font/woff2;base64,{font}) format('woff2');font-weight:300 800}}
    html,body{{margin:0;width:1024px;height:1024px;background:#0d0c11;overflow:hidden}}
    .a{{position:absolute;inset:0;transform:scale({scale});transform-origin:50% 50%}}
    .t{{position:absolute;left:128px;top:330px;font:800 330px/1 F;letter-spacing:-.04em;color:#efeaf6}}</style></head>
    <body><div class="a"><span class="t">prio</span>
    <svg style="position:absolute;left:0;top:0" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>{grad(0, 350, 0, 610)}{GOO.format(s=7)}</defs>
    <g filter="url(#f)" fill="url(#g)">{bang(822, 378, 170, 1)}</g></svg>
    </div></body></html>'''
TAB = f'''<html><body style="margin:0;background:transparent"><svg width="512" height="512" viewBox="0 0 200 200">
<rect width="200" height="200" rx="44" fill="#0d0c11"/><defs>{grad(0, 30, 0, 175)}{GOO.format(s=4)}</defs>
<g filter="url(#f)" fill="url(#g)">{bang(100, 44, 104, 0.78)}</g></svg></body></html>'''
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1024, 'height': 1024})
    pg.set_content(app(1)); pg.wait_for_timeout(300); pg.screenshot(path='app.png')
    pg.set_content(app(.8)); pg.wait_for_timeout(300); pg.screenshot(path='app-mask.png')
    pg.set_viewport_size({'width': 512, 'height': 512})
    pg.set_content(TAB); pg.wait_for_timeout(200); pg.screenshot(path='tab.png', omit_background=True)
    b.close()
sheet = Image.new('RGB', (900, 300), (240, 240, 240))
a = Image.open('app.png').convert('RGB'); m = Image.open('app-mask.png').convert('RGB'); t = Image.open('tab.png').convert('RGBA')
sheet.paste(a.resize((256, 256), Image.LANCZOS), (10, 20)); sheet.paste(m.resize((256, 256), Image.LANCZOS), (280, 20))
dark = Image.new('RGBA', (300, 140), (35, 35, 40, 255)); x = 10
for s in (16, 32, 48):
    f = t.resize((s, s), Image.LANCZOS); dark.alpha_composite(f, (x, 10)); dark.alpha_composite(f.resize((s * 2, s * 2), Image.NEAREST), (x, 64)); x += s * 2 + 16
sheet.paste(dark.convert('RGB'), (560, 20)); sheet.save('sheet.png')
out = 'public/'
a.resize((512, 512), Image.LANCZOS).save(out + 'icons/512.png')
a.resize((192, 192), Image.LANCZOS).save(out + 'icons/192.png')
m.resize((512, 512), Image.LANCZOS).save(out + 'icons/maskable-512.png')
a.resize((180, 180), Image.LANCZOS).save(out + 'apple-touch-icon.png')
a.resize((180, 180), Image.LANCZOS).save(out + 'apple-touch-icon-precomposed.png')
t.save(out + 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
t.resize((32, 32), Image.LANCZOS).save(out + 'icons/32.png')
