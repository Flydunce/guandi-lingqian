# -*- coding: utf-8 -*-
"""生成关帝灵签民俗文献小程序头像候选稿（SVG 源 + PNG 导出）"""
import os, subprocess, time
from PIL import Image

BASE = os.path.dirname(os.path.abspath(__file__))
EDGE = r"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
KAI = "STKaiti, KaiTi, serif"

DEFS = f"""
<defs>
  <radialGradient id="paper" cx="50%" cy="44%" r="78%">
    <stop offset="0" stop-color="#fbf5e6"/>
    <stop offset="0.62" stop-color="#f1e5cb"/>
    <stop offset="1" stop-color="#e2d0ac"/>
  </radialGradient>
  <linearGradient id="verm" x1="0.1" y1="0" x2="0.9" y2="1">
    <stop offset="0" stop-color="#bc4a33"/>
    <stop offset="0.55" stop-color="#a8392a"/>
    <stop offset="1" stop-color="#84281b"/>
  </linearGradient>
  <linearGradient id="bamboo" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#3f5b48"/>
    <stop offset="0.22" stop-color="#6d8a63"/>
    <stop offset="0.55" stop-color="#7d9a70"/>
    <stop offset="0.85" stop-color="#55735a"/>
    <stop offset="1" stop-color="#38503f"/>
  </linearGradient>
  <linearGradient id="stick" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#e7cf9f"/>
    <stop offset="0.45" stop-color="#fbf0d6"/>
    <stop offset="1" stop-color="#d9b97f"/>
  </linearGradient>
  <filter id="rough" x="-8%" y="-8%" width="116%" height="116%">
    <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="9" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="rough-sm" x="-8%" y="-8%" width="116%" height="116%">
    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="5" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.30  0 0 0 0 0.16  0 0 0 1.6 -0.62"/>
  </filter>
</defs>
"""

def svg(body):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
{DEFS}
<rect width="1024" height="1024" fill="url(#paper)"/>
<rect width="1024" height="1024" filter="url(#grain)" opacity="0.22"/>
{body}
</svg>"""

def seal_text(ch, x, y, size, fill="#fbf1db", sw=5):
    return (f'<text x="{x}" y="{y}" font-family="{KAI}" font-size="{size}" font-weight="700" '
            f'text-anchor="middle" dominant-baseline="central" fill="{fill}" stroke="{fill}" '
            f'stroke-width="{sw}" stroke-linejoin="round" paint-order="stroke">{ch}</text>')

# ---------- A：朱印「靈籤」 ----------
A_body = f"""
<g filter="url(#rough)">
  <rect x="190" y="190" width="644" height="644" rx="54" fill="url(#verm)"/>
  <rect x="238" y="238" width="548" height="548" rx="18" fill="none" stroke="#f8e9cd" stroke-width="10" opacity="0.7"/>
  {seal_text('靈', 512, 386, 236, sw=4)}
  {seal_text('籤', 512, 638, 236, sw=4)}
</g>
<!-- 纸纹压印 -->
<path d="M286 688 q10 6 22 2" stroke="#f1e2c6" stroke-width="6" fill="none" opacity="0.5" stroke-linecap="round"/>
<path d="M724 300 q12 4 18 14" stroke="#f1e2c6" stroke-width="5" fill="none" opacity="0.45" stroke-linecap="round"/>
"""

# ---------- B：朱日签筒 ----------
sticks = f"""
<g stroke="#8f6b3a" stroke-opacity="0.45" stroke-width="3">
  <!-- 左签 -->
  <g transform="rotate(-15 470 640)">
    <rect x="452" y="330" width="40" height="330" rx="16" fill="url(#stick)"/>
    <path d="M452 372 q20 -16 40 0 v-34 q-20 -12 -40 0 z" fill="#b23c2a"/>
  </g>
  <!-- 右签 -->
  <g transform="rotate(13 554 640)">
    <rect x="534" y="356" width="40" height="310" rx="16" fill="url(#stick)"/>
    <path d="M534 398 q20 -16 40 0 v-34 q-20 -12 -40 0 z" fill="#b23c2a"/>
  </g>
  <!-- 中签（略高） -->
  <g transform="rotate(-1.5 512 640)">
    <rect x="492" y="292" width="42" height="380" rx="17" fill="url(#stick)"/>
    <path d="M492 336 q21 -17 42 0 v-36 q-21 -13 -42 0 z" fill="#b23c2a"/>
  </g>
