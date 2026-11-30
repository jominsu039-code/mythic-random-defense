/* ============================================================
   신화 랜덤 디펜스 · WebAudio 합성 사운드 엔진
   ============================================================ */
(function () {
  'use strict';

  const AudioEngine = {
    ctx: null,
    master: null,
    muted: false,
    ready: false,

    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;

      // gentle limiter so stacked hits never clip
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.25;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      // shared noise buffer
      const len = this.ctx.sampleRate * 1.2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      this.ready = true;
    },

    resume() {
      if (!this.ctx) this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },

    setMuted(m) {
      this.muted = m;
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.02);
    },

    now() { return this.ctx ? this.ctx.currentTime : 0; },

    tone(o) {
      if (!this.ctx || this.muted) return;
      const t0 = this.now() + (o.delay || 0);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.freq, t0);
      if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqEnd), t0 + o.dur);
      const vol = (o.vol == null ? 0.3 : o.vol);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.008));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      let node = osc;
      if (o.filter) {
        const f = this.ctx.createBiquadFilter();
        f.type = o.filter;
        f.frequency.value = o.filterFreq || 1200;
        f.Q.value = o.q || 1;
        node.connect(f); node = f;
      }
      node.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + o.dur + 0.05);
    },

    noise(o) {
      if (!this.ctx || this.muted) return;
      const t0 = this.now() + (o.delay || 0);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = o.filter || 'bandpass';
      f.frequency.setValueAtTime(o.freq || 1200, t0);
      if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.freqEnd), t0 + o.dur);
      f.Q.value = o.q == null ? 1.2 : o.q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.vol == null ? 0.25 : o.vol, t0 + (o.attack || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0, Math.random() * 0.4, o.dur + 0.05);
    },

    /* ---------------- cues ---------------- */
    click() {
      this.tone({ type: 'triangle', freq: 880, freqEnd: 620, dur: 0.07, vol: 0.14 });
    },

    summon() {
      this.tone({ type: 'sine', freq: 220, freqEnd: 880, dur: 0.5, vol: 0.18 });
      this.tone({ type: 'triangle', freq: 330, freqEnd: 1320, dur: 0.42, vol: 0.1, delay: 0.04 });
      this.noise({ freq: 3000, freqEnd: 900, dur: 0.5, vol: 0.12, filter: 'highpass' });
      [1318, 1760, 2093].forEach((f, i) =>
        this.tone({ type: 'sine', freq: f, dur: 0.34, vol: 0.06, delay: 0.14 + i * 0.05 }));
    },

    merge() {
      [523, 784, 1046, 1568].forEach((f, i) =>
        this.tone({ type: 'triangle', freq: f, dur: 0.55 - i * 0.05, vol: 0.13, delay: i * 0.055 }));
      this.noise({ freq: 5000, freqEnd: 2000, dur: 0.35, vol: 0.08, filter: 'highpass' });
    },

    mythic() {
      [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) =>
        this.tone({ type: 'triangle', freq: f, dur: 0.9, vol: 0.12, delay: i * 0.07 }));
      this.tone({ type: 'sine', freq: 130, freqEnd: 260, dur: 1.1, vol: 0.18 });
      this.noise({ freq: 6000, freqEnd: 1200, dur: 1.2, vol: 0.1, filter: 'highpass' });
    },

    slash() {
      this.noise({ freq: 2600, freqEnd: 320, dur: 0.22, vol: 0.2, q: 0.8 });
      this.tone({ type: 'sawtooth', freq: 180, freqEnd: 60, dur: 0.16, vol: 0.12, filter: 'lowpass', filterFreq: 900 });
    },

    arrow() {
      this.tone({ type: 'triangle', freq: 1200, freqEnd: 420, dur: 0.09, vol: 0.1 });
      this.noise({ freq: 4200, freqEnd: 1800, dur: 0.08, vol: 0.06, filter: 'highpass' });
    },

    spear() {
      this.noise({ freq: 900, freqEnd: 2600, dur: 0.12, vol: 0.14, q: 2 });
      this.tone({ type: 'square', freq: 320, freqEnd: 140, dur: 0.08, vol: 0.06 });
    },

    thunder() {
      this.noise({ freq: 5200, freqEnd: 700, dur: 0.42, vol: 0.2, q: 0.5 });
      this.tone({ type: 'sawtooth', freq: 90, freqEnd: 40, dur: 0.4, vol: 0.2, filter: 'lowpass', filterFreq: 500 });
      this.noise({ freq: 300, freqEnd: 90, dur: 0.5, vol: 0.14, filter: 'lowpass', delay: 0.04 });
    },

    hit(big) {
      this.tone({ type: 'sine', freq: big ? 150 : 210, freqEnd: 55, dur: big ? 0.22 : 0.12, vol: big ? 0.26 : 0.13 });
      this.noise({ freq: 1800, freqEnd: 400, dur: 0.1, vol: big ? 0.16 : 0.08 });
    },

    death() {
      this.noise({ freq: 1400, freqEnd: 200, dur: 0.34, vol: 0.14, q: 0.7 });
      this.tone({ type: 'triangle', freq: 220, freqEnd: 70, dur: 0.26, vol: 0.08 });
    },

    coin() {
      this.tone({ type: 'triangle', freq: 1568, dur: 0.09, vol: 0.07 });
      this.tone({ type: 'triangle', freq: 2093, dur: 0.12, vol: 0.05, delay: 0.05 });
    },

    boss() {
      this.tone({ type: 'sawtooth', freq: 70, freqEnd: 46, dur: 1.3, vol: 0.3, filter: 'lowpass', filterFreq: 420, attack: 0.14 });
      this.tone({ type: 'sawtooth', freq: 105, freqEnd: 62, dur: 1.2, vol: 0.16, filter: 'lowpass', filterFreq: 600, attack: 0.2, delay: 0.06 });
      this.noise({ freq: 400, freqEnd: 120, dur: 1.1, vol: 0.12, filter: 'lowpass', delay: 0.05 });
    },

    wave() {
      this.tone({ type: 'sine', freq: 196, dur: 0.5, vol: 0.16 });
      this.tone({ type: 'sine', freq: 294, dur: 0.5, vol: 0.11, delay: 0.05 });
      this.noise({ freq: 900, freqEnd: 200, dur: 0.6, vol: 0.08, filter: 'lowpass' });
    },

    victory() {
      const seq = [523, 659, 784, 1046, 784, 1046, 1318];
      seq.forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.5, vol: 0.13, delay: i * 0.12 }));
      this.tone({ type: 'sine', freq: 130, dur: 1.6, vol: 0.12 });
    },

    defeat() {
      const seq = [392, 349, 294, 233];
      seq.forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.7, vol: 0.15, delay: i * 0.22 }));
      this.tone({ type: 'sine', freq: 98, freqEnd: 60, dur: 1.6, vol: 0.14, delay: 0.2 });
    },

    upgrade() {
      [440, 660, 880, 1320].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.4, vol: 0.1, delay: i * 0.06 }));
    }
  };

  window.AudioEngine = AudioEngine;
})();
