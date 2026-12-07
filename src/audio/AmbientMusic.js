/**
 * A small generative piano for the museum.
 *
 * It is original music made in the browser (no recording, no licence, no
 * download), and it only starts after the visitor taps "Enter Museum", which
 * satisfies modern browser autoplay rules.
 *
 * To use your own song instead, put it in public/audio/ and set
 * "musicFile" in content/museum.json to e.g. "/audio/our-song.mp3".
 */

const CHORDS = [
  { root: 41, notes: [65, 69, 72, 76] }, // Fmaj7
  { root: 36, notes: [60, 64, 67, 71] }, // Cmaj7
  { root: 43, notes: [67, 71, 74, 77] }, // G6
  { root: 45, notes: [60, 64, 69, 72] } // Am7
];

const MELODY = [72, 76, 79, 81, 79, 76, 74, 72, 69, 72, 76, 79];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createReverb(context) {
  const seconds = 3.2;
  const rate = context.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = context.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * 0.6;
    }
  }
  const convolver = context.createConvolver();
  convolver.buffer = impulse;
  return convolver;
}

class MuseumMusic {
  constructor() {
    this.context = null;
    this.master = null;
    this.wet = null;
    this.timer = null;
    this.nextTime = 0;
    this.step = 0;
    this.started = false;
    this.volume = 0.55;
    this.muted = false;
    this.audioElement = null;
    this.usingFile = false;
  }

  async start(fileUrl = '') {
    if (this.started) {
      if (this.context?.state === 'suspended') await this.context.resume();
      return;
    }
    this.started = true;

    if (fileUrl) {
      try {
        this.audioElement = new Audio(fileUrl);
        this.audioElement.loop = true;
        this.audioElement.preload = 'auto';
        this.audioElement.volume = this.muted ? 0 : this.volume;
        await this.audioElement.play();
        this.usingFile = true;
        return;
      } catch {
        this.audioElement = null;
      }
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      this.context = new AudioContext();
      await this.context.resume();
    } catch {
      return;
    }
    const context = this.context;
    this.master = context.createGain();
    this.master.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 4200;
    filter.Q.value = 0.4;
    const reverb = createReverb(context);
    this.wet = context.createGain();
    this.wet.gain.value = 0.42;

    this.master.connect(filter);
    filter.connect(context.destination);
    filter.connect(reverb);
    reverb.connect(this.wet);
    this.wet.connect(context.destination);

    this.nextTime = context.currentTime + 0.15;
    this.step = 0;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.9, context.currentTime, 1.4);
    this.timer = setInterval(() => this.schedule(), 180);
    this.schedule();

    document.addEventListener('visibilitychange', this.onVisibility);
  }

  onVisibility = () => {
    if (!this.context) return;
    if (document.hidden) this.context.suspend().catch(() => {});
    else this.context.resume().catch(() => {});
  };

  schedule() {
    if (!this.context || this.context.state !== 'running') return;
    const ahead = this.context.currentTime + 0.7;
    while (this.nextTime < ahead) {
      this.playStep(this.nextTime, this.step);
      const beat = this.step % 8 === 0 ? 1.5 : 0.78;
      this.nextTime += beat + Math.random() * 0.18;
      this.step++;
    }
  }

  playStep(time, step) {
    const chord = CHORDS[Math.floor(step / 4) % CHORDS.length];
    if (step % 4 === 0) {
      this.note(midiToFreq(chord.root), time, 0.16, 4.4, 0.5);
      this.note(midiToFreq(chord.root + 12), time + 0.02, 0.08, 3.8, 0.6);
    }
    const pattern = [0, 1, 2, 3, 2, 1, 2, 3];
    const idx = pattern[step % pattern.length];
    const note = chord.notes[idx] + (step % 8 === 6 ? 12 : 0);
    this.note(midiToFreq(note), time, 0.085 + Math.random() * 0.03, 2.4, 0.8);

    if (Math.random() < 0.3) {
      const melody = MELODY[(step + 3) % MELODY.length] + 12;
      this.note(midiToFreq(melody), time + 0.06, 0.03, 2.8, 0.9);
    }
  }

  note(freq, time, volume, duration, pan = 0.5) {
    const context = this.context;
    if (!context) return;
    const now = time;
    const output = context.createGain();
    output.gain.value = 0;
    output.gain.setValueAtTime(0.0001, now);
    output.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    output.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = context.createStereoPanner();
    panner.pan.value = (pan - 0.5) * 0.8;
    output.connect(panner);
    panner.connect(this.master);

    const partials = [
      [1, 1],
      [2, 0.32],
      [3, 0.13],
      [4, 0.06],
      [5, 0.025]
    ];
    for (const [multiple, gain] of partials) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * multiple;
      osc.detune.value = (Math.random() - 0.5) * 4;
      const g = context.createGain();
      g.gain.value = gain;
      osc.connect(g);
      g.connect(output);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    }
  }

  setVolume(value) {
    this.volume = value;
    if (this.audioElement) this.audioElement.volume = this.muted ? 0 : value;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : value * 0.9, this.context.currentTime, 0.08);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.audioElement) this.audioElement.volume = muted ? 0 : this.volume;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(muted ? 0 : this.volume * 0.9, this.context.currentTime, 0.12);
    }
  }
}

export const museumMusic = new MuseumMusic();
