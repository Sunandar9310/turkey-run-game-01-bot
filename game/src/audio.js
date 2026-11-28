// Every sound in Gobble Dash is synthesised with WebAudio: no audio files,
// no network, nothing to load. Each effect is a short oscillator or filtered
// noise burst. The context is created on the first user gesture (browsers
// refuse audio before one), and every call before that is a silent no-op.
export function createSound() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return context;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      return context;
    } catch {
      return null;
    }
  }

  function tone({ frequency, endFrequency, type = 'sine', at = 0, length = 0.12, volume = 1 }) {
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + at;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + length);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  function noise({ at = 0, length = 0.15, volume = 1, lowpass = 1200 }) {
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + at;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * length));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    // Call from a user gesture (start / restart) so the browser lets audio in.
    unlock() {
      ensure();
    },
    jump() {
      tone({ frequency: 280, endFrequency: 620, type: 'triangle', length: 0.14, volume: 0.8 });
    },
    dash() {
      noise({ length: 0.22, volume: 0.7, lowpass: 2600 });
      tone({ frequency: 500, endFrequency: 900, type: 'sawtooth', length: 0.16, volume: 0.25 });
    },
    slide() {
      noise({ length: 0.18, volume: 0.4, lowpass: 900 });
    },
    corn() {
      tone({ frequency: 880, length: 0.07, volume: 0.7 });
      tone({ frequency: 1318, at: 0.06, length: 0.1, volume: 0.7 });
    },
    feather() {
      tone({ frequency: 660, length: 0.08, volume: 0.7 });
      tone({ frequency: 880, at: 0.07, length: 0.08, volume: 0.7 });
      tone({ frequency: 1320, at: 0.14, length: 0.14, volume: 0.7 });
    },
    pie() {
      tone({ frequency: 523, length: 0.1, volume: 0.7 });
      tone({ frequency: 659, at: 0.09, length: 0.1, volume: 0.7 });
      tone({ frequency: 784, at: 0.18, length: 0.16, volume: 0.7 });
    },
    hit() {
      noise({ length: 0.2, volume: 1, lowpass: 700 });
      tone({ frequency: 160, endFrequency: 60, type: 'square', length: 0.2, volume: 0.6 });
    },
    stumble() {
      noise({ length: 0.12, volume: 0.6, lowpass: 500 });
    },
    gobble() {
      // Two low gobbles: the turkey announcing itself.
      tone({ frequency: 220, endFrequency: 140, type: 'square', length: 0.09, volume: 0.5 });
      tone({ frequency: 200, endFrequency: 120, type: 'square', at: 0.12, length: 0.09, volume: 0.5 });
      tone({ frequency: 240, endFrequency: 150, type: 'square', at: 0.24, length: 0.12, volume: 0.5 });
    },
    farmerShout() {
      tone({ frequency: 180, endFrequency: 320, type: 'sawtooth', length: 0.25, volume: 0.5 });
      tone({ frequency: 140, endFrequency: 90, type: 'sawtooth', at: 0.22, length: 0.3, volume: 0.5 });
    },
    stage() {
      tone({ frequency: 523, length: 0.1, volume: 0.6 });
      tone({ frequency: 784, at: 0.1, length: 0.16, volume: 0.6 });
    },
    caught() {
      tone({ frequency: 392, length: 0.16, volume: 0.7 });
      tone({ frequency: 311, at: 0.16, length: 0.16, volume: 0.7 });
      tone({ frequency: 233, at: 0.32, length: 0.34, volume: 0.7 });
    },
    escaped() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((frequency, index) => {
        tone({ frequency, at: index * 0.11, length: 0.16, volume: 0.7 });
      });
    },
  };
}
