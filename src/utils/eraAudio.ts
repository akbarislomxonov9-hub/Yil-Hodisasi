/**
 * Enhanced Web Audio synthesizer for decade-authentic vinyl mood playback,
 * plus offline WAV export and AudioBuffer synthesis for MP4 video muxing.
 */

function getDecadeCharacter(decade: number) {
  if (decade <= 1960) {
    return { wave: 'triangle' as OscillatorType, filterStart: 780, filterEnd: 360, crackle: 0.022, swing: 0.06 };
  }
  if (decade <= 1980) {
    return { wave: 'sawtooth' as OscillatorType, filterStart: 1150, filterEnd: 460, crackle: 0.014, swing: 0.02 };
  }
  if (decade <= 2000) {
    return { wave: 'triangle' as OscillatorType, filterStart: 1350, filterEnd: 520, crackle: 0.008, swing: 0.01 };
  }
  return { wave: 'sine' as OscillatorType, filterStart: 1650, filterEnd: 680, crackle: 0.004, swing: 0 };
}

function scheduleChordStep(
  ctx: BaseAudioContext,
  dest: AudioNode,
  freqs: number[],
  startTime: number,
  durationSec: number,
  decade: number
) {
  const char = getDecadeCharacter(decade);

  // Warm bass root note (one octave lower)
  const bassOsc = ctx.createOscillator();
  const bassFilter = ctx.createBiquadFilter();
  const bassEnv = ctx.createGain();
  bassOsc.type = 'sine';
  bassOsc.frequency.setValueAtTime(Math.max(55, (freqs[0] ?? 130.8) / 2), startTime);
  bassFilter.type = 'lowpass';
  bassFilter.frequency.setValueAtTime(280, startTime);
  bassEnv.gain.setValueAtTime(0.0001, startTime);
  bassEnv.gain.linearRampToValueAtTime(0.24, startTime + 0.08);
  bassEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec * 0.96);
  bassOsc.connect(bassFilter);
  bassFilter.connect(bassEnv);
  bassEnv.connect(dest);
  bassOsc.start(startTime);
  bassOsc.stop(startTime + durationSec);

  // Chord pad voices
  freqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = i === 0 ? 'sine' : char.wave;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(char.filterStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(char.filterEnd, startTime + durationSec);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.20 / Math.max(1, freqs.length), startTime + 0.14 + i * 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec * 0.95);

    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(startTime + i * 0.025);
    osc.stop(startTime + durationSec);
  });

  // Gentle upper-octave melodic bell/arpeggio
  const arpStep = durationSec / 4;
  for (let s = 0; s < 3; s += 1) {
    const base = freqs[(s + 1) % freqs.length] ?? freqs[0] ?? 261.6;
    const t = startTime + (s + 0.35) * arpStep + (s % 2 === 1 ? char.swing : 0);
    if (t >= startTime + durationSec - 0.1) continue;
    const mel = ctx.createOscillator();
    const melEnv = ctx.createGain();
    mel.type = 'sine';
    mel.frequency.setValueAtTime(base * 2, t);
    melEnv.gain.setValueAtTime(0.0001, t);
    melEnv.gain.linearRampToValueAtTime(0.075, t + 0.025);
    melEnv.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.9, arpStep * 1.4));
    mel.connect(melEnv);
    melEnv.connect(dest);
    mel.start(t);
    mel.stop(t + Math.min(1.0, arpStep * 1.5));
  }
}

class EraAudioPlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private masterGain: GainNode | null = null;
  private crackleNode: AudioBufferSourceNode | null = null;
  private chordIndex = 0;

  start(chords: number[][], tempoMs: number, decade = 1990): boolean {
    this.stop();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx || chords.length === 0) return false;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.24, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    this.chordIndex = 0;

    // Subtle vintage vinyl needle crackle bed
    const char = getDecadeCharacter(decade);
    const bufferLen = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufferLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferLen; i += 1) {
      const r = Math.random();
      data[i] = r > 0.9985 ? (Math.random() * 2 - 1) * 0.7 : (Math.random() * 2 - 1) * 0.03;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(char.crackle, this.ctx.currentTime);
    noise.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start();
    this.crackleNode = noise;

    const playNext = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime + 0.02;
      const freqs = chords[this.chordIndex % chords.length];
      this.chordIndex += 1;
      scheduleChordStep(this.ctx, this.masterGain, freqs, now, tempoMs / 1000, decade);
    };

    playNext();
    this.timer = window.setInterval(playNext, tempoMs);
    return true;
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.crackleNode) {
      try {
        this.crackleNode.stop();
      } catch {
        // ignore
      }
      this.crackleNode = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
  }
}

export const eraAudio = new EraAudioPlayer();

export async function renderEraAudioBuffer(
  chords: number[][],
  tempoMs: number,
  decade: number,
  durationSec: number,
  sampleRate = 44100
): Promise<AudioBuffer> {
  const totalSamples = Math.max(1, Math.floor(durationSec * sampleRate));
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);
  const master = offline.createGain();
  master.gain.setValueAtTime(0.0001, 0);
  master.gain.linearRampToValueAtTime(0.32, Math.min(0.8, durationSec * 0.1));
  if (durationSec > 2) {
    master.gain.setValueAtTime(0.32, durationSec - 1.2);
    master.gain.linearRampToValueAtTime(0.0001, durationSec - 0.05);
  }
  master.connect(offline.destination);

  const stepSec = Math.max(0.8, tempoMs / 1000);
  let idx = 0;
  for (let t = 0; t < durationSec; t += stepSec) {
    const freqs = chords[idx % chords.length];
    idx += 1;
    scheduleChordStep(offline, master, freqs, t, Math.min(stepSec, durationSec - t + 0.2), decade);
  }

  return offline.startRendering();
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const blockAlign = numChannels * (bitDepth / 8);
  const byteRate = sampleRate * blockAlign;
  const dataLength = buffer.length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch += 1) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < buffer.length; i += 1) {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function renderEraAudioWavBlob(
  chords: number[][],
  tempoMs: number,
  decade: number,
  durationSec = 24
): Promise<Blob> {
  const buf = await renderEraAudioBuffer(chords, tempoMs, decade, durationSec, 44100);
  return audioBufferToWavBlob(buf);
}