</g>
"""
B_body = f"""
<!-- 朱日 -->
<circle cx="512" cy="486" r="300" fill="url(#verm)" filter="url(#rough)"/>
<circle cx="512" cy="486" r="258" fill="none" stroke="#f8e9cd" stroke-width="7" opacity="0.42"/>
<!-- 落地影 -->
<ellipse cx="512" cy="856" rx="168" ry="22" fill="#6b4d2a" opacity="0.16"/>
{sticks}
<!-- 筒身 -->
<path d="M386 618 h252 v190 q0 34 -34 34 h-184 q-34 0 -34 -34 z" fill="url(#bamboo)" stroke="#2c3f32" stroke-opacity="0.35" stroke-width="4"/>
<rect x="386" y="700" width="252" height="14" fill="#2c3f32" opacity="0.28"/>
<rect x="386" y="794" width="252" height="12" fill="#2c3f32" opacity="0.22"/>
<!-- 筒口 -->
<ellipse cx="512" cy="618" rx="126" ry="34" fill="#22352a"/>
<ellipse cx="512" cy="618" rx="126" ry="34" fill="none" stroke="#f1dfba" stroke-width="6" opacity="0.55"/>
<ellipse cx="512" cy="612" rx="100" ry="22" fill="#14211a" opacity="0.9"/>
"""

# ---------- C：四字田格印「關帝靈籤」 ----------
C_body = f"""
<g filter="url(#rough)">
  <rect x="210" y="210" width="604" height="604" rx="42" fill="url(#verm)"/>
  <rect x="248" y="248" width="528" height="528" rx="16" fill="none" stroke="#f8e9cd" stroke-width="9" opacity="0.7"/>
  <line x1="512" y1="258" x2="512" y2="766" stroke="#f8e9cd" stroke-width="4" opacity="0.35"/>
  <line x1="258" y1="512" x2="766" y2="512" stroke="#f8e9cd" stroke-width="4" opacity="0.35"/>
  {seal_text('關', 383, 386, 224, sw=4)}
  {seal_text('帝', 641, 386, 224, sw=4)}
  {seal_text('靈', 383, 638, 224, sw=4)}
  {seal_text('籤', 641, 638, 224, sw=4)}
</g>
"""

# ---------- D：朱圆单字「籤」 ----------
D_body = f"""
<g filter="url(#rough)">
  <circle cx="512" cy="512" r="362" fill="url(#verm)"/>
  <circle cx="512" cy="512" r="314" fill="none" stroke="#f8e9cd" stroke-width="8" opacity="0.55"/>
  {seal_text('籤', 512, 512, 352, sw=2.5)}
</g>
"""

cands = {'a': A_body, 'b': B_body, 'c': C_body, 'd': D_body}
for k, body in cands.items():
    open(os.path.join(BASE, f'cand_{k}.svg'), 'w', encoding='utf-8', newline='\n').write(svg(body))
print('svg written')

# 渲染：Edge 无头截图 → PNG
for k in cands:
    out = os.path.join(BASE, f'cand_{k}.png')
    url = 'file:///' + os.path.join(BASE, f'cand_{k}.svg').replace('\\', '/')
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
                    '--user-data-dir=' + os.path.join(os.environ.get('TEMP', '.'), 'edge_avatar_' + k),
                    '--window-size=1024,1024', '--virtual-time-budget=3000',
                    '--screenshot=' + out, url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
    im = Image.open(out).convert('RGB')
    print(k, im.size)
    if im.size != (1024, 1024):
        im = im.crop((0, 0, 1024, 1024))
        im.save(out)

# 缩略到 512、144 及 40px 目视检查版（圆角裁切预览）
def save_sizes(k):
    im = Image.open(os.path.join(BASE, f'cand_{k}.png')).convert('RGB')
    im.resize((512, 512), Image.LANCZOS).save(os.path.join(BASE, f'avatar_{k}_512.png'))
    im.resize((144, 144), Image.LANCZOS).save(os.path.join(BASE, f'avatar_{k}_144.png'))
    im.resize((96, 96), Image.LANCZOS).save(os.path.join(BASE, f'avatar_{k}_96.png'))
for k in cands:
    save_sizes(k)
print('sizes saved')
