import re, json
R = r'C:\Users\sajit\SunSmart'
s = open(R + r'\live-weight\index.html', encoding='utf-8').read()


def rep(a, b):
    global s
    assert a in s, a[:70]
    s = s.replace(a, b, 1)


rep('<title>LIVE WEIGHT</title>', '<title>DEAD WEIGHT</title>')
rep('<div class="tag">HANGING WEIGHT &middot; PART TWO &middot; THE FOREMAN</div>', '<div class="tag">HANGING WEIGHT &middot; PART THREE &middot; TIMELINE B</div>')
rep('<button class="btn" id="start">CLOCK IN</button>', '<button class="btn" id="start">BEGIN SURVEY</button>')
s = re.sub(r'(<div id="title".*?)<div class="keys">.*?</div>', r'\1<div class="keys"><b>WASD</b>move<b>MOUSE</b>look<b>SHIFT</b>run<b>E</b>use<b>CLICK</b>night vision<b>F</b>torch</div>', s, count=1, flags=re.S)
s = re.sub(r'<div class="small">.*?</div>', '<div class="small">Twelve years after Live Weight, if the line was fed. Three endings. Headphones recommended.<br>Contains blood, flashing lights and loud noises.<div id="seen" style="margin-top:0.6em;color:#8a8474"></div></div>', s, count=1, flags=re.S)
s = re.sub(r'(<div id="pause".*?)<div class="keys">.*?</div>', r'\1<div class="keys"><b>WASD</b>move<b>SHIFT</b>run<b>E</b>use<b>CLICK / V</b>night vision<b>F</b>torch</div>', s, count=1, flags=re.S)
rep('<em>R CRANK</em>', '<em>NV BATT</em>')
rep('<b>WORK ORDER</b>', '<b>SURVEY SHEET</b>')
rep('<h2 id="cardT">MONDAY</h2>', '<h2 id="cardT">TWELVE YEARS LATER</h2>')
rep('  <div id="hud" class="layer">', '''  <div id="nv"></div>
  <div id="hud" class="layer">
    <div id="rec"></div>''')
rep('</style>', '''  #nv { position: absolute; inset: 0; display: none; cursor: none; background: radial-gradient(ellipse at 50% 50%, rgba(40,255,90,0.8) 0, rgba(20,190,50,0.85) 55%, rgba(0,20,4,0.93) 100%), repeating-linear-gradient(to bottom, rgba(0,0,0,0.22) 0, rgba(0,0,0,0.22) 0.12em, transparent 0.12em, transparent 0.3em); mix-blend-mode: multiply; z-index: 2; }
  #rec { position: absolute; right: 2.2em; top: 1.6em; font-size: 0.8em; letter-spacing: 0.16em; color: #d04030; text-shadow: 0.1em 0.1em 0 #000; }
  #card h2 { font-size: 3em; } #end p span { display: block; margin-top: 1em; }
</style>''')
s = re.sub(r'\?v=\d+', '?v=9', s)
open(R + r'\dead-weight\index.html', 'w', encoding='utf-8').write(s)
p = R + r'\.claude\launch.json'; j = json.load(open(p))
if not any(c['name'] == 'dead-weight' for c in j['configurations']):
    j['configurations'].append({"name": "dead-weight", "runtimeExecutable": "python", "runtimeArgs": ["-m", "http.server", "8839", "--directory", "dead-weight"], "port": 8839})
    json.dump(j, open(p, 'w'), indent=2)
print('ok')
