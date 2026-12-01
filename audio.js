/* Audio: placeholder synth chanting, track playback, microphone recording, and an on-device cache of recordings */

const Synth = (() => {
  let ctx = null, nodes = [], timers = [], pending = [], curAudio = null;
  const BASE = 220; // reciting tone (A3)

  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const freq = s => BASE * Math.pow(2, s / 12);

  function tone(t, semi, dur, vol = 0.16) {
    const c = ac();
    const o1 = c.createOscillator(), o2 = c.createOscillator();
    const g = c.createGain(), g2 = c.createGain(), f = c.createBiquadFilter();
    const lfo = c.createOscillator(), lfoG = c.createGain();
    o1.type = 'triangle'; o2.type = 'sine';
    o1.frequency.value = freq(semi); o2.frequency.value = freq(semi) * 2;
    lfo.frequency.value = 5.2; lfoG.gain.value = dur > 0.5 ? 2.2 : 0;
    lfo.connect(lfoG); lfoG.connect(o1.frequency);
    g2.gain.value = 0.22; f.type = 'lowpass'; f.frequency.value = 1600;
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(f); f.connect(c.destination);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.035);
    g.gain.setValueAtTime(vol, t + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, t + dur * 0.98);
    [o1, o2, lfo].forEach(o => { o.start(t); o.stop(t + dur); nodes.push(o); });
  }

  function run(notes, marks, total) {
    const c = ac(); const t0 = c.currentTime + 0.08;
    notes.forEach(n => tone(t0 + n.t, n.semi, n.dur));
    return new Promise(res => {
      let done = false;
      const fin = v => { if (!done) { done = true; res(v); } };
      pending.push(() => fin(false));
      marks.forEach(m => timers.push(setTimeout(m.fn, (m.t + 0.08) * 1000)));
      timers.push(setTimeout(() => fin(true), (total + 0.08) * 1000 + 120));
    });
  }

  function playMotif(id, tempo = 1, times = 1) {
    stop();
    const tm = TAAMIM.find(x => x.id === id);
    const beat = 0.34 / tempo; let t = 0; const notes = [];
    for (let i = 0; i < times; i++) {
      (tm ? tm.motif : [[0, 1]]).forEach(([s, b]) => { notes.push({ t, semi: s, dur: b * beat }); t += b * beat; });
      t += beat * 1.5;
    }
    return run(notes, [], t);
  }

  const syllables = raw => Math.max(1, (raw.match(/[ֱ-ׇֻ]/g) || []).length);

  // words: [{raw, primary, el}] ; onWord(el) is called as each word starts
  function playWords(words, tempo = 1, onWord) {
    stop();
    const beat = 0.3 / tempo; let t = 0; const notes = [], marks = [];
    words.filter(w => w.raw).forEach(w => {
      const el = w.el; marks.push({ t, fn: () => onWord && onWord(el) });
      const tm = TAAMIM.find(x => x.id === w.primary);
      const motif = tm ? tm.motif : [[0, .8]];
      const pre = Math.max(0, syllables(w.raw) - motif.length);
      for (let k = 0; k < pre; k++) { notes.push({ t, semi: motif[0][0], dur: beat * 0.55 }); t += beat * 0.55; }
      motif.forEach(([s, b]) => { notes.push({ t, semi: s, dur: b * beat }); t += b * beat; });
      if (w.primary === 'sofpasuk') t += beat * 1.2;
      else if (w.primary === 'etnachta') t += beat * 0.7;
      else if (tm && tm.kind === 'disj') t += beat * 0.3;
      else t += beat * 0.08;
    });
    return run(notes, marks, t);
  }

  function playUrl(url, rate = 1) {
    stop();
    return new Promise(res => {
      const a = new Audio(url); curAudio = a; a.playbackRate = rate; a.preservesPitch = true;
      let done = false; const fin = v => { if (!done) { done = true; res(v); } };
      pending.push(() => fin(false));
      a.onended = () => fin(true); a.onerror = () => fin(false);
      a.play().catch(() => fin(false));
    });
  }

  function stop() {
    nodes.forEach(n => { try { n.stop(); } catch (e) {} }); nodes = [];
    timers.forEach(clearTimeout); timers = [];
    if (curAudio) { curAudio.pause(); curAudio = null; }
    pending.splice(0).forEach(f => f());
  }

  return { playMotif, playWords, playUrl, stop };
})();

/* Microphone recording (only used to record tracks during the lesson) */
const Rec = (() => {
  let mr = null, stream = null, chunks = [], startT = 0;
  // Prefer MP4/AAC: it plays everywhere, including iPhones. Fall back to WebM/Opus.
  const pickType = () => ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']
    .find(t => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  async function start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) throw new Error('microphone not supported here');
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    chunks = []; const type = pickType();
    mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 64000 } : undefined);
    mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    mr.start(); startT = Date.now();
  }
  function stop() {
    return new Promise(res => {
      if (!mr || mr.state === 'inactive') return res(null);
      const m = mr;
      m.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const type = (m.mimeType || 'audio/webm').split(';')[0];
        res({ blob: new Blob(chunks, { type }), secs: (Date.now() - startT) / 1000 });
      };
      m.stop(); mr = null;
    });
  }
  const active = () => !!mr && mr.state === 'recording';
  return { start, stop, active };
})();

/* On-device cache of downloaded recordings, keyed by storage path.
   Paths never change (a new recording gets a new path), so cached files never go stale. */
const AudioCache = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('bimah-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  async function get(path) {
    try {
      const db = await open();
      return await new Promise(res => { const q = db.transaction('files').objectStore('files').get(path); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); });
    } catch (e) { return null; }
  }
  async function put(path, blob) {
    try {
      const db = await open();
      await new Promise(res => { const t = db.transaction('files', 'readwrite'); t.objectStore('files').put(blob, path); t.oncomplete = res; t.onerror = res; });
    } catch (e) { /* storage blocked: just don't cache */ }
  }
  return { get, put };
})();
