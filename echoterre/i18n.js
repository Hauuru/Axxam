/* BASCULE FR / EN — Échoterre
   La langue est mémorisée dans localStorage et appliquée à toutes les pages. */
(function () {
  'use strict';

  var STORAGE_KEY = 'echoterre-lang';

  function getLang() {
    try { return localStorage.getItem(STORAGE_KEY) || 'fr'; }
    catch (e) { return 'fr'; }
  }

  function setLang(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
    applyLang(lang);
  }

  function applyLang(lang) {
    document.documentElement.setAttribute('lang', lang);

    // Title and meta description
    var title = document.querySelector('title');
    if (title && title.dataset.enTitle) {
      if (!title.dataset.frTitle) title.dataset.frTitle = title.textContent;
      title.textContent = lang === 'en' ? title.dataset.enTitle : title.dataset.frTitle;
    }
    document.querySelectorAll('meta[data-en-content]').forEach(function (meta) {
      if (!meta.dataset.frContent) meta.dataset.frContent = meta.getAttribute('content');
      meta.setAttribute('content', lang === 'en' ? meta.dataset.enContent : meta.dataset.frContent);
    });

    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
    });
    // Traduire les attributs (alt, aria-label, title) via data-en-*
    document.querySelectorAll('[data-en-alt]').forEach(function (el) {
      if (lang === 'en') el.setAttribute('alt', el.dataset.enAlt);
      else el.setAttribute('alt', el.dataset.frAlt || el.dataset.enAlt);
    });
    document.querySelectorAll('[data-en-aria]').forEach(function (el) {
      if (lang === 'en') el.setAttribute('aria-label', el.dataset.enAria);
      else el.setAttribute('aria-label', el.dataset.frAria || el.dataset.enAria);
    });
  }

  // Initialiser dès que possible (éviter un flash de la mauvaise langue)
  applyLang(getLang());

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { setLang(btn.dataset.lang); });
    });
  });
})();
