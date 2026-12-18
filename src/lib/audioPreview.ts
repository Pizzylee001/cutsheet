type AudioPreset = 'afrobeats' | 'lofi' | 'synth';

let activeCtx: AudioContext | null = null;
let activeTimer: number | null = null;

export function stopStemPreview(): void {
  if (activeTimer !== null) {
    window.clearInterval(activeTimer);
    activeTimer = null;
  }
  if (activeCtx) {
    activeCtx.close().catch(() => undefined);
    activeCtx = null;
  }
}

/**
 * Generates a short deterministic studio loop via Web Audio API so buyers can audition
 * each release without relying on external audio CDN links.
 */
export function playStemPreview(
  preset: AudioPreset,
  onProgress: (ratio: number) => void,
  onEnded: () => void
): void {
  stopStemPreview();

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    onEnded();
    return;
  }

  const ctx = new AudioCtx();
  activeCtx = ctx;

  const patterns: Record<AudioPreset, { bpm: number; notes: number[]; wave: OscillatorType }> = {
    afrobeats: { bpm: 108, notes: [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 392.0, 440.0], wave: 'triangle' },
    lofi: { bpm: 84, notes: [220.0, 261.63, 329.63, 392.0, 196.0, 246.94, 293.66, 349.23], wave: 'sine' },
    synth: { bpm: 124, notes: [329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 440.0, 523.25], wave: 'square' },
  };

  const { bpm, notes, wave } = patterns[preset];
  const stepSec = 60 / bpm / 2;
  const totalDuration = notes.length * stepSec;
  const startTime = ctx.currentTime + 0.03;

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime + idx * stepSec);

    gain.gain.setValueAtTime(0.0001, startTime + idx * stepSec);
    gain.gain.exponentialRampToValueAtTime(0.11, startTime + idx * stepSec + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + (idx + 0.9) * stepSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime + idx * stepSec);
    osc.stop(startTime + (idx + 1) * stepSec);
  });

  const startedAt = performance.now();
  activeTimer = window.setInterval(() => {
    const elapsedSec = (performance.now() - startedAt) / 1000;
    const ratio = Math.min(1, elapsedSec / totalDuration);
    onProgress(ratio);
    if (ratio >= 1) {
      stopStemPreview();
      onEnded();
    }
  }, 50);
}
