// Practice page: quiz, practice checklist, metronome, strumming trainer, chord flashcards.
(function () {
  'use strict';

  /* ---------- Quiz ---------- */
  const QUESTIONS = [
    {
      q: 'From the thickest string to the thinnest, what are the notes of standard tuning?',
      options: ['E A D G B E', 'E B G D A E', 'A D G C E A', 'G C E A D G'],
      answer: 0,
      why: 'A popular mnemonic: "Eddie Ate Dynamite, Good Bye Eddie."',
    },
    {
      q: 'Where should your fingertip press a string for the clearest sound?',
      options: ['Directly on top of the fret wire', 'Just behind the fret wire', 'In the exact middle between two frets', 'As close to the nut as possible'],
      answer: 1,
      why: 'Pressing just behind the fret needs the least pressure and avoids buzzing.',
    },
    {
      q: 'On a chord diagram, what does an "×" above a string mean?',
      options: ['Play that string open', 'Press it at the 10th fret', 'Do not play (mute) that string', 'Use your thumb'],
      answer: 2,
      why: 'An × means mute or skip the string; an O means play it open.',
    },
    {
      q: 'Which chord uses only two fingers and lets all six strings ring?',
      options: ['C major', 'D major', 'E minor', 'G major'],
      answer: 2,
      why: 'E minor: middle finger on the A string and ring finger on the D string, both at the 2nd fret.',
    },
    {
      q: 'For the D major chord, which strings should you strum?',
      options: ['All six', 'Only the top four (D G B e)', 'Only the low E and A', 'Only the B and high e'],
      answer: 1,
      why: 'D major starts on the open D string, so skip the low E and A.',
    },
    {
      q: 'What is the best way to practice changing chords as a beginner?',
      options: ['Play as fast as possible right away', 'Slowly, with a metronome, then gradually speed up', 'Only practice one chord a week', 'Look away from the guitar'],
      answer: 1,
      why: 'Clean and slow beats fast and sloppy. Raise the tempo only when the change is smooth.',
    },
    {
      q: 'Your fingertips hurt after the first week. What should you do?',
      options: ['Stop playing for a month', 'Press much harder to toughen them', 'Practice in short sessions daily; calluses will form', 'Switch to playing with gloves'],
      answer: 2,
      why: 'Short, regular practice builds calluses in two to three weeks.',
    },
    {
      q: 'In the strumming pattern "D – D U – U D U", what do D and U stand for?',
      options: ['Down and up strums', 'D chord and Um chord', 'Damp and unmute', 'Double and unison'],
      answer: 0,
      why: 'D is a downstroke toward the floor; U is an upstroke toward the ceiling.',
    },
  ];

  const quizEl = document.getElementById('quiz');
  if (quizEl) {
    const scoreEl = document.getElementById('quiz-score');
    let answered = 0;
    let correct = 0;

    function renderQuiz() {
      answered = 0;
      correct = 0;
      scoreEl.textContent = '';
      quizEl.innerHTML = '';
      QUESTIONS.forEach(function (item, qi) {
        const card = document.createElement('div');
        card.className = 'card mb-3';
        card.innerHTML =
          '<div class="card-body">' +
          '<h3 class="h6 fw-bold">' + (qi + 1) + '. ' + item.q + '</h3>' +
          '<div class="list-group"></div>' +
          '<p class="feedback small mt-2 mb-0" hidden></p>' +
          '</div>';
        const list = card.querySelector('.list-group');
        const feedback = card.querySelector('.feedback');
        item.options.forEach(function (opt, oi) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'list-group-item list-group-item-action quiz-option';
          btn.textContent = opt;
          btn.addEventListener('click', function () {
            if (list.dataset.done) return;
            list.dataset.done = '1';
            answered++;
            const isRight = oi === item.answer;
            if (isRight) correct++;
            btn.classList.add(isRight ? 'correct' : 'wrong');
            list.children[item.answer].classList.add('correct');
            feedback.hidden = false;
            feedback.innerHTML = (isRight ? '<strong class="text-success">Correct!</strong> ' : '<strong class="text-danger">Not quite.</strong> ') + item.why;
            if (answered === QUESTIONS.length) showScore();
          });
          list.appendChild(btn);
        });
        quizEl.appendChild(card);
      });
    }

    function showScore() {
      const pct = Math.round((correct / QUESTIONS.length) * 100);
      const msg = pct === 100 ? 'Perfect! You are ready to play.' : pct >= 70 ? 'Great job! Review the ones you missed.' : 'Keep going! Revisit the Tutorial and try again.';
      scoreEl.innerHTML = '<div class="alert alert-warning mb-0"><strong>Score: ' + correct + ' / ' + QUESTIONS.length + ' (' + pct + '%)</strong> ' + msg + '</div>';
      scoreEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    document.getElementById('quiz-reset').addEventListener('click', renderQuiz);
    renderQuiz();
  }

  /* ---------- Practice checklist (saved in localStorage) ---------- */
  const checklist = document.getElementById('checklist');
  if (checklist) {
    const KEY = 'fretpath-checklist';
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    const boxes = checklist.querySelectorAll('input[type="checkbox"]');
    const bar = document.getElementById('checklist-progress');

    function updateProgress() {
      const done = Array.prototype.filter.call(boxes, function (b) { return b.checked; }).length;
      const pct = Math.round((done / boxes.length) * 100);
      bar.style.width = pct + '%';
      bar.textContent = done + ' / ' + boxes.length;
      bar.parentElement.setAttribute('aria-valuenow', pct);
    }

    boxes.forEach(function (box) {
      box.checked = !!saved[box.id];
      box.addEventListener('change', function () {
        saved[box.id] = box.checked;
        localStorage.setItem(KEY, JSON.stringify(saved));
        updateProgress();
      });
    });
    document.getElementById('checklist-reset').addEventListener('click', function () {
      boxes.forEach(function (b) { b.checked = false; });
      localStorage.removeItem(KEY);
      Object.keys(saved).forEach(function (k) { delete saved[k]; });
      updateProgress();
    });
    updateProgress();
  }

  /* ---------- Shared look-ahead scheduler (metronome + strumming) ---------- */
  function createScheduler(onStep, stepsPerBeat) {
    let timer = null;
    let nextTime = 0;
    let step = 0;
    let bpm = 80;

    function tick() {
      const ac = window.GuitarAudio.context();
      while (nextTime < ac.currentTime + 0.12) {
        const stepAt = nextTime;
        const current = step;
        onStep(current, stepAt);
        nextTime += 60 / bpm / stepsPerBeat;
        step++;
      }
    }

    return {
      start: function () {
        const ac = window.GuitarAudio.context();
        step = 0;
        nextTime = ac.currentTime + 0.08;
        timer = setInterval(tick, 25);
        tick();
      },
      stop: function () {
        clearInterval(timer);
        timer = null;
      },
      setBpm: function (v) { bpm = v; },
      get running() { return timer !== null; },
    };
  }

  // Run a UI update at the moment the scheduled sound actually plays.
  function atAudioTime(time, fn) {
    const delay = (time - window.GuitarAudio.context().currentTime) * 1000;
    setTimeout(fn, Math.max(0, delay));
  }

  /* ---------- Metronome ---------- */
  const metroBtn = document.getElementById('metro-toggle');
  if (metroBtn) {
    const bpmInput = document.getElementById('metro-bpm');
    const bpmLabel = document.getElementById('metro-bpm-label');
    const dots = document.querySelectorAll('#metro-dots .beat-dot');
    const metro = createScheduler(function (step, time) {
      const beat = step % 4;
      window.GuitarAudio.click(beat === 0, time);
      atAudioTime(time, function () {
        dots.forEach(function (d, i) {
          d.classList.toggle('on', i === beat);
          d.classList.toggle('accent', i === 0);
        });
      });
    }, 1);

    function syncBpm() {
      bpmLabel.textContent = bpmInput.value;
      metro.setBpm(Number(bpmInput.value));
    }
    bpmInput.addEventListener('input', syncBpm);
    syncBpm();

    metroBtn.addEventListener('click', function () {
      if (metro.running) {
        metro.stop();
        metroBtn.textContent = 'Start';
        dots.forEach(function (d) { d.classList.remove('on'); });
      } else {
        metro.start();
        metroBtn.textContent = 'Stop';
      }
    });
  }

  /* ---------- Strumming trainer ---------- */
  const strumBtn = document.getElementById('strum-toggle');
  if (strumBtn) {
    // Eight eighth-note slots per bar: D = down, U = up, '' = miss (hand still moves).
    const PATTERNS = {
      basic: ['D', '', 'D', '', 'D', '', 'D', ''],
      eighths: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'],
      folk: ['D', '', 'D', 'U', '', 'U', 'D', 'U'],
    };
    const patternSelect = document.getElementById('strum-pattern');
    const progressionSelect = document.getElementById('strum-progression');
    const bpmInput = document.getElementById('strum-bpm');
    const bpmLabel = document.getElementById('strum-bpm-label');
    const arrowsEl = document.getElementById('strum-arrows');
    const chordNow = document.getElementById('strum-chord');
    const chordDiagram = document.getElementById('strum-diagram');
    let shownChord = null;

    function drawArrows() {
      const pattern = PATTERNS[patternSelect.value];
      const counts = ['1', '&', '2', '&', '3', '&', '4', '&'];
      arrowsEl.innerHTML = pattern.map(function (p, i) {
        const symbol = p === 'D' ? '↓' : p === 'U' ? '↑' : '·';
        return '<div class="d-inline-block text-center"><span class="strum-arrow" data-i="' + i + '">' + symbol + '</span><div class="small text-muted">' + counts[i] + '</div></div>';
      }).join('');
    }

    function showChord(name) {
      if (name === shownChord) return;
      shownChord = name;
      chordNow.textContent = name;
      chordDiagram.innerHTML = window.Chords.render(name);
    }

    const strummer = createScheduler(function (step, time) {
      const pattern = PATTERNS[patternSelect.value];
      const progression = progressionSelect.value.split(' ');
      const slot = step % 8;
      const chord = progression[Math.floor(step / 8) % progression.length];
      const stroke = pattern[slot];
      if (stroke) {
        window.GuitarAudio.playChord(window.Chords.CHORDS[chord].frets, stroke === 'D' ? 'down' : 'up', time);
      }
      atAudioTime(time, function () {
        showChord(chord);
        arrowsEl.querySelectorAll('.strum-arrow').forEach(function (a) {
          a.classList.toggle('on', Number(a.dataset.i) === slot);
        });
      });
    }, 2);

    function syncBpm() {
      bpmLabel.textContent = bpmInput.value;
      strummer.setBpm(Number(bpmInput.value));
    }
    bpmInput.addEventListener('input', syncBpm);
    patternSelect.addEventListener('change', drawArrows);
    progressionSelect.addEventListener('change', function () {
      showChord(progressionSelect.value.split(' ')[0]);
    });
    syncBpm();
    drawArrows();
    showChord(progressionSelect.value.split(' ')[0]);

    strumBtn.addEventListener('click', function () {
      if (strummer.running) {
        strummer.stop();
        strumBtn.textContent = 'Play along';
      } else {
        strummer.start();
        strumBtn.textContent = 'Stop';
      }
    });
  }

  /* ---------- Chord flashcards ---------- */
  const flash = document.getElementById('flashcard');
  if (flash) {
    const names = Object.keys(window.Chords.CHORDS);
    const nameEl = document.getElementById('flash-name');
    const answerEl = document.getElementById('flash-answer');
    const revealBtn = document.getElementById('flash-reveal');
    const nextBtn = document.getElementById('flash-next');
    const countEl = document.getElementById('flash-count');
    let current = null;
    let seen = 0;

    function next() {
      let pick;
      do {
        pick = names[Math.floor(Math.random() * names.length)];
      } while (pick === current && names.length > 1);
      current = pick;
      nameEl.textContent = current;
      answerEl.hidden = true;
      answerEl.innerHTML = '';
      revealBtn.disabled = false;
      countEl.textContent = 'Cards practiced: ' + seen;
    }

    revealBtn.addEventListener('click', function () {
      answerEl.innerHTML = window.Chords.render(current) + '<p class="small text-muted mt-2 mb-0">' + window.Chords.CHORDS[current].tip + '</p>';
      answerEl.hidden = false;
      revealBtn.disabled = true;
      window.Chords.play(current);
    });
    nextBtn.addEventListener('click', function () {
      seen++;
      next();
    });
    next();
  }
})();
