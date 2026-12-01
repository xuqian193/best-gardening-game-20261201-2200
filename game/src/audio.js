// WebAudio synthesized sound effects — no audio files, everything is an
// oscillator / noise burst shaped by a gain envelope.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol = 0.1, freq = 1200, delay = 0) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t0);
  }
  return {
    setMuted(m) { muted = m; },
    unlock() { ac(); },
    plant() { noise(0.12, 0.12, 500); tone(180, 0.12, 'triangle', 0.10, 120); },
    water() { noise(0.28, 0.09, 2400); noise(0.2, 0.06, 3200, 0.12); },
    harvest() { tone(520, 0.1, 'sine', 0.12, 780); tone(780, 0.14, 'sine', 0.10, 1040, 0.08); },
    coin() { tone(990, 0.09, 'square', 0.05); tone(1320, 0.16, 'square', 0.05, null, 0.08); },
    error() { tone(140, 0.16, 'sawtooth', 0.06, 90); },
    day() { tone(392, 0.22, 'sine', 0.09); tone(523, 0.22, 'sine', 0.09, null, 0.16); tone(659, 0.3, 'sine', 0.09, null, 0.32); },
    click() { tone(660, 0.05, 'triangle', 0.07); },
  };
}
