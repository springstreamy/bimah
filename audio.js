/* Audio: playing recordings, recording from the microphone, and an on-device cache of recordings */

/* Plays one recording at a time (used for "play all" and the ear quiz; the play bars are plain <audio> elements). */
const Player = (() => {
  let cur = null, pending = [];
  function playUrl(url, rate = 1, onStart) {
    stop();
    return new Promise(res => {
      const a = new Audio(url); cur = a; a.playbackRate = rate; a.preservesPitch = true;
      let done = false; const fin = v => { if (!done) { done = true; res(v); } };
      pending.push(() => fin(false));
      a.onended = () => fin(true); a.onerror = () => fin(false);
      a.play().then(() => onStart && onStart()).catch(() => fin(false));
    });
  }
  function stop() {
    if (cur) { cur.pause(); cur = null; }
    pending.splice(0).forEach(f => f());
    document.querySelectorAll('audio').forEach(a => { if (!a.paused) a.pause(); });
  }
  return { playUrl, stop };
})();

/* Microphone recording, used in the lesson to record ta'amim, phrases and verses. */
const Rec = (() => {
  let mr = null, stream = null, chunks = [], startT = 0, starting = false;
  let ac = null, analyser = null, buf = null, peak = 0;
  // AAC in MP4 plays on every phone and computer (iPhones record it natively; Chrome/Edge can too).
  // Chrome's plain "audio/mp4" is Opus-in-MP4, which iPhones may not play, so AAC is asked for explicitly first.
  const pickType = () => ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']
    .find(t => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  async function start() {
    if (starting || (mr && mr.state === 'recording')) throw new Error('busy');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) throw new Error('this browser cannot record');
    starting = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      chunks = []; peak = 0; const type = pickType();
      mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 96000 } : undefined);
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.start(1000); // hand over data every second, so nothing is lost if the browser stops early
      startT = Date.now();
      try { // level meter
        ac = new (window.AudioContext || window.webkitAudioContext)();
        analyser = ac.createAnalyser(); analyser.fftSize = 1024; buf = new Uint8Array(analyser.fftSize);
        ac.createMediaStreamSource(stream).connect(analyser);
      } catch (e) { analyser = null; }
    } finally { starting = false; }
  }
  // 0..1 loudness right now (also remembers the loudest moment)
  function level() {
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(buf);
    let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
    const rms = Math.sqrt(sum / buf.length); peak = Math.max(peak, rms);
    return Math.min(1, rms * 4);
  }
  function stop() {
    return new Promise(res => {
      if (!mr || mr.state === 'inactive') return res(null);
      const m = mr, pk = peak;
      m.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        if (ac) { try { ac.close(); } catch (e) {} ac = null; analyser = null; }
        const type = (m.mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(chunks, { type });
        res({ blob, secs: (Date.now() - startT) / 1000, duration: await measure(blob), peak: pk });
      };
      m.stop(); mr = null;
    });
  }
  const active = () => starting || (!!mr && mr.state === 'recording');
  return { start, stop, active, level };
})();

/* Length of a recording in seconds, or null if this browser can't decode it. */
async function measure(blob) {
  try {
    const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
    const data = await ctx.decodeAudioData(await blob.arrayBuffer());
    return data.duration;
  } catch (e) { return null; }
}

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
