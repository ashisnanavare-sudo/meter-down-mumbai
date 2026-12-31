// Complete Web Audio API synthesizer for Mumbai Auto Driver 3D
// Separate buses for Music, SFX (Effects), and Ambient (City + Traffic + Rain)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.musicVol = 0.55;
    this.sfxVol = 0.85;
    this.ambientVol = 0.65;

    this.musicBus = null;
    this.sfxBus = null;
    this.ambientBus = null;

    this.engineOsc = null;
    this.engineSub = null;
    this.engineLfo = null;
    this.engineFilter = null;
    this.engineGain = null;

    this.rainFilter = null;
    this.rainGain = null;
    this.cityGain = null;
    this.noiseBuffer = null;

    this.musicTimer = null;
    this.musicStep = 0;
    this.musicPlaying = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.initialized = true;

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicVol * 0.25;
    this.musicBus.connect(this.ctx.destination);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.sfxVol;
    this.sfxBus.connect(this.ctx.destination);

    this.ambientBus = this.ctx.createGain();
    this.ambientBus.gain.value = this.ambientVol;
    this.ambientBus.connect(this.ctx.destination);

    // Reusable noise buffer
    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // 2-stroke Bajaj RE auto engine chatter (idle -> acceleration -> cruise)
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'bandpass';
    this.engineFilter.frequency.value = 260;
    this.engineFilter.Q.value = 1.65;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 44;

    this.engineSub = this.ctx.createOscillator();
    this.engineSub.type = 'square';
    this.engineSub.frequency.value = 22;

    this.engineLfo = this.ctx.createOscillator();
    this.engineLfo.type = 'sine';
    this.engineLfo.frequency.value = 10;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 125;
    this.engineLfo.connect(lfoDepth);
    lfoDepth.connect(this.engineFilter.frequency);

    this.engineOsc.connect(this.engineFilter);
    this.engineSub.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxBus);

    this.engineOsc.start();
    this.engineSub.start();
    this.engineLfo.start();

    // City & traffic ambient low murmur loop
    const citySrc = this.ctx.createBufferSource();
    citySrc.buffer = this.noiseBuffer;
    citySrc.loop = true;
    const cityFilt = this.ctx.createBiquadFilter();
    cityFilt.type = 'lowpass';
    cityFilt.frequency.value = 210;
    this.cityGain = this.ctx.createGain();
    this.cityGain.gain.value = 0;
    citySrc.connect(cityFilt);
    cityFilt.connect(this.cityGain);
    this.cityGain.connect(this.ambientBus);
    citySrc.start();

    // Monsoon rain filtered noise bed
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 1450;
    this.rainFilter.Q.value = 0.7;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambientBus);
    rainSrc.start();
  }

  setVolumes({ musicVol, sfxVol, ambientVol }) {
    if (musicVol !== undefined) this.musicVol = musicVol;
    if (sfxVol !== undefined) this.sfxVol = sfxVol;
    if (ambientVol !== undefined) this.ambientVol = ambientVol;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.musicVol * 0.25, now, 0.05);
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.sfxVol, now, 0.05);
    if (this.ambientBus) this.ambientBus.gain.setTargetAtTime(this.ambientVol, now, 0.05);
  }

  updateContinuous({ speedRatio = 0, braking = false, active = false, rainIntensity = 0 }) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.engineGain) {
      if (!active) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      } else {
        const freq = 38 + speedRatio * 108;
        this.engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
        this.engineSub.frequency.setTargetAtTime(freq * 0.5, now, 0.05);
        this.engineLfo.frequency.setTargetAtTime(8 + speedRatio * 26, now, 0.06);
        this.engineFilter.frequency.setTargetAtTime(210 + speedRatio * 420 + (braking ? -70 : 0), now, 0.06);
        this.engineGain.gain.setTargetAtTime(0.036 + speedRatio * 0.042, now, 0.06);
      }
    }

    if (this.cityGain) {
      this.cityGain.gain.setTargetAtTime(active ? 0.08 : 0.02, now, 0.2);
    }

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(active ? rainIntensity * 0.14 : rainIntensity * 0.04, now, 0.2);
    }
  }

  playBrakeScreech() {
    if (!this.initialized || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1850;
    filt.Q.value = 6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 0.17);
  }

  playHorn(style = 'classic') {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (style === 'musical') {
      [523, 659, 784, 659, 1046].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 1400;
        g.gain.setValueAtTime(0.06, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.095);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.sfxBus);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.1);
      });
      return;
    }

    [415, 523].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const filt = this.ctx.createBiquadFilter();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      filt.type = 'bandpass';
      filt.frequency.value = 1150;
      filt.Q.value = 1.4;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      g.gain.linearRampToValueAtTime(0.055, now + 0.21);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.42);
    });
  }

  playIndicatorClick(on) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(on ? 920 : 680, now);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playCollision(intensity = 0.6) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.22);
    g.gain.setValueAtTime(Math.min(0.28, 0.14 + intensity * 0.14), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playPickup() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.09, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.22);
    });
  }

  playDropoff() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.075);
      g.gain.setValueAtTime(0.11, now + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.35);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.36);
    });
  }

  playServiceChime() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 659.25, 880].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      g.gain.setValueAtTime(0.08, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.24);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.25);
    });
  }

  startMusic() {
    if (!this.initialized || !this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    this.musicTimer = setInterval(() => this.playMusicStep(), 132);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playMusicStep() {
    if (!this.musicPlaying || !this.ctx || !this.musicBus || this.musicVol <= 0.005) return;
    const now = this.ctx.currentTime;
    const step = this.musicStep % 32;
    this.musicStep += 1;

    const bassLine = [130.81, 130.81, 146.83, 164.81, 196.0, 174.61, 146.83, 130.81];
    const leadLine = [523.25, 0, 587.33, 659.25, 0, 783.99, 659.25, 0, 523.25, 493.88, 440, 0, 523.25, 587.33, 659.25, 0];

    if (step % 4 === 0 || step % 16 === 10) {
      const k = this.ctx.createOscillator();
      const kg = this.ctx.createGain();
      k.type = 'sine';
      k.frequency.setValueAtTime(140, now);
      k.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      kg.gain.setValueAtTime(step % 4 === 0 ? 0.45 : 0.24, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      k.connect(kg);
      kg.connect(this.musicBus);
      k.start(now);
      k.stop(now + 0.14);
    }

    if (step % 2 === 1 && this.noiseBuffer) {
      const h = this.ctx.createBufferSource();
      h.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5400;
      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(step % 4 === 3 ? 0.1 : 0.05, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      h.connect(hp);
      hp.connect(hg);
      hg.connect(this.musicBus);
      h.start(now);
      h.stop(now + 0.045);
    }

    if (step % 2 === 0) {
      const bf = bassLine[Math.floor(step / 4) % bassLine.length];
      const b = this.ctx.createOscillator();
      const bfFilt = this.ctx.createBiquadFilter();
      const bg = this.ctx.createGain();
      b.type = 'sawtooth';
      b.frequency.setValueAtTime(bf, now);
      bfFilt.type = 'lowpass';
      bfFilt.frequency.setValueAtTime(420, now);
      bg.gain.setValueAtTime(0.16, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      b.connect(bfFilt);
      bfFilt.connect(bg);
      bg.connect(this.musicBus);
      b.start(now);
      b.stop(now + 0.2);
    }

    const lf = leadLine[step % leadLine.length];
    if (lf > 0 && step >= 8) {
      const l = this.ctx.createOscillator();
      const lg = this.ctx.createGain();
      l.type = 'triangle';
      l.frequency.setValueAtTime(lf, now);
      lg.gain.setValueAtTime(0.08, now);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      l.connect(lg);
      lg.connect(this.musicBus);
      l.start(now);
      l.stop(now + 0.17);
    }
  }

  playCountdownBeep(isGo = false) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = isGo ? [784, 1046.5] : [440];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isGo ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      g.gain.setValueAtTime(isGo ? 0.16 : 0.12, now + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.42 : 0.22));
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + idx * 0.04);
      osc.stop(now + (isGo ? 0.44 : 0.24));
    });
  }

  playCheckpointChime() {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    [659.25, 987.77].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      g.gain.setValueAtTime(0.11, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.2);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.22);
    });
  }

  playRaceFinish(won = true) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = won ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 440.0, 493.88];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.11);
      g.gain.setValueAtTime(0.14, now + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.45);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.47);
    });
  }
}
