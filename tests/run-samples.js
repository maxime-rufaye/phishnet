/*
 * Measure the checkers on saved sample sets (Section III-C of the report).
 *
 * Usage:
 *   node tests/run-samples.js links   samples/links.tsv
 *   node tests/run-samples.js texts   samples/SMSSpamCollection
 *   node tests/run-samples.js headers samples/headers/
 *
 * links / texts: one sample per line, "label<TAB>sample".
 *   Labels: phish | spam | bad  (should be flagged)   legit | ham | good  (should not be flagged)
 *   This matches the UCI SMS Spam Collection file format ("ham\t..." / "spam\t...").
 * headers: a folder of .txt files, each holding one email's headers.
 *   Name them phish-*.txt or legit-*.txt.
 *
 * "Flagged" means the verdict is Be careful or Likely phishing. Results are
 * printed and also written to <input>.results.csv so you can look at every
 * wrong answer and see which rule caused it.
 */
const fs = require('fs');
const path = require('path');
const C = require('../js/checkers.js');

const [kind, input] = process.argv.slice(2);
if (!kind || !input) {
  console.log('Usage: node tests/run-samples.js <links|texts|headers> <file-or-folder>');
  process.exit(1);
}
const fn = { links: C.checkLink, texts: C.checkText, headers: C.checkHeaders }[kind];
if (!fn) { console.log('Kind must be links, texts or headers'); process.exit(1); }

const BAD = ['phish', 'phishing', 'spam', 'bad', 'scam', '1'];
let samples = [];
if (kind === 'headers') {
  for (const f of fs.readdirSync(input).filter(n => n.endsWith('.txt'))) {
    samples.push({ bad: f.toLowerCase().startsWith('phish'), text: fs.readFileSync(path.join(input, f), 'utf8'), id: f });
  }
} else {
  for (const line of fs.readFileSync(input, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const i = line.indexOf('\t');
    if (i < 0) continue;
    const label = line.slice(0, i).trim().toLowerCase();
    samples.push({ bad: BAD.includes(label), text: line.slice(i + 1).trim(), id: line.slice(i + 1, i + 61) });
  }
}

let tp = 0, fn_ = 0, fp = 0, tn = 0, likely = 0, errors = 0;
const rows = [['label', 'verdict', 'score', 'correct', 'rules', 'sample']];
for (const s of samples) {
  const r = fn(s.text);
  if (r.error) { errors++; rows.push([s.bad ? 'phish' : 'legit', 'error', '', '', r.error, s.id]); continue; }
  const flagged = r.verdict.level !== 'low';
  if (s.bad && flagged) tp++;
  if (s.bad && !flagged) fn_++;
  if (!s.bad && flagged) fp++;
  if (!s.bad && !flagged) tn++;
  if (s.bad && r.verdict.level === 'high') likely++;
  rows.push([s.bad ? 'phish' : 'legit', r.verdict.label, r.score, s.bad === flagged ? 'yes' : 'no',
    r.findings.map(f => `+${f.points} ${f.title}`).join(' | '), s.id]);
}

const n = tp + fn_ + fp + tn;
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : 'n/a';
console.log(`Samples checked: ${n}${errors ? ` (${errors} could not be read)` : ''}`);
console.log(`Phishing caught (Be careful or Likely):  ${tp}/${tp + fn_}  ${pct(tp, tp + fn_)}`);
console.log(`Phishing rated "Likely phishing":         ${likely}/${tp + fn_}  ${pct(likely, tp + fn_)}`);
console.log(`Real samples wrongly flagged:             ${fp}/${fp + tn}  ${pct(fp, fp + tn)}`);
console.log(`Overall correct:                          ${tp + tn}/${n}  ${pct(tp + tn, n)}`);

const out = (kind === 'headers' ? input.replace(/\/$/, '') : input) + '.results.csv';
const esc = v => '"' + String(v).replace(/"/g, '""') + '"';
fs.writeFileSync(out, rows.map(r => r.map(esc).join(',')).join('\n'));
console.log(`Every answer written to ${out}`);
