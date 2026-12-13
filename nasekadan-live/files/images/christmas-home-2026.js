/* NašeKadaň.cz — homepage Christmas decoration, 2026/27. No external dependencies. */
(function () {
  'use strict';
  var root = document.documentElement;
  var className = 'nk-christmas-home';
  // Both boundaries are Prague winter time (UTC+01:00), independent of visitor timezone.
  var start = Date.parse('2026-12-01T00:00:00+01:00');
  var end = Date.parse('2027-01-07T00:00:00+01:00');
  var newYear = Date.parse('2027-01-01T00:00:00+01:00');
  var isHome = location.pathname === '/' || location.pathname === '/index.html';
  var timer;

  function update() {
    var now = Date.now();
    var active = isHome && now >= start && now < end;
    root.classList.toggle(className, active);
    var greeting = document.getElementById('nk-christmas-welcome');
    if (greeting) {
      greeting.hidden = !active;
      if (active) {
        var title = greeting.querySelector('[data-nk-christmas-title]');
        var eyebrow = greeting.querySelector('[data-nk-christmas-eyebrow]');
        var note = greeting.querySelector('[data-nk-christmas-note]');
        if (title) title.textContent = now >= newYear ? 'Šťastný nový rok, Kadani.' : 'Krásné Vánoce, Kadani.';
        if (eyebrow) eyebrow.textContent = now >= newYear ? 'SVÁTEČNÍ KADAŇ · 2027' : 'ADVENT A VÁNOCE · 2026';
        if (note) note.textContent = now >= newYear ? 'Ať je nový rok plný dobrých zpráv a společných chvil.' : 'Pohodové svátky plné radosti a společných chvil přeje NašeKadaň.cz.';
      }
    }
    clearTimeout(timer);
    if (active) {
      var boundary = now < newYear ? newYear : end;
      timer = setTimeout(update, Math.max(1000, Math.min(86400000, boundary - now + 50)));
    }
  }

  // Run in <head>, before the page paints; the static greeting reserves its space.
  update();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', update, { once: true });
  window.addEventListener('pageshow', update);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) update(); });
})();
