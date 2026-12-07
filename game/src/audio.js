// Pasar Malam Cup — all sounds are synthesised with WebAudio, no audio files.
// The context is created on the first user gesture; staged screenshots stay silent.

const PmAudio = (function buildAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, gain) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(gain || 0.15, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(g);
    g.connect(c.destination);
    src.start();
  }

  // Pea-whistle: two short blasts with a fast vibrato wobble.
  function whistle(blasts) {
    const c = ensure();
    if (!c || muted) return;
    for (let b = 0; b < blasts; b++) {
      const t0 = c.currentTime + b * 0.35;
      const osc = c.createOscillator();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      const g = c.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2350, t0);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(28, t0);
      lfoGain.gain.setValueAtTime(120, t0);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      g.gain.setValueAtTime(0.05, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + 0.3);
      lfo.start(t0);
      lfo.stop(t0 + 0.3);
    }
  }

  return {
    unlock: ensure,
    kick: function kick() { tone(140, 0.09, 'sine', 0.16, 55); },
    pass: function pass() { tone(320, 0.07, 'triangle', 0.1, 220); },
    bounce: function bounce() { tone(180, 0.05, 'sine', 0.07, 120); },
    goal: function goal() {
      noiseBurst(1.4, 0.2);
      tone(523, 0.5, 'triangle', 0.1);
      tone(659, 0.5, 'triangle', 0.1);
      tone(784, 0.7, 'triangle', 0.12);
    },
    kickoff: function kickoff() { whistle(1); },
    fullTime: function fullTime() { whistle(3); },
    setMuted: function setMuted(v) { muted = !!v; },
  };
})();
