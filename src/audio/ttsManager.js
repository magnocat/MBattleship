/**
 * Gerenciador de Vozes (TTS) em pt-BR com timbre único por navio e legendas visuais.
 */

export const SHIP_VOICE_PROFILES = {
  carrier: { pitch: 0.9, rate: 1.0, label: 'Comandante do Porta-Aviões' },
  battleship: { pitch: 0.7, rate: 0.9, label: 'Oficial do Encouraçado' },
  cruiser: { pitch: 1.0, rate: 1.05, label: 'Oficial do Cruzador' },
  submarine: { pitch: 0.8, rate: 0.85, label: 'Capitão do Submarino' },
  destroyer: { pitch: 1.2, rate: 1.15, label: 'Piloto do Contratorpedeiro' },
};

export class TTSManager {
  constructor(onSubtitle = () => {}) {
    this.voiceVolume = 0.85;
    this.voiceMuted = false;
    this.onSubtitle = onSubtitle;
  }

  setVoiceVolume(vol) {
    this.voiceVolume = Math.max(0, Math.min(1, Number(vol) || 0));
  }

  setVoiceMuted(muted) {
    this.voiceMuted = Boolean(muted);
    if (this.voiceMuted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  speak(text, shipId = 'cruiser') {
    const profile = SHIP_VOICE_PROFILES[shipId] || SHIP_VOICE_PROFILES.cruiser;
    this.onSubtitle(`[${profile.label}] ${text}`);

    if (this.voiceMuted || this.voiceVolume <= 0) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'pt-BR';
      utter.volume = this.voiceVolume;
      utter.pitch = profile.pitch;
      utter.rate = profile.rate;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignora indisponibilidade de síntese de voz
    }
  }
}
