/**
 * A soft piano rendition of "Happy Birthday" for the museum.
 *
 * The melody is public domain, and this arrangement is written out note by
 * note here: no recording, no download, no licence. It starts only after the
 * visitor taps "Enter Museum", which satisfies modern browser autoplay rules.
 *
 * To use your own song instead, put it in public/audio/ and set "musicFile" in
 * content/museum.json to e.g. "/audio/our-song.mp3".
 */

const TEMPO = 76;
const BEAT_SECONDS = 60 / TEMPO;
const STEP_SECONDS = BEAT_SECONDS / 2; // the score moves in eighth notes
const LOOP_STEPS = 60;

// [midi note, start step, length in steps, velocity]
const MELODY = [
  // Happy birthday to you
  [67, 4, 1, 0.42], [67, 5, 1, 0.42], [69, 6, 2, 0.55], [67, 8, 2, 0.5], [72, 10, 2, 0.55], [71, 12, 4, 0.5],
  // Happy birthday to you
  [67, 16, 1, 0.4], [67, 17, 1, 0.4], [69, 18, 2, 0.52], [67, 20, 2, 0.48], [74, 22, 2, 0.55], [72, 24, 4, 0.48],
  // Happy birthday, dear Jari
  [67, 28, 1, 0.4], [67, 29, 1, 0.4], [79, 30, 2, 0.6], [76, 32, 2, 0.52], [72, 34, 2, 0.55], [71, 36, 2, 0.5], [69, 38, 4, 0.48],
  // Happy birthday to you
  [77, 44, 1, 0.5], [77, 45, 1, 0.5], [76, 46, 2, 0.52], [72, 48, 2, 0.48], [74, 50, 2, 0.55], [72, 52, 6, 0.46]
];

// One gentle chord per three beats, following the tune.
const BARS = [
  { step: 0, notes: [48, 55, 60, 64] }, // C
  { step: 6, notes: [48, 55, 60, 64] },
  { step: 12, notes: [43, 50, 55, 59] }, // G
  { step: 18, notes: [43, 50, 55, 59] },
  { step: 24, notes: [48, 55, 60, 64] },
  { step: 30, notes: [48, 55, 60, 64] },
  { step: 36, notes: [43, 50, 55, 59] },
  { step: 42, notes: [41, 48, 53, 57] }, // F
  { step: 48, notes: [48, 55, 60, 64] },
  { step: 54, notes: [48, 55, 60, 64] }
];

const SCORE = [];
function add(midi, step, length, velocity) {
  SCORE.push({ midi, step, length, velocity });
}
for (const event of MELODY) add(...event);
for (const bar of BARS) {
  // A quiet bass note under each chord.
  add(bar.notes[0] - 12, bar.step, 6, 0.1);
  add(bar.notes[0], bar.step, 6, 0.08);
  // A slow broken chord, like a left hand at the piano.
  const pattern = [0, 2, 1, 3];
  for (let beat = 0; beat < 3; beat++) {
    const note = bar.notes[pattern[beat % pattern.length]] + (beat === 2 ? 12 : 0);
    add(note, bar.step + beat * 2, 2, 0.1);
  }
}
SCORE.sort((a, b) => a.step - b.step);
const LOOP_SECONDS = LOOP_STEPS * STEP_SECONDS;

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
    this.loopStart = 0;
    this.index = 0;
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

    this.loopStart = context.currentTime + 0.25;
    this.index = 0;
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
    const context = this.context;
    const ahead = context.currentTime + 1.2;
    for (let guard = 0; guard < 240; guard++) {
      const event = SCORE[this.index];
      if (!event) break;
      const when = this.loopStart + event.step * STEP_SECONDS;
      if (when > ahead) break;
      if (when >= context.currentTime - 0.05) {
        const duration = Math.max(0.35, event.length * STEP_SECONDS * 2.1);
        const pan = 0.42 + ((event.midi % 7) / 7) * 0.16;
        this.note(midiToFreq(event.midi), when, event.velocity, duration, pan);
      }
      this.index++;
      if (this.index >= SCORE.length) {
        this.index = 0;
        this.loopStart += LOOP_SECONDS;
      }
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
