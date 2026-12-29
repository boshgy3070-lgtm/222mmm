let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, startOffset = 0, type: OscillatorType = 'sine', gainPeak = 0.08): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startOffset);
    osc.stop(ctx.currentTime + startOffset + duration + 0.02);
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export function playCorrectSound(): void {
  playTone(587.33, 0.14, 0, 'sine', 0.08);
  playTone(880, 0.22, 0.09, 'sine', 0.08);
}

export function playWrongSound(): void {
  playTone(260, 0.18, 0, 'triangle', 0.06);
  playTone(215, 0.22, 0.1, 'triangle', 0.05);
}

export function playStageCompleteSound(): void {
  playTone(523.25, 0.18, 0, 'sine', 0.08);
  playTone(659.25, 0.18, 0.12, 'sine', 0.08);
  playTone(783.99, 0.24, 0.24, 'sine', 0.09);
  playTone(1046.5, 0.38, 0.38, 'sine', 0.1);
}

export function playCertificateFanfare(): void {
  playTone(523.25, 0.22, 0, 'sine', 0.08);
  playTone(659.25, 0.22, 0.14, 'sine', 0.08);
  playTone(783.99, 0.22, 0.28, 'sine', 0.09);
  playTone(1046.5, 0.45, 0.44, 'sine', 0.1);
}
