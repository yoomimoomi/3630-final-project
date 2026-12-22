// Chord library and SVG chord-diagram renderer.
// Any element with data-chord="G" becomes a diagram card with a "Hear it" button.
window.Chords = (function () {
  'use strict';

  // frets/fingers are ordered low E (6th) to high e (1st). -1 = muted, 0 = open.
  const CHORDS = {
    Em: { frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0], tip: 'The easiest chord: two fingers, all six strings ring.' },
    Am: { frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0], tip: 'Same shape as E major, moved over one string. Skip the low E.' },
    C: { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], tip: 'Arch your ring finger so the open G string can ring.' },
    G: { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3], tip: 'Spread your hand across the neck; strum all six strings.' },
    D: { frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2], tip: 'Strum only the top four strings, starting from the open D.' },
    E: { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], tip: 'Em plus your index finger on the G string, 1st fret.' },
    A: { frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0], tip: 'Three fingers squeezed into the 2nd fret. Skip the low E.' },
    Dm: { frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1], tip: 'A sadder D: index finger moves to the 1st fret of the high e.' },
  };

  function render(name) {
    const chord = CHORDS[name];
    if (!chord) return '';
    const left = 30, top = 40, stringGap = 22, fretGap = 30, frets = 4;
    const width = left * 2 + stringGap * 5;
    const height = top + fretGap * frets + 20;
    const parts = [];
    parts.push('<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="' + name + ' chord diagram">');
    parts.push('<rect x="' + left + '" y="' + (top - 4) + '" width="' + stringGap * 5 + '" height="5" fill="#1e1b4b"/>');
    for (let f = 1; f <= frets; f++) {
      const y = top + f * fretGap;
      parts.push('<line x1="' + left + '" y1="' + y + '" x2="' + (left + stringGap * 5) + '" y2="' + y + '" stroke="#9ca3af" stroke-width="2"/>');
    }
    for (let s = 0; s < 6; s++) {
      const x = left + s * stringGap;
      parts.push('<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + (top + fretGap * frets) + '" stroke="#4b5563" stroke-width="' + (2.4 - s * 0.25) + '"/>');
      const fret = chord.frets[s];
      if (fret < 0) {
        parts.push('<text x="' + x + '" y="' + (top - 12) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#dc2626">×</text>');
      } else if (fret === 0) {
        parts.push('<circle cx="' + x + '" cy="' + (top - 17) + '" r="6" fill="none" stroke="#1e1b4b" stroke-width="2"/>');
      } else {
        const y = top + (fret - 0.5) * fretGap;
        parts.push('<circle cx="' + x + '" cy="' + y + '" r="9.5" fill="#f59e0b" stroke="#1e1b4b" stroke-width="1.5"/>');
        parts.push('<text x="' + x + '" y="' + (y + 4.5) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#1e1b4b">' + chord.fingers[s] + '</text>');
      }
      parts.push('<text x="' + x + '" y="' + (height - 4) + '" text-anchor="middle" font-size="11" fill="#6b7280">' + window.GuitarAudio.STRING_NAMES[s] + '</text>');
    }
    parts.push('</svg>');
    return parts.join('');
  }

  function play(name, direction) {
    if (CHORDS[name]) window.GuitarAudio.playChord(CHORDS[name].frets, direction);
  }

  function mountAll(root) {
    (root || document).querySelectorAll('[data-chord]').forEach(function (el) {
      const name = el.dataset.chord;
      if (!CHORDS[name]) return;
      el.classList.add('chord-card', 'text-center');
      el.innerHTML =
        '<div class="chord-name fs-4">' + name + '</div>' +
        render(name) +
        (el.hasAttribute('data-chord-tip') ? '<p class="small text-muted mb-2">' + CHORDS[name].tip + '</p>' : '') +
        '<button type="button" class="btn btn-sm btn-outline-dark">' +
        '<svg class="icon"><use href="icons/sprite.svg#i-note"/></svg> Hear it</button>';
      el.querySelector('button').addEventListener('click', function () { play(name); });
    });
  }

  document.addEventListener('DOMContentLoaded', function () { mountAll(); });

  return { CHORDS: CHORDS, render: render, play: play, mountAll: mountAll };
})();
