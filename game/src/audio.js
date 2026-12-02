// Synthesised sound effects with the Web Audio API: no audio files, no network.
// Every effect is a short oscillator envelope built on first user gesture
// (browsers block audio before one). M toggles mute.

export function createSoundBank() {
  const bank = {
    context: null,
    master: null,
    muted: false,
  };

  bank.ensureContext = function ensureAudioContext() {
    if (bank.context) {
      if (bank.context.state === 'suspended') bank.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    bank.context = new AudioContext();
    bank.master = bank.context.createGain();
    bank.master.gain.value = 0.16;
    bank.master.connect(bank.context.destination);
  };

  function playTone(freqStart, freqEnd, durationSeconds, type, volume) {
    if (!bank.context || bank.muted) return;
    const now = bank.context.currentTime;
    const oscillator = bank.context.createOscillator();
    const gain = bank.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freqStart, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + durationSeconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);
    oscillator.connect(gain);
    gain.connect(bank.master);
    oscillator.start(now);
    oscillator.stop(now + durationSeconds + 0.02);
  }

  // Pickup blip climbs in pitch with the combo multiplier: the reward is audible.
  bank.playPickup = function playPickupSound(multiplier) {
    const base = 520 + Math.min(multiplier, 8) * 55;
    playTone(base, base * 1.6, 0.12, 'sine', 0.9);
  };

  bank.playBrightPickup = function playBrightPickupSound() {
    playTone(660, 1320, 0.18, 'triangle', 0.9);
    playTone(990, 1980, 0.22, 'sine', 0.5);
  };

  // A shard strike: low thud plus a noise-ish saw drop. The reason for the death is loud.
  bank.playShardHit = function playShardHitSound() {
    playTone(180, 40, 0.35, 'sawtooth', 1.0);
    playTone(90, 30, 0.4, 'square', 0.6);
  };

  bank.playPowerup = function playPowerupSound() {
    playTone(440, 880, 0.16, 'triangle', 0.8);
    playTone(660, 1320, 0.2, 'sine', 0.6);
  };

  bank.playWaveStart = function playWaveStartSound() {
    playTone(392, 392, 0.1, 'triangle', 0.7);
    playTone(523, 523, 0.12, 'triangle', 0.7);
    playTone(659, 659, 0.18, 'triangle', 0.7);
  };

  bank.playGameOver = function playGameOverSound() {
    playTone(392, 392, 0.22, 'triangle', 0.8);
    playTone(311, 311, 0.22, 'triangle', 0.8);
    playTone(233, 110, 0.5, 'triangle', 0.8);
  };

  bank.toggleMute = function toggleMute() {
    bank.muted = !bank.muted;
    return bank.muted;
  };

  return bank;
}
