# 3D tools (three.js). Run through tools/_build.py.
MODEL = drop('.glb,.gltf,.obj,.stl,.ply,.bin,.png,.jpg,.jpeg,model/gltf-binary,model/stl', 'Drop a 3D model here', 'GLB, GLTF, OBJ, STL or PLY · with its texture files if it has them', True)
STAGE = '<div class="stage3d" id="stage"><canvas id="c3"></canvas><p class="st-tip">Drag to turn · pinch or scroll to zoom · two fingers to move</p></div>'
BG3 = F('Background', '<select id="bg"><option value="dark">Dark</option><option value="teal">Teal glow</option><option value="studio">Studio grey</option><option value="white">White</option><option value="sunset">Sunset</option><option value="none">See-through</option></select>')
LIGHT3 = F('Light', '<select id="light"><option value="studio">Studio</option><option value="soft">Soft</option><option value="dramatic">Dramatic</option><option value="top">From above</option></select>')
COL3 = lambda v='#7FE3D0': F('Colour', f'<input id="col" type="color" value="{v}">')
MATS = F('Finish', '<select id="mat"><option value="gloss">Glossy</option><option value="matte">Matte</option><option value="metal">Metal</option><option value="chrome">Chrome</option><option value="glass">Glass</option><option value="clay">Clay</option></select>')
SHOT = '<div class="row"><button class="btn" id="png" type="button">Save picture</button><button class="btn ghost" id="vid" type="button">Spinning video</button></div>'
pages7 = [
 ('3d-viewer', '3D tool', '3D model viewer', 'Open a 3D model, turn it around, change the light and background, and save a picture.',
  P(MODEL + FILES + '<div id="opts" hidden>' + STAGE + GRID(BG3, LIGHT3) + '<div class="row">' + CHK('spin', 'Turn slowly') + CHK('wire', 'Wireframe') + CHK('grid', 'Floor grid') + '</div><div class="stats" id="info"></div>' + SHOT + '</div>' + TAIL + RES('Download')),
  'Free online 3D model viewer for GLB, GLTF, OBJ, STL and PLY files. Turn, zoom, change lights and save a picture. Nothing is uploaded.', ''),
 ('3d-converter', '3D tool', '3D file converter', 'Change a 3D model between GLB, OBJ, STL and PLY, for games, AR or 3D printing.',
  P(MODEL + FILES + '<div id="opts" hidden>' + STAGE + GRID(F('Save as', '<select id="fmt"><option value="glb">GLB (games, AR, web)</option><option value="obj">OBJ</option><option value="stl">STL (3D printing)</option><option value="ply">PLY</option></select>'),
    F('Model units', '<select id="unit"><option value="1">Metres → mm (×1000)</option><option value="0.001">Millimetres (as is)</option><option value="0.01">Centimetres → mm (×10)</option><option value="0.0254">Inches → mm (×25.4)</option></select>')) +
    '<p class="note" id="unitnote">STL and PLY are saved in millimetres with Z up, the way slicers expect. GLB and OBJ keep the model as it is; colours and textures only carry over to GLB.</p><div class="row"><button class="btn" id="go">Convert</button></div></div>' + TAIL + RES('Download')),
  'Convert 3D models between GLB, OBJ, STL and PLY in your browser. Free, nothing is uploaded.', ''),
 ('3d-text', '3D tool', '3D text maker', 'Type a word and get 3D letters. Save a picture, a spinning video, or a 3D file to print or use in a game.',
  P(F('Text', '<input id="t" type="text" maxlength="40" value="Drakiverse">') + STAGE + GRID(F('Font', '<select id="font"></select>'), COL3(), MATS, F('Depth', '<input id="depth" type="range" min="2" max="100" value="30">'), F('Rounded edges', '<input id="bevel" type="range" min="0" max="30" value="8">'), BG3) +
    CHK('spin', 'Turn slowly', True) + SHOT + '<div class="row"><button class="btn ghost" id="glb" type="button">Save GLB</button><button class="btn ghost" id="stl" type="button">Save STL (to print)</button></div>' + TAIL + RES('Download')),
  'Free 3D text generator: choose a font, colour and finish, then save a PNG, a spinning video, a GLB or an STL for 3D printing. Nothing is uploaded.', ''),
 ('svg-to-3d', '3D tool', 'SVG to 3D', 'Turn a logo or icon (SVG) into a 3D model, ready to 3D print or use in a game.',
  P(drop('image/svg+xml,.svg', 'Drop an SVG logo here', 'Shapes with fills work best') + FILES + '<div id="opts" hidden>' + STAGE + GRID(F('Depth', '<input id="depth" type="range" min="1" max="100" value="20">'), F('Rounded edges', '<input id="bevel" type="range" min="0" max="20" value="2">'), MATS, F('Colours', '<select id="cm"><option value="svg">From the SVG</option><option value="one">One colour</option></select>'), COL3(), BG3) +
    F('Width when printed (mm)', NUMIN('mm', '60', '', 'any', '1000')) + SHOT + '<div class="row"><button class="btn ghost" id="glb" type="button">Save GLB</button><button class="btn ghost" id="stl" type="button">Save STL (to print)</button></div></div>' + TAIL + RES('Download')),
  'Convert an SVG logo to a 3D model: GLB or STL for 3D printing, plus a picture or spinning video. Free, in your browser.', ''),
 ('3d-mockup', '3D tool', '3D phone mockup', 'Put an app screenshot on a 3D phone, choose the angle, and save a picture or a spinning video.',
  P(IMG1 + '<div id="opts" hidden>' + STAGE + '<div class="tabs" id="angles"></div>' + GRID(F('Phone', '<select id="ph"><option value="#101418">Black</option><option value="#d9dde2">Silver</option><option value="#0b2a3a">Teal</option><option value="#f3d9c8">Sand</option><option value="#ff8fb1">Pink</option></select>'), BG3, LIGHT3) +
    CHK('two', 'Show a second phone behind') + SHOT + '</div>' + TAIL + RES('Download')),
  'Free 3D phone mockup generator: put your app screenshot on a 3D phone and save a PNG or a spinning video. Nothing is uploaded.', LASTLY),
 ('lithophane', '3D tool', 'Photo to lithophane', 'Turn a photo into a lithophane: a thin panel that shows the picture when light shines through it. Saves an STL to 3D print.',
  P(IMG1 + '<div id="opts" hidden>' + STAGE + GRID(F('Shape', '<select id="shape"><option value="flat">Flat</option><option value="curve">Curved</option><option value="round">Round frame</option></select>'), F('Width (mm)', NUMIN('w', '100', '', 'any', '400')),
    F('Thinnest (mm)', NUMIN('tmin', '0.8', '', 'any', '5')), F('Thickest (mm)', NUMIN('tmax', '3', '', 'any', '10')), F('Border (mm)', NUMIN('border', '3', '', 'any', '20')), F('Detail', '<select id="res"><option value="0.3">Fine (0.3 mm)</option><option value="0.5" selected>Normal (0.5 mm)</option><option value="0.8">Quick (0.8 mm)</option></select>')) +
    CHK('lit', 'Show with light behind', True) + '<p class="note" id="est"></p><div class="row"><button class="btn" id="go">Save STL</button></div><p class="note">Print standing up, in white PLA, with 100% infill.</p></div>' + TAIL + RES('Download STL')),
  'Free lithophane maker: turn a photo into an STL for 3D printing, flat or curved, in your browser. Nothing is uploaded.', ''),
 ('stl-checker', '3D tool', 'STL checker', 'Check a 3D model before you print: size, volume, weight and holes in the mesh.',
  P(MODEL + FILES + '<div id="opts" hidden>' + STAGE + GRID(F('Model units', '<select id="unit"><option value="1">Millimetres</option><option value="10">Centimetres</option><option value="25.4">Inches</option><option value="1000">Metres</option></select>'),
    F('Material', '<select id="dens"><option value="1.24">PLA</option><option value="1.27">PETG</option><option value="1.04">ABS</option><option value="1.21">TPU</option><option value="1.12">Resin</option></select>'), F('Price per kg', NUMIN('kg', '25', '', 'any', '1000'))) +
    '<div class="stats" id="info"></div><div id="verdict"></div></div>' + TAIL),
  'Free online STL checker: model size, volume, print weight and cost, and open edges or holes, in your browser. Nothing is uploaded.', ''),
 ('turntable', '3D tool', '3D turntable video', 'Make a spinning video of a 3D model, to share or post.',
  P(MODEL + FILES + '<div id="opts" hidden>' + STAGE + GRID(BG3, LIGHT3, F('Shape', '<select id="shape"><option value="sq">Square</option><option value="tall">Tall 9:16</option><option value="wide">Wide 16:9</option></select>'), F('Length', '<select id="secs"><option value="4">4 seconds</option><option value="6" selected>6 seconds</option><option value="10">10 seconds</option></select>')) +
    '<div class="row"><button class="btn" id="vid" type="button">Make video</button><button class="btn ghost" id="png" type="button">Save picture</button></div></div>' + TAIL + RES('Download')),
  'Make a 3D turntable video of a GLB, OBJ, STL or PLY model in your browser. Free, nothing is uploaded.', ''),
]
for (path, kick, title, lede, panel, desc, extra) in pages7:
    tool(path, kick, title, lede, PILLS, panel, desc, '/js/tools/' + path + '.js', extra)

