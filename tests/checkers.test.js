/*
 * Checker tests. Run with:  node tests/checkers.test.js
 *
 * Each case lists the verdict level we expect: 'low' (No obvious warning signs),
 * 'medium' (Be careful) or 'high' (Likely phishing). Many of these come straight
 * from the problems listed in the progress report.
 *
 * To measure the checkers on your own saved sample sets (PhishTank, OpenPhish,
 * top sites, the SMS spam collection, your own headers), see tests/run-samples.js.
 */
const C = require('../js/checkers.js');

const linkCases = [
  // Real sites that the old rules flagged or might flag
  ['https://groups.google.com/g/some-group', 'low', '"ups" inside "groups" is not UPS'],
  ['https://www.startups.com', 'low', '"ups" inside "startups"'],
  ['https://www.firstbank.com', 'low', '"irs" inside "firstbank"'],
  ['https://login.microsoftonline.com/common/oauth2/authorize', 'low', 'real Microsoft login domain'],
  ['http://www.wikipedia.org', 'low', 'http alone must not warn'],
  ['https://www.paypal.com/signin', 'low', 'real PayPal'],
  ['https://www.amazon.co.uk/gp/your-account', 'low', 'real Amazon UK'],
  ['https://www.linkedin.com/in/someone', 'low', 'real LinkedIn'],
  ['https://www.dropbox.com/s/abc123/file.pdf', 'low', 'real Dropbox'],
  ['https://account.docusign.com', 'low', 'real DocuSign'],
  ['https://www.ups.com/track?tracknum=1Z999', 'low', 'real UPS'],
  ['https://www.irs.gov/refunds', 'low', 'real IRS'],
  ['https://accounts.google.com/signin', 'low', 'real Google sign-in'],
  ['https://www.chase.com', 'low', 'real Chase'],
  ['https://www.purchase.edu', 'low', '"chase" inside "purchase"'],
  ['https://www.pineapple.com', 'low', '"apple" inside "pineapple"'],
  ['https://github.com/login', 'low', 'normal site'],
  ['https://cloud.example.com', 'low', '"cloud" is not iCloud'],
  ['montclair.edu', 'low', 'no scheme given'],

  // Phishing-style links
  ['https://docusign-mail.review', 'high', 'from the report: https must not make it safe'],
  ['http://docusign-mail.review', 'high', 'same link without https'],
  ['https://goggle.com', 'high', 'from the report: one-letter misspelling'],
  ['http://paypal.com.secure-login.info/webscr', 'high', 'brand in subdomain'],
  ['https://www.paypa1.com/login', 'high', 'digit for letter'],
  ['http://192.168.4.20/login', 'medium', 'raw IP'],
  ['https://www.paypal.com@198.51.100.7/', 'high', '@ trick plus IP'],
  ['https://micros0ft-support.top', 'high', 'lookalike + risky ending'],
  ['https://bit.ly/3xYzAbc', 'medium', 'shortener'],
  ['https://secure-dropbox-files.web.app', 'high', 'brand on free hosting'],
  ['https://www.linkedln.com', 'high', 'l instead of i'],
  ['https://xn--pypal-4ve.com', 'high', 'punycode lookalike of paypal'],
  ['https://xn--80ak6aa92e.com', 'medium', 'punycode lookalike (Cyrillic letters)'],
  ['https://amazon.account-verify.xyz', 'high', 'brand subdomain + risky ending'],
  ['https://example.com/paypal/login', 'medium', 'brand only in path'],
  ['https://netflix-billing-update.com', 'high', 'brand + login words + hyphens'],
  ['https://pay-pal.com', 'high', 'hyphen split brand'],
];

