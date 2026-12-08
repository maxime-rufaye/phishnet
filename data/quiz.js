/* Phish Net — the 10 quiz questions. `answer` is the index of the correct choice. */
window.PHISHNET_QUIZ = [
  {
    q: 'An email says it is from "PayPal Support" and the address is service@paypa1-help.com. What is the best sign it is fake?',
    choices: ['It uses the PayPal logo', 'The domain is paypa1-help.com, not paypal.com', 'It was sent on a weekend', 'It has a subject line'],
    answer: 1,
    why: 'Display names and logos are easy to copy. The domain after the @ is what counts, and paypa1-help.com uses a number 1 and is not PayPal\'s.'
  },
  {
    q: 'Which website are you really on? https://login.microsoft.com.account-check.info/verify',
    choices: ['microsoft.com', 'login.microsoft.com', 'account-check.info', 'verify'],
    answer: 2,
    why: 'Read the part just before the first single slash. The last two pieces, account-check.info, are the real site. Everything to the left is made up.'
  },
  {
    q: 'A page shows a padlock and its address starts with https. What does that tell you?',
    choices: ['The site is run by a real company', 'The site is safe to enter a password', 'The connection is encrypted, nothing more', 'The site has been checked by your browser for phishing'],
    answer: 2,
    why: 'https only means the connection is encrypted. Certificates are free, and most phishing sites use https.'
  },
  {
    q: 'You get a text: "Your bank verification code is 552019. Do not share it." You did just try to log in. What should you do?',
    choices: ['Use the code to finish logging in', 'Report it as a scam', 'Reply with the code to confirm', 'Call the number that sent it'],
    answer: 0,
    why: 'A code you asked for that tells you not to share it is normal. It becomes a scam when someone asks you to send or read the code to them.'
  },
  {
    q: 'A text says: "Hi Mom, I dropped my phone, this is my new number. Can you send $300 for a bill today?" What is the safest move?',
    choices: ['Send the money; it is family', 'Reply asking which bill', 'Call your child on their old number or ask a question only they know', 'Send half the money first'],
    answer: 2,
    why: 'This is the "new number" family scam. Confirm through a number you already have before sending anything.'
  },
  {
    q: 'Your "manager" emails from a personal Gmail asking you to quickly buy gift cards for a client and send the codes. This is most likely:',
    choices: ['A normal business request', 'Business email compromise (BEC)', 'A spam newsletter', 'A software update'],
    answer: 1,
    why: 'Urgency, secrecy, a personal address and gift cards are the classic signs of business email compromise. Verify by phone.'
  },
  {
    q: 'In an email\'s full headers you see "dmarc=fail" for the From domain. What does that suggest?',
    choices: ['The email is encrypted', 'The From address was probably forged', 'The attachment is safe', 'The email is from a mailing list, which is fine'],
    answer: 1,
    why: 'DMARC checks that the visible From address is backed by SPF or DKIM. A failure is a strong sign the sender was spoofed.'
  },
  {
    q: 'Which of these links is most likely a lookalike of Google?',
    choices: ['accounts.google.com', 'goggle.com', 'google.co.uk', 'mail.google.com'],
    answer: 1,
    why: 'goggle.com is one letter off from google.com. The other three are real Google domains.'
  },
  {
    q: 'A QR code sticker on a parking meter takes you to a payment page. What is the safest choice?',
    choices: ['Pay; the QR code is on the official meter', 'Check whether the sticker covers another code and pay through the official app or site', 'Scan it twice to make sure', 'Enter your card only if the page has a padlock'],
    answer: 1,
    why: 'Criminals stick their own QR codes over real ones. Use the city\'s official app or website when you can.'
  },
  {
    q: 'You typed your password into a fake login page. What should you do first?',
    choices: ['Wait to see if anything happens', 'Delete the email', 'Change that password on the real site (and anywhere you reused it) and turn on MFA', 'Reply to the sender asking them to delete it'],
    answer: 2,
    why: 'Change the password right away from the real site, turn on multi-factor authentication, and report the phishing.'
  }
];
