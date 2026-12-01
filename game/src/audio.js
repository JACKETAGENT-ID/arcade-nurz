// WebAudio beeps, generated in code: no sound files, no network. A tiny synth voice
// (oscillator + gain envelope) plays one blip per event; the audio context is created
// on the first user gesture so browsers allow it.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = undefined;
      }
    }
    if (context && context.state === 'suspended') void context.resume();
    return context ?? null;
  }

  function blip(freqStart, freqEnd, duration, type, volume) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    collect(chain) {
      const base = 520 + chain * 90;
      blip(base, base * 1.6, 0.12, 'sine', 0.16);
    },
    harpoon() {
      blip(900, 220, 0.09, 'square', 0.07);
    },
    rockBreak() {
      blip(180, 60, 0.18, 'triangle', 0.18);
    },
    hit() {
      blip(220, 40, 0.35, 'sawtooth', 0.22);
    },
    nearMiss() {
      blip(1400, 1800, 0.06, 'sine', 0.1);
    },
    waveUp() {
      blip(440, 440, 0.1, 'sine', 0.12);
      setTimeout(() => blip(660, 660, 0.1, 'sine', 0.12), 90);
      setTimeout(() => blip(880, 880, 0.14, 'sine', 0.12), 180);
    },
    gameOver() {
      blip(330, 330, 0.16, 'triangle', 0.16);
      setTimeout(() => blip(247, 247, 0.16, 'triangle', 0.16), 160);
      setTimeout(() => blip(165, 110, 0.3, 'triangle', 0.16), 320);
    },
  };
}
