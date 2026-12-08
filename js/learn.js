/* Phish Net — lessons page and the FBI complaints chart. */
(function () {
  'use strict';
  var $ = PN.$, esc = PN.esc;
  var LESSONS = window.PHISHNET_LESSONS;

  function done() { return PN.store.get('lessons', {}); }

  function current() {
    var id = location.hash.replace('#', '');
    var i = LESSONS.findIndex(function (l) { return l.id === id; });
    return i === -1 ? 0 : i;
  }

  function renderNav() {
    var d = done(), cur = current();
    $('#lesson-nav').innerHTML = LESSONS.map(function (l, i) {
      return '<button data-i="' + i + '"' + (i === cur ? ' class="active" aria-current="true"' : '') + '>' +
        '<span>' + esc(l.title) + '</span>' +
        (d[l.id] ? '<span class="tick" aria-label="finished">✓</span>' : '') + '</button>';
    }).join('');
    $('#lesson-count').textContent = Object.keys(d).length + ' / ' + LESSONS.length;
    PN.$all('#lesson-nav button').forEach(function (b) {
      b.onclick = function () { location.hash = LESSONS[+b.getAttribute('data-i')].id; };
    });
  }

  function renderLesson() {
    var i = current(), l = LESSONS[i], d = done();
    var html = '<div class="small muted">Lesson ' + (i + 1) + ' of ' + LESSONS.length + ' · ' + l.minutes + ' min</div>' +
      '<h1 style="margin:6px 0 20px">' + esc(l.title) + '</h1>' +
      (l.video ? '<div class="video"><iframe src="' + esc(l.video) + '" title="' + esc(l.title) + ' video" allowfullscreen loading="lazy"></iframe></div>' : '') +
      '<div>' + l.body + '</div>' +
      '<div class="tips" style="margin-top:28px"><strong>Remember</strong><ul>' + l.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      (l.sources && l.sources.length ? '<p class="small muted" style="margin-top:14px">Learn more: ' + l.sources.map(function (s) {
        return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + '</a>';
      }).join(' · ') + '</p>' : '') +
      '<div class="row" style="margin-top:32px;padding-top:20px;border-top:1px solid var(--line)">' +
      (i > 0 ? '<button class="btn ghost" id="prev">← Previous</button>' : '') +
      '<span class="spacer"></span>' +
      (d[l.id] ? '<span class="small muted">Finished ✓</span>' : '<button class="btn" id="finish">Mark as finished</button>') +
      (i < LESSONS.length - 1 ? '<button class="btn ghost" id="next">Next →</button>' : '<a class="btn ghost" href="quiz.html">Take the quiz →</a>') +
      '</div>';
    $('#lesson').innerHTML = html;
    if ($('#prev')) $('#prev').onclick = function () { location.hash = LESSONS[i - 1].id; };
    if ($('#next')) $('#next').onclick = function () { location.hash = LESSONS[i + 1].id; };
    if ($('#finish')) $('#finish').onclick = function () {
      var dd = done(); dd[l.id] = new Date().toISOString(); PN.store.set('lessons', dd);
      PN.award('first-lesson');
      if (Object.keys(dd).length === LESSONS.length) PN.award('scholar');
      renderNav(); renderLesson();
    };
    var chartSlot = $('#lesson [data-chart="ic3"]');
    if (chartSlot) renderChart(chartSlot, window.PHISHNET_IC3);
    window.scrollTo({ top: 0 });
  }

  // Bar chart of phishing complaints per year (single series: no legend; hover tooltip; table view).
  function renderChart(el, data) {
    var W = 640, H = 260, m = { t: 16, r: 10, b: 30, l: 56 };
    var max = 350000, ticks = [0, 100000, 200000, 300000];
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var bw = iw / data.length;
    var y = function (v) { return m.t + ih - (v / max) * ih; };
    var fmt = function (n) { return n.toLocaleString('en-US'); };
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Bar chart of phishing complaints to the FBI by year">';
    ticks.forEach(function (t) {
      svg += '<line class="gridline" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>' +
        '<text x="' + (m.l - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + (t / 1000) + 'k</text>';
    });
    data.forEach(function (d, i) {
      var x = m.l + i * bw + bw * 0.2, w = bw * 0.6, top = y(d.complaints), h = m.t + ih - top;
      // Bar with rounded top only, anchored on the baseline.
      var r = 4;
      svg += '<path class="bar-mark" data-i="' + i + '" d="M' + x + ',' + (m.t + ih) + 'V' + (top + r) + 'Q' + x + ',' + top + ' ' + (x + r) + ',' + top +
        'H' + (x + w - r) + 'Q' + (x + w) + ',' + top + ' ' + (x + w) + ',' + (top + r) + 'V' + (m.t + ih) + 'Z"/>' +
        '<rect data-i="' + i + '" x="' + (m.l + i * bw) + '" y="' + m.t + '" width="' + bw + '" height="' + ih + '" fill="transparent"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (H - 10) + '" text-anchor="middle">' + d.year + '</text>';
    });
    var last = data[data.length - 1];
    svg += '</svg>';
    el.innerHTML = '<div class="chart" style="margin:28px 0">' +
      '<h3>Phishing complaints reported to the FBI each year</h3>' +
      '<p class="small muted">Complaints in the phishing category of the FBI Internet Crime Complaint Center annual reports. In ' + last.year + ', ' + fmt(last.complaints) + ' phishing complaints made it the most reported type of internet crime.</p>' +
      '<div class="chart-wrap">' + svg + '<div class="chart-tip hidden"></div></div>' +
      '<details><summary class="small">Show as a table</summary><table class="data"><thead><tr><th>Year</th><th class="num">Complaints</th></tr></thead><tbody>' +
      data.map(function (d) { return '<tr><td>' + d.year + '</td><td class="num">' + fmt(d.complaints) + '</td></tr>'; }).join('') +
      '</tbody></table></details>' +
      '<p class="small muted" style="margin:8px 0 0">Source: FBI IC3 Internet Crime Reports, ' + data[0].year + '–' + last.year + '.</p></div>';
    var wrap = el.querySelector('.chart-wrap'), tip = el.querySelector('.chart-tip'), svgEl = el.querySelector('svg');
    PN.$all('rect[data-i]', svgEl).forEach(function (rect) {
      rect.addEventListener('mousemove', function () {
        var i = +rect.getAttribute('data-i'), d = data[i];
        PN.$all('.bar-mark', svgEl).forEach(function (b) { b.classList.toggle('hot', +b.getAttribute('data-i') === i); });
        var scale = svgEl.getBoundingClientRect().width / W;
        tip.innerHTML = '<strong>' + d.year + '</strong>: ' + fmt(d.complaints) + ' complaints';
        tip.style.left = ((m.l + (i + 0.5) * bw) * scale) + 'px';
        tip.style.top = (y(d.complaints) * scale) + 'px';
        tip.classList.remove('hidden');
      });
      rect.addEventListener('mouseleave', function () {
        tip.classList.add('hidden');
        PN.$all('.bar-mark', svgEl).forEach(function (b) { b.classList.remove('hot'); });
      });
    });
  }

  window.addEventListener('hashchange', function () { renderNav(); renderLesson(); });
  document.addEventListener('DOMContentLoaded', function () { renderNav(); renderLesson(); });
})();
