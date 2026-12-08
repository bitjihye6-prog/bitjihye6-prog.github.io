# The video editor page. Run through tools/_build.py.
VED = (
 '<div class="ved" id="ved">'
 '<div class="ved-top"><button class="v-ib" id="v-undo" type="button" aria-label="Undo" disabled>↶</button><button class="v-ib" id="v-redo" type="button" aria-label="Redo" disabled>↷</button>'
 '<span class="sp"></span><button class="btn" id="v-export" type="button">Export</button></div>'
 '<div class="ved-stage" id="v-stage"><canvas id="v-cv" aria-label="Preview of your video. Tap text or a sticker to select it, drag to move it, pinch to resize."></canvas>'
 '<div class="ved-empty" id="v-empty"><label class="drop" id="drop" tabindex="0"><input id="file" type="file" accept="video/*,image/*,audio/*" multiple><strong>Tap to add videos and photos</strong><small>Add several at once · nothing is uploaded</small></label></div></div>'
 '<div class="ved-bar"><button class="v-ib play" id="v-play" type="button" aria-label="Play or pause">▶</button><span id="v-time">0:00.0 / 0:00.0</span><span class="sp"></span>'
 '<button class="v-ib" id="v-kf" type="button" aria-label="Keyframe at the playhead">◆</button><button class="v-ib" id="v-zout" type="button" aria-label="Zoom timeline out">－</button><button class="v-ib" id="v-zin" type="button" aria-label="Zoom timeline in">＋</button><button class="v-ib" id="v-full" type="button" aria-label="Full screen">⤢</button></div>'
 '<div class="ved-tlw"><div class="ved-tl" id="v-tl"><div class="ved-tracks" id="v-tracks"></div></div><div class="ved-ph" aria-hidden="true"></div></div>'
 '<div class="ved-tools" id="v-tools" role="toolbar" aria-label="Editing tools"></div>'
 '<div class="ved-sheet" id="v-sheet" hidden><div class="ved-sh-h"><b id="v-sh-title"></b><button class="v-ib" id="v-sh-done" type="button" aria-label="Done">✓</button></div><div class="ved-sh-b" id="v-sh-body"></div></div>'
 '<input id="v-add" type="file" hidden multiple accept="video/*,image/*,audio/*"><input id="v-music" type="file" hidden accept="audio/*,video/*,.mp3,.m4a,.wav,.ogg,.aac">'
 '<input id="v-ovl" type="file" hidden accept="video/*,image/*"><input id="v-srt" type="file" hidden accept=".srt,.vtt,text/vtt,text/plain"><input id="v-bgimg" type="file" hidden accept="image/*">'
 '</div>'
)
tool('video-editor', 'Video tool', 'Video editor', 'Trim, split and join clips, add text, music, stickers, filters, transitions and effects, then save an MP4. Like InShot or CapCut, in your browser.', PILLS,
  '<section class="panel wide">' + VED + TAIL + '</section>',
  'Free online video editor like InShot and CapCut: timeline, split, speed, text, captions, music, stickers, filters, transitions, green screen, keyframes. Nothing is uploaded, no watermark.',
  '/js/tools/video-editor.js', '')