const textCases = [
  ["Your Chase verification code is 482913. Don't share it with anyone. Chase will never call you for this code.", 'low', 'normal one-time code'],
  ['UPS: Your package 1Z999AA10123456784 is out for delivery today. Track at https://www.ups.com/track?tracknum=1Z999AA10123456784', 'low', 'normal UPS delivery'],
  ['Hey, are we still on for dinner at 7?', 'low', 'normal chat'],
  ['Wells Fargo: A purchase of $52.10 was made on your card ending 1234. If this was not you, call the number on the back of your card.', 'low', 'normal bank alert'],
  ['Your Amazon order has shipped and should arrive Thursday.', 'low', 'normal shipping update'],
  ["Hi Mum, this is my new number, I dropped my phone in the toilet. Can you send me £200 for a bill? I'll pay you back tomorrow", 'high', 'new number family scam'],
  ['Hi dad its me, new number. text me back on here when you get this', 'medium', 'new number, no money yet'],
  ['NJ E-ZPass: You have an unpaid toll balance of $4.35. Pay within 24 hours to avoid a late fee: https://ezpass-nj-toll.top/pay', 'high', 'toll scam'],
  ['This is Google support. We sent you a code, please reply with the 6-digit code to verify your account.', 'high', 'code request'],
  ["Hey it's your boss, I need you to buy 5 Apple gift cards for a client asap, send me the codes", 'high', 'gift card scam'],
  ['USPS: Your parcel could not be delivered due to an incomplete address. Update your address here: https://usps-redelivery.info/track', 'high', 'fake USPS'],
  ['Congratulations! You have won a $1000 Walmart gift card. Claim your prize: bit.ly/3abcde', 'high', 'prize scam'],
  ['Netflix: your account has been suspended. Update your payment details at netflix-billing.com', 'high', 'fake Netflix'],
];

const legitHeaders = `Return-Path: <bounce@mail.examplebank.com>
Received: from mail.examplebank.com (mail.examplebank.com [203.0.113.5])
Authentication-Results: mx.google.com;
       dkim=pass header.i=@examplebank.com;
       spf=pass smtp.mailfrom=mail.examplebank.com;
       dmarc=pass (p=REJECT) header.from=examplebank.com
DKIM-Signature: v=1; a=rsa-sha256; d=examplebank.com; s=s1;
From: Example Bank <alerts@examplebank.com>
Reply-To: Example Bank <alerts@examplebank.com>
To: you@example.org
Subject: Your monthly statement is ready`;

const phishHeaders = `Return-Path: <x9a2@bulk-sender.xyz>
Received: from unknown (HELO bulk-sender.xyz) (198.51.100.23)
Authentication-Results: mx.google.com;
       spf=fail smtp.mailfrom=bulk-sender.xyz;
       dkim=none;
       dmarc=fail (p=NONE) header.from=paypal.com
From: "PayPal Service" <service@paypal.com>
Reply-To: paypal.resolution.center@gmail.com
To: you@example.org
Subject: URGENT: Your account has been limited`;

const lookalikeHeaders = `Return-Path: <info@micros0ft-security.com>
Authentication-Results: mx.example.net;
       spf=pass smtp.mailfrom=micros0ft-security.com;
       dkim=pass header.d=micros0ft-security.com;
       dmarc=pass header.from=micros0ft-security.com
DKIM-Signature: v=1; d=micros0ft-security.com; s=k1;
From: Microsoft Account Team <info@micros0ft-security.com>
Subject: Unusual sign-in activity`;

const newsletterHeaders = `Return-Path: <bounces+123@sendgrid.net>
Authentication-Results: mx.google.com;
       dkim=pass header.i=@shop.example.com;
       spf=pass smtp.mailfrom=sendgrid.net;
       dmarc=pass header.from=shop.example.com
DKIM-Signature: v=1; d=shop.example.com; s=s1;
From: Example Shop <news@shop.example.com>
Subject: This week's deals`;

const headerCases = [
  [legitHeaders, 'low', 'all checks pass'],
  [phishHeaders, 'high', 'forged PayPal'],
  [lookalikeHeaders, 'high', 'passes SPF/DKIM/DMARC for a lookalike domain'],
  [newsletterHeaders, 'low', 'mailing service bounce address with DMARC pass'],
];

let pass = 0, fail = 0;
function run(name, fn, cases) {
  console.log('\n== ' + name + ' ==');
  for (const [input, expected, why] of cases) {
    const r = fn(input);
    const got = r.error ? 'error' : r.verdict.level;
    const ok = got === expected;
    ok ? pass++ : fail++;
    const label = String(input).split('\n').find(l => /^From:/.test(l)) || String(input);
    console.log(`${ok ? 'PASS' : 'FAIL'}  [${expected} -> ${got}, ${r.score ?? '-'} pts]  ${label.slice(0, 70)}  (${why})`);
    if (!ok) for (const f of r.findings || []) console.log(`        +${f.points} ${f.title}`);
  }
}

run('Link checker', C.checkLink, linkCases);
run('Text message checker', C.checkText, textCases);
run('Email header checker', C.checkHeaders, headerCases);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