STUDIO = (
 '<div class="ved std" id="std">'
 '<div class="ved-top"><button class="v-ib" id="s-undo" type="button" aria-label="Undo" disabled>↶</button><button class="v-ib" id="s-redo" type="button" aria-label="Redo" disabled>↷</button>'
 '<span class="sp"></span><button class="v-ib" id="s-m0" type="button" aria-label="Move tool">✥</button><button class="v-ib" id="s-m1" type="button" aria-label="Turn tool">↻</button><button class="v-ib" id="s-m2" type="button" aria-label="Size tool">⤡</button>'
 '<button class="v-ib" id="s-cam" type="button" aria-label="Look through the camera">🎥</button><button class="btn" id="s-export" type="button">Export</button></div>'
 '<div class="std-stage" id="s-stage"><canvas id="s-cv" aria-label="3D scene. Drag to look around, pinch to zoom, tap an object to select it."></canvas></div>'
 '<div class="ved-bar"><button class="v-ib play" id="s-play" type="button" aria-label="Play or pause">▶</button><span id="s-time">0:00.0 / 0:05.0</span>'
 '<div class="std-tl"><input id="s-t" type="range" min="0" max="5" step="0.01" value="0" aria-label="Time"><div class="std-keys" id="s-keys"></div></div></div>'
 '<div class="ved-tools" id="s-tools" role="toolbar" aria-label="3D tools"></div>'
 '<div class="ved-sheet" id="s-sheet" hidden><div class="ved-sh-h"><b id="s-sh-title"></b><button class="v-ib" id="s-sh-done" type="button" aria-label="Done">✓</button></div><div class="ved-sh-b" id="s-sh-body"></div></div>'
 '<input id="s-model" type="file" hidden multiple accept=".glb,.gltf,.obj,.stl,.ply,.bin,.png,.jpg,.jpeg"><input id="s-photo" type="file" hidden accept="image/*">'
 '</div>'
)
tool('3d-studio', '3D tool', '3D Studio', 'Build a 3D scene with shapes, text, your models and a posable mannequin, move the camera, give it a film look with glow, light beams and focus blur, and export a video and 4K start and end frames for AI video apps.', PILLS,
  '<section class="panel wide">' + STUDIO + TAIL + '</section>',
  'Free online 3D studio, easy for beginners: shapes, 3D text, models, posable mannequin, lights, fog, camera moves (spiral, dolly zoom, fly over) and keyframes, plus film looks with bloom, light beams, depth of field and colour grades. Export MP4 plus 4K start and end frames for AI video. Nothing is uploaded.',
  '/js/tools/3d-studio.js', '')
