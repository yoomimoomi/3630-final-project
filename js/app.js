// Shared behavior for every FretPath page: service worker, install prompt,
// offline banner, active nav link, and text-to-speech narration.
(function () {
  'use strict';

  if ('serviceWorker' in navigator) {
    // When an updated service worker takes over, reload once so the page doesn't keep running old cached files.
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloaded) return;
      reloaded = true;
      window.location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) {
        console.warn('Service worker registration failed:', err);
      });
    });
  }

  // Install button (Chrome/Edge/Android fire beforeinstallprompt).
  let deferredPrompt = null;
  const installButtons = document.querySelectorAll('.install-btn');
  installButtons.forEach(function (btn) {
    btn.hidden = true;
    btn.addEventListener('click', async function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installButtons.forEach(function (b) { b.hidden = true; });
    });
  });
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    installButtons.forEach(function (b) { b.hidden = false; });
  });
  window.addEventListener('appinstalled', function () {
    installButtons.forEach(function (b) { b.hidden = true; });
  });

  function updateOnlineStatus() {
    document.body.classList.toggle('is-offline', !navigator.onLine);
  }
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();

  const page = document.body.dataset.page;
  document.querySelectorAll('.fp-navbar .nav-link[data-page]').forEach(function (link) {
    if (link.dataset.page === page) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }
  });

  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Narration: <button data-narrate="#section-id">Listen</button> reads that section aloud.
  const synth = window.speechSynthesis;
  let activeButton = null;

  function resetButton(btn) {
    if (!btn) return;
    btn.classList.remove('active');
    btn.querySelector('.narrate-text').textContent = btn.dataset.label;
  }

  function pickVoice() {
    const voices = synth.getVoices();
    return voices.find(function (v) { return /en[-_]US/i.test(v.lang); }) ||
      voices.find(function (v) { return /^en/i.test(v.lang); }) || null;
  }

  document.querySelectorAll('[data-narrate]').forEach(function (btn) {
    if (!synth) {
      btn.disabled = true;
      btn.title = 'Narration is not supported in this browser';
      return;
    }
    const textEl = btn.querySelector('.narrate-text');
    btn.dataset.label = textEl.textContent;

    btn.addEventListener('click', function () {
      const wasThisButton = activeButton === btn;
      synth.cancel();
      resetButton(activeButton);
      activeButton = null;
      if (wasThisButton) return;

      const target = document.querySelector(btn.dataset.narrate);
      if (!target) return;
      const text = (target.dataset.narration || target.innerText).replace(/\s+/g, ' ').trim();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      const voice = pickVoice();
      if (voice) utterance.voice = voice;
      utterance.onend = function () {
        if (activeButton === btn) {
          resetButton(btn);
          activeButton = null;
        }
      };
      activeButton = btn;
      btn.classList.add('active');
      textEl.textContent = 'Stop';
      synth.speak(utterance);
    });
  });

  window.addEventListener('pagehide', function () {
    if (synth) synth.cancel();
  });
})();
