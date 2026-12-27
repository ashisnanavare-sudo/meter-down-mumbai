// Procedural Web Audio Synthesizer for Meter Down · Mumbai
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineLfo = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.noiseBuffer = null;
    this.initialized = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicRoute = 'coastal';
    this.musicPlaying = false;
    this.musicEnabled = true;
    this.musicGain = null;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.initialized = true;

    // White noise buffer for whooshes/explosions
    const length = this.ctx.sampleRate * 1.2;
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Realistic 2-stroke Bajaj RE auto-rickshaw engine chatter
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'bandpass';
    this.engineFilter.frequency.value = 280;
    this.engineFilter.Q.value = 1.6;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 54;

    this.engineSub = this.ctx.createOscillator();
    this.engineSub.type = 'square';
    this.engineSub.frequency.value = 27;

    // LFO creates the unmistakable phut-phut-phut 2-stroke cylinder firing pulse
    this.engineLfo = this.ctx.createOscillator();
    this.engineLfo.type = 'sine';
    this.engineLfo.frequency.value = 14;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 140;
    this.engineLfo.connect(lfoDepth);
    lfoDepth.connect(this.engineFilter.frequency);

    this.engineOsc.connect(this.engineFilter);
    this.engineSub.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);

    this.engineOsc.start();
    this.engineSub.start();
    this.engineLfo.start();

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.muted || !this.musicEnabled ? 0 : 0.22;
    this.musicGain.connect(this.ctx.destination);
  }

  setMuted(m) {
    this.muted = m;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(m ? 0 : 0.05, this.ctx.currentTime, 0.05);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(m || !this.musicEnabled ? 0 : 0.22, this.ctx.currentTime, 0.06);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.muted || !this.musicEnabled ? 0 : 0.22, this.ctx.currentTime, 0.06);
    }
    if (this.musicEnabled) {
      this.init();
      this.startMusic();
    }
    return this.musicEnabled;
  }

  updateEngine(speedRatio, boosting, active) {
    if (!this.initialized || !this.ctx || !this.engineOsc) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const baseFreq = 46 + speedRatio * 112 + (boosting ? 46 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
    if (this.engineLfo) {
      this.engineLfo.frequency.setTargetAtTime(11 + speedRatio * 24 + (boosting ? 10 : 0), now, 0.06);
    }
    if (this.engineFilter) {
      this.engineFilter.frequency.setTargetAtTime(240 + speedRatio * 420 + (boosting ? 220 : 0), now, 0.06);
    }
    const vol = 0.042 + speedRatio * 0.036 + (boosting ? 0.028 : 0);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.06);
  }

  playHorn() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [415, 523].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
      gain.gain.setValueAtTime(0.045, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.22);
      gain.gain.setValueAtTime(0.045, now + 0.36);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 1.4;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.46);
    });
  }

  playCountdown(go = false) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = go ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(go ? 880 : 440, now);
    if (go) {
      osc.frequency.exponentialRampToValueAtTime(1174, now + 0.18);
    }
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (go ? 0.42 : 0.22));
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (go ? 0.44 : 0.24));
  }

  playPickup() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.045);
      gain.gain.setValueAtTime(0.06, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.2);
    });
  }

  playNearMiss() {
    if (!this.initialized || !this.ctx || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.22);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.25);
  }

  playPothole() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.22);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playScooterLaunch() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.26);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playExplosion() {
    if (!this.initialized || !this.ctx || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + 0.42);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.46);
  }

  playJump() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.38);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  playFinish(won) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = won ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 523.25, 659.25];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      gain.gain.setValueAtTime(0.09, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.5);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.52);
    });
  }

  setMusicRoute(routeId) {
    this.musicRoute = routeId || 'coastal';
  }

  startMusic() {
    if (!this.initialized || !this.ctx || this.musicPlaying || !this.musicEnabled) return;
    this.musicPlaying = true;
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.muted || !this.musicEnabled ? 0 : 0.22, this.ctx.currentTime, 0.06);
    }
    const stepMs = 117; // ~128 BPM 16th-note arcade groove
    this.musicTimer = setInterval(() => this.playMusicStep(), stepMs);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playMusicStep() {
    if (!this.musicPlaying || !this.ctx || !this.musicGain || this.muted || !this.musicEnabled) return;
    const now = this.ctx.currentTime;
    const step = this.musicStep % 32;
    this.musicStep += 1;

    // Route-specific royalty-free scales & basslines
    const TRACKS = {
      coastal: {
        bass: [130.81, 130.81, 146.83, 164.81, 196.0, 196.0, 164.81, 146.83],
        lead: [523.25, 0, 659.25, 587.33, 0, 783.99, 659.25, 0, 523.25, 587.33, 659.25, 0, 880.0, 783.99, 659.25, 0],
      },
      juhu: {
        bass: [110.0, 110.0, 130.81, 146.83, 164.81, 146.83, 130.81, 98.0],
        lead: [440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25, 440.0, 0, 392.0, 440.0, 523.25, 0, 659.25, 0],
      },
      bkc: {
        bass: [73.42, 73.42, 87.31, 98.0, 110.0, 110.0, 98.0, 87.31],
        lead: [587.33, 587.33, 0, 698.46, 0, 783.99, 880.0, 0, 783.99, 698.46, 587.33, 0, 523.25, 587.33, 698.46, 0],
      },
      colaba: {
        bass: [98.0, 98.0, 123.47, 130.81, 146.83, 130.81, 123.47, 110.0],
        lead: [392.0, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 0, 587.33, 0, 659.25, 783.99, 659.25, 587.33, 493.88, 0],
      },
    };
    const track = TRACKS[this.musicRoute] || TRACKS.coastal;

    // Dhol-style kick on beats 0, 4, 8, 12 (+ syncopated bounce on 10, 14)
    if (step % 4 === 0 || step % 16 === 10 || step % 16 === 14) {
      const kick = this.ctx.createOscillator();
      const kg = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(145, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      kg.gain.setValueAtTime(step % 4 === 0 ? 0.52 : 0.28, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      kick.connect(kg);
      kg.connect(this.musicGain);
      kick.start(now);
      kick.stop(now + 0.14);
    }

    // Crisp tabla/hi-hat click on off-beats
    if (step % 2 === 1 && this.noiseBuffer) {
      const hat = this.ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = step % 4 === 3 ? 6500 : 4800;
      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(step % 4 === 3 ? 0.13 : 0.06, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      hat.connect(hp);
      hp.connect(hg);
      hg.connect(this.musicGain);
      hat.start(now);
      hat.stop(now + 0.05);
    }

    // Driving bassline (8th notes)
    if (step % 2 === 0) {
      const bf = track.bass[Math.floor(step / 4) % track.bass.length];
      const bass = this.ctx.createOscillator();
      const bFilt = this.ctx.createBiquadFilter();
      const bg = this.ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(bf, now);
      bFilt.type = 'lowpass';
      bFilt.frequency.setValueAtTime(520, now);
      bFilt.frequency.exponentialRampToValueAtTime(180, now + 0.16);
      bg.gain.setValueAtTime(0.22, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      bass.connect(bFilt);
      bFilt.connect(bg);
      bg.connect(this.musicGain);
      bass.start(now);
      bass.stop(now + 0.19);
    }

    // Bright plucky arcade/sitar lead melody
    const lf = track.lead[step % track.lead.length];
    if (lf > 0) {
      const lead = this.ctx.createOscillator();
      const lFilt = this.ctx.createBiquadFilter();
      const lg = this.ctx.createGain();
      lead.type = step >= 16 ? 'triangle' : 'square';
      lead.frequency.setValueAtTime(step >= 16 ? lf * 1.0 : lf, now);
      lFilt.type = 'lowpass';
      lFilt.frequency.setValueAtTime(2200, now);
      lFilt.frequency.exponentialRampToValueAtTime(680, now + 0.16);
      lg.gain.setValueAtTime(step >= 16 ? 0.14 : 0.09, now);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      lead.connect(lFilt);
      lFilt.connect(lg);
      lg.connect(this.musicGain);
      lead.start(now);
      lead.stop(now + 0.18);
    }
  }
}

