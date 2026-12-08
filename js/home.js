/* Phish Net — home page: "spot the five red flags" and the progress dashboard. */
(function () {
  'use strict';
  var $ = PN.$, $all = PN.$all, esc = PN.esc;

  var FLAGS = {
    urgent: { title: 'Urgent threat in the subject', text: '"Final notice" and "deleted in 24 hours" are there to rush you. Real services warn you well ahead and do not threaten.' },
    sender: { title: 'Fake sender address', text: '"cloudb0x" uses a zero instead of the letter o, and the domain is not the company\'s real one. Always read the address, not just the name.' },
    greeting: { title: 'Generic greeting', text: '"Dear Valued Customer" means the sender may not know your name. Your real provider usually does.' },
    info: { title: 'Asks for your password and personal details', text: 'No real company asks you to "confirm" your password or date of birth through an email link.' },
    link: { title: 'The button goes to a different site', text: 'Hovering shows http://cloudb0x-verify.top, a lookalike name with a cheap .top ending, not the real CloudBox site.' }
  };
  var ORDER = ['sender', 'urgent', 'greeting', 'info', 'link'];

  function found() { return PN.store.get('redflags', []); }

  function renderFlags() {
    var f = found();
    $all('#redflag-email .flag').forEach(function (el) {
      el.classList.toggle('found', f.indexOf(el.getAttribute('data-flag')) !== -1);
    });
    $('#flag-count').textContent = f.length + ' / 5 found';
    $('#flag-explain').innerHTML = ORDER.filter(function (k) { return f.indexOf(k) !== -1; }).map(function (k) {
      return '<li><strong>' + esc(FLAGS[k].title) + '.</strong> <span class="muted">' + esc(FLAGS[k].text) + '</span></li>';
    }).join('') + (f.length === 5 ? '<li>You found all five. Next, try the <a href="simulator.html">simulator</a>, where nothing is highlighted.</li>' : '');
  }

  // Show a fake status-bar URL on hover, like a browser does.
  var tip = null;
  function showUrl(el) {
    tip = document.createElement('div');
    tip.className = 'hover-url';
    tip.textContent = el.getAttribute('data-href');
    document.body.appendChild(tip);
  }
  function hideUrl() { if (tip) { tip.remove(); tip = null; } }

  document.addEventListener('DOMContentLoaded', function () {
    $all('#redflag-email .flag').forEach(function (el) {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      var pick = function () {
        var k = el.getAttribute('data-flag');
        var f = found();
        if (f.indexOf(k) === -1) { f.push(k); PN.store.set('redflags', f); }
        if (f.length === 5) PN.award('sharp-eye');
        renderFlags(); renderProgress();
      };
      el.addEventListener('click', pick);
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      if (el.getAttribute('data-href')) {
        el.addEventListener('mouseenter', function () { showUrl(el); });
        el.addEventListener('mouseleave', hideUrl);
        el.addEventListener('focus', function () { showUrl(el); });
        el.addEventListener('blur', hideUrl);
      }
    });
    $('#flag-reset').onclick = function () { PN.store.set('redflags', []); renderFlags(); renderProgress(); };
    $('#flag-reveal').onclick = function () { PN.store.set('redflags', ORDER.slice()); renderFlags(); renderProgress(); };
    renderFlags();
    renderProgress();
  });

  function renderProgress() {
    var lessons = PN.store.get('lessons', {});
    var nLessons = Object.keys(lessons).length;
    var quiz = PN.store.get('quizBest', null);
    var sim = PN.store.get('simBest', null);
    var used = PN.store.get('checkersUsed', {});
    var rows = [
      ['Lessons', nLessons + '/8'],
      ['Best quiz', quiz == null ? '–' : quiz + '/10'],
      ['Simulator', sim == null ? '–' : sim + '/6'],
      ['Checkers used', Object.keys(used).length + '/3']
    ];
    $('#progress').innerHTML = rows.map(function (r) {
      return '<li><div class="num">' + r[1] + '</div><div class="lbl">' + r[0] + '</div></li>';
    }).join('');
    PN.renderBadges($('#badges'));
  }
})();
