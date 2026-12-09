/* Canvas → video, shared by the 3D tools and the motion maker: each frame is drawn by frame(i) and encoded with WebCodecs
   into an MP4 (mp4-muxer, MIT, self-hosted), with an optional sound track. If the browser can't encode, it records the
   canvas in real time instead. All in this tab. */
export async function encode(cv, w, h, fps, N, frame, onTick, sound) {
  const cfgs = ['avc1.640033', 'avc1.640028', 'avc1.42E028'].map(codec => ({ codec, width: w, height: h, bitrate: w * h * fps * .12, framerate: fps, avc: { format: 'avc' } }));
  let cfg = null; if ('VideoEncoder' in window) for (const c of cfgs) { try { if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; break; } } catch (e) { /* next */ } }
  if (cfg) {
    let acfg = null, amux = null; if (sound && 'AudioEncoder' in window) for (const [codec, m] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; try { if ((await AudioEncoder.isConfigSupported(c)).supported) { acfg = c; amux = m; break; } } catch (e) { /* next */ } }
    const { Muxer, ArrayBufferTarget } = await import('/js/lib/mp4-muxer.mjs'), mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: w, height: h, frameRate: fps }, ...(acfg ? { audio: { codec: amux, numberOfChannels: 2, sampleRate: 48000 } } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
    const enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: () => {} }); enc.configure(cfg);
    for (let i = 0; i < N; i++) { frame(i); const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close(); while (enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 2)); if (onTick && i % 4 === 0) onTick(i / N * (acfg ? .9 : 1)); }
    await enc.flush();
    if (acfg) { const ae = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: () => {} }); ae.configure(acfg); const len = Math.min(sound.length, Math.round(N / fps * 48000)), L = sound.getChannelData(0), R = sound.numberOfChannels > 1 ? sound.getChannelData(1) : L, F = 4800, fade = Math.min(len, 48000);
      for (let o = 0; o < len; o += F) { const n = Math.min(F, len - o), data = new Float32Array(n * 2); for (let j = 0; j < n; j++) { const g = Math.min(1, (len - o - j) / fade); data[j] = L[o + j] * g; data[n + j] = R[o + j] * g; } const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o / 48000 * 1e6), data }); ae.encode(ad); ad.close(); if (ae.encodeQueueSize > 20) await new Promise(r => setTimeout(r)); }
      await ae.flush(); ae.close(); }
    mux.finalize(); return { blob: new Blob([mux.target.buffer], { type: 'video/mp4' }), ext: 'mp4' }; }
  const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!type) throw new Error('This browser can’t make videos.');
  const st = cv.captureStream(0), tr = st.getVideoTracks()[0], rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: w * h * fps * .12 }), parts = []; rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const done = new Promise(r => { rec.onstop = r; }); rec.start();
  for (let i = 0; i < N; i++) { frame(i); tr.requestFrame && tr.requestFrame(); await new Promise(r => setTimeout(r, 1000 / fps)); if (onTick) onTick(i / N); }
  rec.stop(); await done; return { blob: new Blob(parts, { type: type.split(';')[0] }), ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' };
}
