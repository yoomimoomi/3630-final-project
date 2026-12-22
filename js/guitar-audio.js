// Guitar sounds played with Tone.js from real acoustic guitar recordings in samples/.
// Requires vendor/tone/Tone.js to be loaded first.
window.GuitarAudio = (function () {
  'use strict';

  // Open strings, low E (6th string) to high E (1st string), as MIDI note numbers.
  const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
  const OPEN_STRINGS = OPEN_MIDI.map(function (m) { return 440 * Math.pow(2, (m - 69) / 12); });
  const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];

  // samples/ holds every note from D2 (MIDI 38) to D5 (MIDI 74), named like "As2.mp3" for A#2.
  const urls = {};
  for (let midi = 38; midi <= 74; midi++) {
    const note = Tone.Frequency(midi, 'midi').toNote();
    urls[note] = note.replace('#', 's') + '.mp3';
  }

  const reverb = new Tone.Reverb({ decay: 1.6, wet: 0.15 }).toDestination();
  const sampler = new Tone.Sampler({ urls: urls, baseUrl: 'samples/', release: 1.2 }).connect(reverb);
  const clickSynth = new Tone.Synth({
    oscillator: { type: 'square' },
    envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.01 },
    volume: -8,
  }).toDestination();

  function context() {
    if (Tone.getContext().state !== 'running') Tone.start();
    return Tone.getContext();
  }

  // Scheduled sounds (trainer, metronome) are dropped until the samples finish loading;
  // sounds triggered by a click wait for loading and then play.
  function whenReady(when, play) {
    context();
    const scheduled = when !== undefined;
    if (sampler.loaded) {
      play(scheduled ? when : Tone.now());
    } else if (!scheduled) {
      Tone.loaded().then(function () { play(Tone.now()); });
    }
  }

  function noteFor(stringIndex, fret) {
    return Tone.Frequency(OPEN_MIDI[stringIndex] + (fret || 0), 'midi').toNote();
  }

  function playString(stringIndex, fret, when) {
    whenReady(when, function (start) {
      sampler.triggerAttackRelease(noteFor(stringIndex, fret), 2.5, start, 0.85);
    });
  }

  // frets: array of 6 values (low E to high e); -1 means the string is muted.
  function playChord(frets, direction, when) {
    whenReady(when, function (start) {
      const order = [0, 1, 2, 3, 4, 5];
      if (direction === 'up') order.reverse();
      const base = direction === 'up' ? 0.55 : 0.7;
      let offset = 0;
      order.forEach(function (s) {
        if (frets[s] < 0) return;
        const velocity = base + Math.random() * 0.2;
        sampler.triggerAttackRelease(noteFor(s, frets[s]), 2.5, start + offset, velocity);
        offset += 0.025;
      });
    });
  }

  function click(accent, when) {
    context();
    clickSynth.triggerAttackRelease(accent ? 'C6' : 'G5', 0.03, when === undefined ? Tone.now() : when);
  }

  return {
    OPEN_STRINGS: OPEN_STRINGS,
    STRING_NAMES: STRING_NAMES,
    context: context,
    playString: playString,
    playChord: playChord,
    click: click,
  };
})();
