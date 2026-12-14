/**
 * Gerenciador de Áudio Procedural via Web Audio API.
 * Controles independentes de volume e mudo para Música e Efeitos Sonoros.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.musicVolume = 0.35;
    this.sfxVolume = 0.75;
    this.musicMuted = false;
    this.sfxMuted = false;
    this.musicOsc = null;
    this.musicGain = null;
  }

  _ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return null;
    this.ctx = new AudioCtx();
    return this.ctx;
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    this._syncMusicGain();
  }

  setMusicMuted(muted) {
    this.musicMuted = Boolean(muted);
    this._syncMusicGain();
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
  }

  setSfxMuted(muted) {
    this.sfxMuted = Boolean(muted);
  }

  _syncMusicGain() {
    if (!this.musicGain || !this.ctx) return;
    const target = this.musicMuted ? 0 : this.musicVolume * 0.12;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  startAmbientMusic() {
    const ctx = this._ensureContext();
    if (!ctx || this.musicOsc) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = 65.41; // C2 ambiente naval
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    gain.gain.value = this.musicMuted ? 0 : this.musicVolume * 0.12;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.musicOsc = osc;
    this.musicGain = gain;
  }

  _effectiveSfxGain(scale = 1) {
    if (this.sfxMuted || this.sfxVolume <= 0) return 0;
    return this.sfxVolume * scale;
  }

  playSonarPing() {
    const ctx = this._ensureContext();
    const vol = this._effectiveSfxGain(0.3);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.35);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  playWeaponFire(weapon) {
    const ctx = this._ensureContext();
    const vol = this._effectiveSfxGain(0.4);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;

    if (weapon === 'torpedo') {
      this.playSonarPing();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.linearRampToValueAtTime(85, now + 0.4);
      gain.gain.setValueAtTime(vol * 0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.43);
    } else if (weapon === 'artillery') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.45);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (weapon === 'airstrike') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.35);
      gain.gain.setValueAtTime(vol * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.42);
    } else {
      // Míssil / Míssil rápido
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.28);
      gain.gain.setValueAtTime(vol * 0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.31);
    }
  }

  playImpact(isHit) {
    const ctx = this._ensureContext();
    const vol = this._effectiveSfxGain(0.45);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * (isHit ? 0.45 : 0.3));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = isHit ? 'lowpass' : 'bandpass';
    filter.frequency.value = isHit ? 320 : 950;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isHit ? 0.44 : 0.28));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }
}
