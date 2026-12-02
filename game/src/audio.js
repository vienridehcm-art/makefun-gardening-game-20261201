// Sunny Patch — every sound is synthesised with WebAudio, no audio files.
// One clear job: sound effects and the soft ambient loop.

/** Create the audio engine. Nothing sounds until unlock() runs from a user gesture. */
export function createAudio() {
  return {
    context: null,
    master: null,
    muted: false,
    ambientNodes: null,
    unlocked: false,
  };
}

/** Start (or resume) the AudioContext from a click or key press. */
export function unlockAudio(audio) {
  if (audio.unlocked) {
    if (audio.context !== null && audio.context.state === 'suspended') audio.context.resume();
    return;
  }
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (Ctor === undefined) return;
  audio.context = new Ctor();
  audio.master = audio.context.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(audio.context.destination);
  audio.unlocked = true;
  startAmbient(audio);
}

/** Toggle mute; returns the new muted state. */
export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master !== null) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}

function tone(audio, frequency, startAt, duration, type, volume, slideTo) {
  if (audio.context === null || audio.master === null) return;
  const osc = audio.context.createOscillator();
  const gain = audio.context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startAt);
  if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, startAt + duration);
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.05);
}

function noiseBurst(audio, startAt, duration, volume, lowpass) {
  if (audio.context === null || audio.master === null) return;
  const length = Math.max(1, Math.floor(audio.context.sampleRate * duration));
  const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  const filter = audio.context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = audio.context.createGain();
  gain.gain.setValueAtTime(volume, startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start(startAt);
}

/** Play one named effect: plant, water, harvest, coin, buy, error, day. */
export function playEffect(audio, name) {
  if (audio.context === null || audio.master === null || audio.muted) return;
  const now = audio.context.currentTime;
  if (name === 'plant') {
    tone(audio, 180, now, 0.12, 'sine', 0.25, 90);
    noiseBurst(audio, now, 0.08, 0.12, 900);
  } else if (name === 'water') {
    noiseBurst(audio, now, 0.35, 0.22, 2400);
    tone(audio, 620, now + 0.05, 0.2, 'sine', 0.08, 340);
  } else if (name === 'harvest') {
    tone(audio, 520, now, 0.1, 'triangle', 0.22);
    tone(audio, 780, now + 0.07, 0.14, 'triangle', 0.22);
  } else if (name === 'coin') {
    tone(audio, 988, now, 0.12, 'sine', 0.2);
    tone(audio, 1319, now + 0.09, 0.2, 'sine', 0.2);
  } else if (name === 'buy') {
    tone(audio, 660, now, 0.09, 'square', 0.08);
    tone(audio, 880, now + 0.08, 0.12, 'square', 0.08);
  } else if (name === 'error') {
    tone(audio, 140, now, 0.16, 'sawtooth', 0.1, 110);
  } else if (name === 'day') {
    tone(audio, 392, now, 0.16, 'sine', 0.16);
    tone(audio, 523, now + 0.12, 0.16, 'sine', 0.16);
    tone(audio, 659, now + 0.24, 0.22, 'sine', 0.16);
  }
}

/**
 * The ambient loop: two slow, quiet sine voices a fifth apart, gently swaying,
 * plus a faint filtered-noise breeze that restarts itself every few seconds.
 */
function startAmbient(audio) {
  if (audio.context === null || audio.master === null) return;
  const gain = audio.context.createGain();
  gain.gain.value = 0.05;
  gain.connect(audio.master);
  const voices = [];
  for (const [frequency, detune] of [[220, 0], [330, 4], [440, -3]]) {
    const osc = audio.context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    osc.detune.value = detune;
    const voiceGain = audio.context.createGain();
    voiceGain.gain.value = 0.33;
    const lfo = audio.context.createOscillator();
    lfo.frequency.value = 0.07 + Math.random() * 0.05;
    const lfoGain = audio.context.createGain();
    lfoGain.gain.value = 0.15;
    lfo.connect(lfoGain);
    lfoGain.connect(voiceGain.gain);
    osc.connect(voiceGain);
    voiceGain.connect(gain);
    osc.start();
    lfo.start();
    voices.push(osc, lfo);
  }
  audio.ambientNodes = { gain, voices };
}
