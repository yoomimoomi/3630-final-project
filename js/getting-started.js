// Getting Started page: clickable annotated guitar diagram and reference-pitch tuner.
(function () {
  'use strict';

  const PARTS = {
    headstock: { title: 'Headstock', text: 'The top of the guitar. It holds the tuning pegs and often the brand logo.' },
    pegs: { title: 'Tuning pegs (machine heads)', text: 'Turn these to tighten (raise the pitch) or loosen (lower the pitch) each string.' },
    nut: { title: 'Nut', text: 'A small grooved strip that spaces the strings and marks the start of the fretboard. Open strings vibrate from here.' },
    neck: { title: 'Neck & fretboard', text: 'The long wooden piece your fretting hand wraps around. The flat face is the fretboard.' },
    frets: { title: 'Frets', text: 'Metal strips across the fretboard. Pressing behind a fret shortens the string and raises the note by one half-step per fret.' },
    markers: { title: 'Fret markers (inlays)', text: 'Dots on the 3rd, 5th, 7th, 9th and 12th frets help you find your place quickly.' },
    strings: { title: 'Strings', text: 'Six strings, numbered 6 (thickest, low E) to 1 (thinnest, high e).' },
    soundhole: { title: 'Sound hole', text: 'Projects sound out of the hollow body. Strum just above or slightly toward the neck from it.' },
    body: { title: 'Body', text: 'The hollow wooden box that amplifies the vibrating strings. It rests on your leg when seated.' },
    bridge: { title: 'Bridge & saddle', text: 'Anchors the strings to the body and passes their vibration into the top of the guitar.' },
  };

  const info = document.getElementById('part-info');
  const labels = document.querySelectorAll('.guitar-diagram .label');
  labels.forEach(function (label) {
    label.setAttribute('tabindex', '0');
    label.setAttribute('role', 'button');
    function show() {
      const part = PARTS[label.dataset.part];
      labels.forEach(function (l) { l.classList.toggle('active', l === label); });
      info.innerHTML = '<strong>' + part.title + ':</strong> ' + part.text;
    }
    label.addEventListener('click', show);
    label.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        show();
      }
    });
  });

  document.querySelectorAll('[data-string]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.GuitarAudio.playString(Number(btn.dataset.string), 0);
    });
  });
})();
