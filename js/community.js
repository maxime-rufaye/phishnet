/*
 * Phish Net — community page. Posts are saved in this browser (localStorage).
 * Everything users type is escaped with PN.esc before display, so a post
 * cannot inject HTML or scripts into the page.
 */
(function () {
  'use strict';
  var $ = PN.$, $all = PN.$all, esc = PN.esc;

  var SEED_REPORTS = [
    { id: 's1', type: 'Text message', claim: 'Toll agency', desc: 'Text said I owed $6.99 in unpaid tolls and had to pay today through a link ending in .top. I don\'t even have a toll account in that state.', name: 'Example post', date: '2026-11-20T15:00:00Z', helpful: 4 },
    { id: 's2', type: 'Email', claim: 'University IT desk', desc: 'Email said my mailbox was full and I had to re-validate within 24 hours. The link text said our real mail site but hovering showed a different domain.', name: 'Example post', date: '2026-11-28T18:30:00Z', helpful: 7 }
  ];
  var SEED_QUESTIONS = [
    { id: 'q1', text: 'If a site has the padlock icon, is it safe to log in?', name: 'Example post', date: '2026-11-25T12:00:00Z',
      answers: [{ text: 'No. The padlock (https) only means the connection is encrypted. Phishing sites use https too. Check the domain name instead.', name: 'Example post' }] }
  ];

  function reports() { return PN.store.get('reports', null) || SEED_REPORTS.slice(); }
  function questions() { return PN.store.get('questions', null) || SEED_QUESTIONS.slice(); }
  function voted() { return PN.store.get('helpfulVotes', {}); }

  function when(iso) { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }

  function withName(cb) { if (PN.userName()) cb(PN.userName()); else PN.askName(function (n) { cb(n || 'Anonymous'); }); }

  function renderReports() {
    var list = reports().slice(), v = voted();
    if ($('#r-sort').value === 'top') list.sort(function (a, b) { return b.helpful - a.helpful; });
    else list.sort(function (a, b) { return b.date.localeCompare(a.date); });
    $('#reports').innerHTML = list.map(function (r) {
      return '<div class="post"><div class="small muted">' + esc(r.type) + (r.claim ? ' · pretended to be ' + esc(r.claim) : '') + '</div>' +
        '<p style="margin:8px 0">' + esc(r.desc) + '</p>' +
        '<div class="row meta"><span>' + esc(r.name) + ' · ' + when(r.date) + '</span><span class="spacer"></span>' +
        '<button class="btn ghost sm" data-helpful="' + esc(r.id) + '"' + (v[r.id] ? ' disabled' : '') + '>Helpful · ' + r.helpful + '</button></div></div>';
    }).join('') || '<p class="muted">No reports yet.</p>';
    $all('[data-helpful]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-helpful'), all = reports(), vv = voted();
        all.forEach(function (r) { if (r.id === id) r.helpful++; });
        vv[id] = true; PN.store.set('helpfulVotes', vv); PN.store.set('reports', all);
        renderReports();
      };
    });
  }

  function renderQuestions() {
    $('#questions').innerHTML = questions().slice().reverse().map(function (q) {
      return '<div class="post"><strong>' + esc(q.text) + '</strong><div class="meta">' + esc(q.name) + ' · ' + when(q.date) + '</div>' +
        q.answers.map(function (a) { return '<div style="margin:8px 0 0 14px;padding-left:10px;border-left:3px solid var(--line)" class="small">' + esc(a.text) + ' <span class="muted">— ' + esc(a.name) + '</span></div>'; }).join('') +
        '<form class="row" data-answer="' + esc(q.id) + '" style="margin-top:8px"><input type="text" maxlength="500" placeholder="Write an answer" style="flex:1" required><button class="btn ghost sm" type="submit">Answer</button></form></div>';
    }).join('');
    $all('[data-answer]').forEach(function (f) {
      f.onsubmit = function (e) {
        e.preventDefault();
        var text = f.querySelector('input').value.trim();
        if (!text) return;
        withName(function (name) {
          var all = questions(), id = f.getAttribute('data-answer');
          all.forEach(function (q) { if (q.id === id) q.answers.push({ text: text, name: name }); });
          PN.store.set('questions', all);
          PN.award('helper');
          renderQuestions();
        });
      };
    });
  }

  function renderStars() {
    var r = PN.store.get('rating', 0);
    $('#stars').innerHTML = [1, 2, 3, 4, 5].map(function (n) {
      return '<button role="radio" aria-checked="' + (n === r) + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '" data-n="' + n + '">' + (n <= r ? '★' : '☆') + '</button>';
    }).join('');
    $('#rating-text').textContent = r ? 'You rated Phish Net ' + r + ' out of 5. Thanks!' : 'How useful was Phish Net for you?';
    $all('#stars button').forEach(function (b) { b.onclick = function () { PN.store.set('rating', +b.getAttribute('data-n')); renderStars(); }; });
  }

  document.addEventListener('DOMContentLoaded', function () {
    $('#report-form').onsubmit = function (e) {
      e.preventDefault();
      var desc = $('#r-desc').value.trim();
      if (!desc) return;
      withName(function (name) {
        var all = reports();
        all.push({ id: 'r' + Date.now(), type: $('#r-type').value, claim: $('#r-claim').value.trim(), desc: desc, name: name, date: new Date().toISOString(), helpful: 0 });
        PN.store.set('reports', all);
        $('#report-form').reset();
        PN.award('helper');
        renderReports();
      });
    };
    $('#q-form').onsubmit = function (e) {
      e.preventDefault();
      var text = $('#q-text').value.trim();
      if (!text) return;
      withName(function (name) {
        var all = questions();
        all.push({ id: 'q' + Date.now(), text: text, name: name, date: new Date().toISOString(), answers: [] });
        PN.store.set('questions', all);
        $('#q-text').value = '';
        renderQuestions();
      });
    };
    $('#r-sort').onchange = renderReports;
    $('#feedback').value = PN.store.get('feedback', '');
    $('#send-feedback').onclick = function () { PN.store.set('feedback', $('#feedback').value.trim()); PN.toast('Feedback saved. Thank you!'); };
    renderReports(); renderQuestions(); renderStars();
  });
})();
