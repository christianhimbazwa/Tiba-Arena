/**
 * Synthétiseur audio, vibration, musique légère et voix parlée (Web Speech API).
 * Fonctionne hors ligne sans fichier audio externe.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private vibrationEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;

  public setEnabled(value: boolean) {
    this.enabled = value;
    if (!value) {
      this.stopSurvivMusic();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVibrationEnabled(value: boolean) {
    this.vibrationEnabled = value;
  }

  public vibrate(pattern: number | number[] = 35) {
    if (!this.vibrationEnabled || typeof navigator === 'undefined') return;
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  public speak(text: string, options?: { pitch?: number; rate?: number }) {
    if (!this.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'fr-FR';
      utter.rate = options?.rate ?? 1.05;
      utter.pitch = options?.pitch ?? 1.0;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis errors
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    delay = 0,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = ctx.currentTime + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // Ignore autoplay errors
    }
  }

  public startSurvivMusic() {
    if (!this.enabled || typeof window === 'undefined') return;
    if (this.musicTimer !== null) return;
    const melody = [329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 349.23, 392.0];
    this.musicTimer = window.setInterval(() => {
      if (!this.enabled) return;
      const note = melody[this.musicStep % melody.length];
      this.playTone(note, 0.16, 'triangle', 0.018, 0);
      if (this.musicStep % 2 === 0) {
        this.playTone(note / 2, 0.2, 'sine', 0.015, 0);
      }
      this.musicStep += 1;
    }, 340);
  }

  public stopSurvivMusic() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playFootstep() {
    this.playTone(115 + Math.random() * 20, 0.045, 'triangle', 0.025, 0);
  }

  public playPickup() {
    this.playTone(659.25, 0.07, 'sine', 0.06, 0);
    this.playTone(880.0, 0.09, 'sine', 0.05, 0.05);
    this.vibrate(15);
  }

  public playSlotInvalid() {
    this.playTone(190, 0.09, 'sawtooth', 0.045, 0);
    this.playTone(165, 0.1, 'sawtooth', 0.04, 0.07);
    this.vibrate(40);
  }

  public playHealSuccess() {
    this.playTone(523.25, 0.1, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 0.12, 'triangle', 0.09, 0.16);
    this.playTone(1046.5, 0.22, 'triangle', 0.08, 0.24);
    this.vibrate([25, 35, 50]);
  }

  public playClueRevealed() {
    this.playTone(587.33, 0.09, 'sine', 0.06, 0);
    this.playTone(783.99, 0.11, 'sine', 0.05, 0.06);
    this.vibrate(20);
  }

  public playDropItem() {
    this.playTone(440, 0.07, 'triangle', 0.06, 0);
    this.vibrate(25);
  }

  public playSuccess() {
    this.playTone(523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.08, 0.09);
    this.playTone(783.99, 0.24, 'triangle', 0.09, 0.18);
    this.vibrate([30, 40, 60]);
  }

  public playError(isGrave = false) {
    if (isGrave) {
      this.playTone(220, 0.18, 'sawtooth', 0.06, 0);
      this.playTone(174.61, 0.26, 'sawtooth', 0.06, 0.16);
      this.vibrate([90, 40, 90]);
    } else {
      this.playTone(311.13, 0.14, 'triangle', 0.07, 0);
      this.playTone(261.63, 0.18, 'triangle', 0.06, 0.11);
      this.vibrate(55);
    }
  }

  public playTimerTick() {
    this.playTone(880, 0.05, 'sine', 0.03, 0);
  }

  public playAuscultationSound(kind: 'heart' | 'lungs' | 'sibilant') {
    const ctx = this.getContext();
    if (!ctx) return;
    if (kind === 'heart') {
      [0, 0.72].forEach((offset) => {
        this.playTone(75, 0.09, 'sine', 0.14, offset);
        this.playTone(58, 0.11, 'sine', 0.12, offset + 0.17);
      });
    } else if (kind === 'sibilant') {
      this.playTone(460, 0.55, 'sine', 0.04, 0.05);
      this.playTone(510, 0.45, 'sine', 0.03, 0.68);
    } else {
      try {
        const bufferSize = ctx.sampleRate * 0.9;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.08 * Math.sin((Math.PI * i) / bufferSize);
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 480;
        source.connect(filter);
        filter.connect(ctx.destination);
        source.start();
      } catch {
        // Ignore
      }
    }
    this.vibrate(25);
  }
}

export const soundEngine = new SoundEngine();
