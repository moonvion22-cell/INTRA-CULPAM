/**
 * Procedural Web Audio Engine for INTRA CULPAM.
 * Generates dynamic per-room ambience, footsteps, puzzle SFX, VHS interference,
 * the creepy doll voice, and shadow encounter stings without external audio files.
 */
export class HorrorAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambienceGain = null;
    this.muted = false;
    this.ambienceNodes = [];
    this.ambienceInterval = null;
    this.currentRoom = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.72;
    this.masterGain.connect(this.ctx.destination);

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.45;
    this.ambienceGain.connect(this.masterGain);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }

  createNoiseBuffer(seconds = 2) {
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, rate * seconds, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  stopAmbience() {
    for (const n of this.ambienceNodes) {
      try { n.stop?.(); } catch {}
      try { n.disconnect(); } catch {}
    }
    this.ambienceNodes = [];
    if (this.ambienceInterval) {
      clearInterval(this.ambienceInterval);
      this.ambienceInterval = null;
    }
  }

  setRoomAmbience(roomId) {
    if (!this.ctx || this.currentRoom === roomId) return;
    this.currentRoom = roomId;
    this.stopAmbience();

    const now = this.ctx.currentTime;

    // Shared filtered wind/room tone noise
    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = this.createNoiseBuffer(3);
    noiseSrc.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';

    const nGain = this.ctx.createGain();
    noiseSrc.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ambienceGain);

    // Sub drone oscillator
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.connect(oscGain);
    oscGain.connect(this.ambienceGain);

    if (roomId === 'bedroom') {
      // Electrical hum + soft wind + faint wood creak
      osc.type = 'sine';
      osc.frequency.setValueAtTime(58, now);
      oscGain.gain.setValueAtTime(0.08, now);
      filter.frequency.setValueAtTime(280, now);
      filter.Q.setValueAtTime(2.5, now);
      nGain.gain.setValueAtTime(0.06, now);
      this.ambienceInterval = setInterval(() => {
        if (Math.random() < 0.35) this.playWoodCreak(0.08);
      }, 3800);
    } else if (roomId === 'hallway') {
      // Echoes, creaks, distant muffled sounds
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(44, now);
      oscGain.gain.setValueAtTime(0.09, now);
      filter.frequency.setValueAtTime(190, now);
      filter.Q.setValueAtTime(4.0, now);
      nGain.gain.setValueAtTime(0.07, now);
      this.ambienceInterval = setInterval(() => {
        if (Math.random() < 0.45) this.playWoodCreak(0.12);
        else if (Math.random() < 0.3) this.playDistantThud();
      }, 3200);
    } else if (roomId === 'kitchen') {
      // Refrigerator 110Hz hum + pipe resonance + metallic knocks
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(62, now);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(140, now);
      osc.disconnect();
      osc.connect(lp);
      lp.connect(oscGain);
      oscGain.gain.setValueAtTime(0.09, now);
      filter.frequency.setValueAtTime(420, now);
      filter.Q.setValueAtTime(5.5, now);
      nGain.gain.setValueAtTime(0.04, now);
      this.ambienceInterval = setInterval(() => {
        if (Math.random() < 0.4) this.playMetallicClink();
      }, 4200);
    } else if (roomId === 'livingRoom') {
      // Electricity + faint TV static + heavy silence
      osc.type = 'sine';
      osc.frequency.setValueAtTime(60, now);
      oscGain.gain.setValueAtTime(0.055, now);
      filter.frequency.setValueAtTime(950, now);
      filter.Q.setValueAtTime(1.2, now);
      nGain.gain.setValueAtTime(0.035, now);
    } else if (roomId === 'patio') {
      // Night wind, leaves, eerie resonance from the well
      osc.type = 'sine';
      osc.frequency.setValueAtTime(48, now);
      oscGain.gain.setValueAtTime(0.06, now);
      filter.frequency.setValueAtTime(520, now);
      filter.Q.setValueAtTime(1.8, now);
      nGain.gain.setValueAtTime(0.14, now);
      this.ambienceInterval = setInterval(() => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        filter.frequency.setTargetAtTime(320 + Math.random() * 480, t, 1.2);
        if (Math.random() < 0.3) this.playWellEcho();
      }, 4500);
    }

    noiseSrc.start();
    osc.start();
    this.ambienceNodes.push(noiseSrc, osc, filter, nGain, oscGain);
  }

  playWoodCreak(vol = 0.1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95 + Math.random() * 40, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.35);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  playDistantThud() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(75, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.45);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.52);
  }

  playMetallicClink() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680 + Math.random() * 300, t);
    g.gain.setValueAtTime(0.04, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.46);
  }

  playWellEcho() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(115, t + 1.1);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1.25);
  }

  playFootstep(surface = 'wood') {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(0.14);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = surface === 'earth' ? 420 : surface === 'tile' ? 880 : 280;
    f.Q.value = surface === 'earth' ? 1.1 : 2.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    src.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.12);
  }

  playPickup() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.14);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playKeypadBeep(pitch = 620) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, t);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  playErrorBuzzer() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.setValueAtTime(115, t + 0.12);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  playUnlock() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [340, 480, 620].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.07);
      g.gain.setValueAtTime(0.13, t + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.18);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.19);
    });
  }

  playLocked() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.12);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  playDoorOpen() {
    if (!this.ctx) return;
    this.playWoodCreak(0.22);
    setTimeout(() => this.playDistantThud(), 160);
  }

  playVHSStatic(duration = 1.6) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(duration);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1800;
    f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.02, t + duration);
    src.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + duration);
  }

  playKnifeCut() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(0.35);
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    src.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.32);
  }

  playDollVoice() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Uncanny whispered 3-syllable tone for "7 - 8 - 9"
    const freqs = [330, 311, 277];
    freqs.forEach((f, i) => {
      const start = t + i * 0.65;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      osc2.frequency.setValueAtTime(f * 1.015, start);
      osc.frequency.linearRampToValueAtTime(f * 0.94, start + 0.45);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.14, start + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
      osc.connect(g);
      osc2.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc2.start(start);
      osc.stop(start + 0.52);
      osc2.stop(start + 0.52);
    });
  }

  playShadowAppear() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Sub-bass impact + eerie dissonant screech
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + 0.9);
    subG.gain.setValueAtTime(0.45, t);
    subG.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 1.15);

    const screech = this.ctx.createOscillator();
    const sG = this.ctx.createGain();
    screech.type = 'sawtooth';
    screech.frequency.setValueAtTime(480, t);
    screech.frequency.exponentialRampToValueAtTime(210, t + 0.7);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 720;
    bp.Q.value = 3;
    sG.gain.setValueAtTime(0.14, t);
    sG.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    screech.connect(bp);
    bp.connect(sG);
    sG.connect(this.masterGain);
    screech.start(t);
    screech.stop(t + 0.85);
  }

  playEndingGrab() {
    if (!this.ctx) return;
    this.playShadowAppear();
    setTimeout(() => {
      this.playDistantThud();
      this.playDoorOpen();
    }, 1100);
  }
}
