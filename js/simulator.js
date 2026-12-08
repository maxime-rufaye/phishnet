/*
 * Phish Net — phishing simulator.
 *
 * SAFETY: the fake login form below has no name attributes, no action, and
 * its submit handler never reads the fields. It clears them and shows the
 * lesson. Nothing typed is stored, logged or sent.
 */
(function () {
  'use strict';
  var $ = PN.$, $all = PN.$all, esc = PN.esc;
  var SIM = window.PHISHNET_SIM;
  var set, answers, current, typedIntoFake;

  function load(setId) {
    set = SIM.sets.filter(function (s) { return s.id === setId; })[0] || SIM.sets[0];
    answers = {};
    typedIntoFake = false;
    current = set.emails[0].id;
    $('#sim-summary').innerHTML = '';
    renderList(); renderEmail();
  }

  function score() {
    return set.emails.filter(function (e) { return answers[e.id] && answers[e.id].correct; }).length;
  }

  function renderList() {
    $('#inbox-list').innerHTML = set.emails.map(function (e) {
      var a = answers[e.id];
      var mark = a ? (a.correct ? '<span class="pill low">✓</span>' : '<span class="pill high">✗</span>') : '';
      return '<button class="inbox-item' + (e.id === current ? ' active' : '') + '" data-id="' + e.id + '">' +
        '<div class="row"><span class="from">' + esc(e.fromName) + '</span><span class="spacer"></span><span class="small muted">' + esc(e.time) + '</span></div>' +
        '<div class="row"><span class="subj">' + esc(e.subject) + '</span><span class="spacer"></span>' + mark + '</div>' +
        '<div class="prev">' + esc(e.preview) + '</div></button>';
    }).join('');
    $all('#inbox-list .inbox-item').forEach(function (b) { b.onclick = function () { current = b.getAttribute('data-id'); renderList(); renderEmail(); }; });
    var answered = Object.keys(answers).length;
    $('#sim-score').textContent = answered + ' / ' + set.emails.length + ' answered · ' + score() + ' correct';
  }

  function emailById(id) { return set.emails.filter(function (e) { return e.id === id; })[0]; }

  function renderEmail() {
    var e = emailById(current), a = answers[e.id];
    var html = '<div class="email"><div class="email-head">' +
      '<div class="subj">' + esc(e.subject) + '</div>' +
      '<div><strong>From:</strong> ' + esc(e.fromName) + ' &lt;' + esc(e.fromAddr) + '&gt;</div>' +
      '<div><strong>To:</strong> jordan.lee@northfield.edu</div></div>' +
      '<div class="email-body">' + e.body + '</div></div>' +
      '<div class="inbox-actions">';
    if (!a) {
      html += '<div class="row"><span class="small muted">What do you do with this email?</span><span class="spacer"></span>' +
        '<button class="btn ghost" id="act-safe">Looks safe</button><button class="btn" id="act-report">Report phishing</button></div>';
    } else {
      html += '<div class="verdict ' + (a.correct ? 'low' : 'high') + '"><div class="v-title">' + (a.correct ? 'Correct' : 'Not quite') + '</div>' +
        '<p style="margin:6px 0">This email is <strong>' + (e.phishing ? 'phishing' : 'real') + '</strong>. You ' + (a.reported ? 'reported it' : 'marked it safe') + '.</p>' +
        '<strong>' + (e.phishing ? 'Warning signs:' : 'Why it is real:') + '</strong><ul>' + e.cues.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
        (e.phishing ? '<p class="small muted" style="margin:0">NIST Phish Scale: ' + e.phishScale.cues + ' cues, ' + esc(e.phishScale.premise) + ' premise alignment · ' + esc(e.phishScale.difficulty) + '</p>' : '') +
        '</div>' + nextButton();
    }
    html += '</div>';
    $('#inbox-view').innerHTML = html;

    if ($('#act-report')) $('#act-report').onclick = function () { judge(e, true); };
    if ($('#act-safe')) $('#act-safe').onclick = function () { judge(e, false); };
    if ($('#act-next')) $('#act-next').onclick = function () { current = $('#act-next').getAttribute('data-id'); renderList(); renderEmail(); };

    // Links: show the real address on hover; phishing links open the fake login page.
    $all('#inbox-view [data-href]').forEach(function (l) {
      l.setAttribute('tabindex', '0');
      l.setAttribute('role', 'link');
      l.addEventListener('mouseenter', function () { showUrl(l.getAttribute('data-href')); });
      l.addEventListener('mouseleave', hideUrl);
      l.addEventListener('focus', function () { showUrl(l.getAttribute('data-href')); });
      l.addEventListener('blur', hideUrl);
      var open = function () {
        hideUrl();
        var loginId = l.getAttribute('data-login');
        if (loginId && SIM.logins[loginId]) openFakeLogin(SIM.logins[loginId], e);
        else PN.toast('In a real inbox this would open ' + l.getAttribute('data-href') + '. Links are turned off in the simulator.');
      };
      l.addEventListener('click', open);
      l.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') open(); });
    });
  }

  function nextButton() {
    var next = set.emails.filter(function (x) { return !answers[x.id]; })[0];
    return next ? '<div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn" id="act-next" data-id="' + next.id + '">Next email →</button></div>' : '';
  }

  function judge(e, reported) {
    answers[e.id] = { reported: reported, correct: reported === e.phishing };
    renderList(); renderEmail();
    if (Object.keys(answers).length === set.emails.length) finish();
  }

  function finish() {
    var s = score(), n = set.emails.length;
    var best = PN.store.get('simBest', null);
    if (best == null || s > best) PN.store.set('simBest', s);
    if (s === n) PN.award('inbox-defender');
    if (!typedIntoFake) PN.award('no-bait');
    var missed = set.emails.filter(function (e) { return !answers[e.id].correct; });
    $('#sim-summary').innerHTML = '<div style="padding-top:8px"><h2>You got ' + s + ' of ' + n + ' right</h2>' +
      (typedIntoFake ? '<p>You typed into a fake login page during this round. In real life, change that password right away.</p>' : '<p>You never typed into a fake login page. Nice.</p>') +
      (missed.length ? '<p>Look again at: ' + missed.map(function (e) { return '<strong>' + esc(e.subject) + '</strong>'; }).join(', ') + '.</p>' : '<p>Perfect round.</p>') +
      '<div class="row"><button class="btn" id="again">Try again</button><a class="btn ghost" href="learn.html">Review lessons</a></div></div>';
    $('#again').onclick = function () { load(set.id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }

  var tip = null;
  function showUrl(u) { hideUrl(); tip = document.createElement('div'); tip.className = 'hover-url'; tip.textContent = u; document.body.appendChild(tip); }
  function hideUrl() { if (tip) { tip.remove(); tip = null; } }

  function openFakeLogin(page, email) {
    var root = $('#overlay-root');
    root.innerHTML = '<div class="overlay" role="dialog" aria-modal="true" aria-label="Simulated login page">' +
      '<div class="fake-login">' +
      '<div class="sim-banner">Phish Net simulation: this is a fake page. Nothing you type is saved.</div>' +
      '<div class="fake-browser-bar"><span class="lock" aria-hidden="true">🔒</span><span style="word-break:break-all">' + esc(page.url) + '</span></div>' +
      '<div class="fake-login-body">' +
      '<div style="font-weight:800;color:' + esc(page.color) + ';font-size:1.2rem;margin-bottom:10px">' + esc(page.brand) + '</div>' +
      '<h3>' + esc(page.title) + '</h3><p style="color:#555;font-size:.9rem">' + esc(page.sub) + '</p>' +
      '<form id="fake-form" autocomplete="off" novalidate>' +
      '<input type="text" id="fake-user" placeholder="Email or username" autocomplete="off" spellcheck="false" aria-label="Email or username (simulation, not saved)">' +
      '<input type="password" id="fake-pass" placeholder="Password" autocomplete="new-password" aria-label="Password (simulation, not saved)">' +
      '<div class="row"><button type="submit" class="fake-btn" style="background:' + esc(page.color) + '">Sign in</button><span class="spacer"></span>' +
      '<button type="button" class="btn ghost sm" id="fake-close">Close this page</button></div>' +
      '</form></div></div></div>';
    $('#fake-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      // Never read the values. Clear them and move on.
      $('#fake-user').value = ''; $('#fake-pass').value = '';
      typedIntoFake = true;
      reveal(page, email);
    });
    $('#fake-close').onclick = function () {
      root.innerHTML = '';
      PN.toast('Good call. Closing a page you were not expecting is the right move.');
    };
    $('#fake-user').focus();
  }

  function reveal(page, email) {
    $('#overlay-root').innerHTML = '<div class="overlay" role="dialog" aria-modal="true" aria-label="You were phished">' +
      '<div class="reveal"><h2>Gotcha. This was a phishing simulation.</h2>' +
      '<p><strong>Nothing you typed was saved or sent anywhere.</strong> But on a real phishing page, your password would now belong to the attacker.</p>' +
      '<div class="example"><strong>The address bar said:</strong><br><code style="word-break:break-all">' + esc(page.url) + '</code><br>That is not ' + esc(page.brand) + '\'s real website.</div>' +
      '<strong>Clues you could have caught in the email:</strong><ul>' + email.cues.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
      '<div class="tips"><strong>If this happens for real</strong><ul><li>Change the password on the real site right away, plus anywhere you reused it.</li><li>Turn on multi-factor authentication.</li><li>Report the email to your IT team or with your email\'s "Report phishing" button.</li></ul></div>' +
      '<div class="row" style="margin-top:16px"><span class="spacer"></span><button class="btn" id="reveal-ok">Got it, back to the inbox</button></div></div></div>';
    $('#reveal-ok').onclick = function () { $('#overlay-root').innerHTML = ''; };
    $('#reveal-ok').focus();
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && $('#overlay-root').innerHTML) $('#overlay-root').innerHTML = '';
  });

  document.addEventListener('DOMContentLoaded', function () {
    $('#set').innerHTML = SIM.sets.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + ' (' + s.emails.length + ' emails)</option>'; }).join('');
    $('#set').onchange = function () { load($('#set').value); };
    $('#sim-restart').onclick = function () { load(set.id); };
    load(SIM.sets[0].id);
  });
})();
