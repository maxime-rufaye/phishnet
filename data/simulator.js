/*
 * Phish Net — phishing simulator email sets.
 *
 * Every sender, company and link here is fictional. Links are never real
 * links: they only carry a `data-href` that is shown on hover, and phishing
 * links open the built-in fake login page, which saves nothing.
 *
 * ADDING A SET (e.g. the two sets of six published examples from the report):
 * copy the "builtin" object below, give it a new id and name, and replace the
 * emails. Each email needs:
 *   id, fromName, fromAddr, subject, time, preview, body (HTML), phishing (true/false),
 *   cues (list of warning signs, or reasons it is real),
 *   phishScale: { cues: number of cues, premise: 'low' | 'medium' | 'high', difficulty: text }
 * In the body, a link is written as:
 *   <span class="fakelink" data-href="http://shown-on-hover.example" data-login="loginId">link text</span>
 * where data-login names an entry in `logins` (only for phishing links). Leave data-login off for real links.
 *
 * Phish Scale (Steves, Greene & Theofanos, 2020): count the cues, rate how well
 * the premise fits the reader, and read the difficulty from the paper's table.
 * The ratings below are my first pass; check them against the paper.
 */
window.PHISHNET_SIM = {
  logins: {
    northfield: { url: 'https://northfield-edu.support/owa/auth/logon.aspx', brand: 'Northfield University', color: '#7a1f2b', title: 'Sign in to your account', sub: 'Use your Northfield University email and password' },
    lumen: { url: 'https://lumenbank-secure.com/verify/cancel-transaction', brand: 'Lumen Bank', color: '#0f4c81', title: 'Online Banking Sign In', sub: 'Sign in to review this transaction' }
  },
  sets: [
    {
      id: 'builtin',
      name: 'Built-in practice set',
      emails: [
        {
          id: 'it-mailbox',
          fromName: 'Northfield University IT Service Desk',
          fromAddr: 'it-helpdesk@northfield-edu.support',
          subject: 'Action required: mailbox storage 98% full',
          time: '8:12 AM',
          preview: 'Your mailbox has exceeded its storage limit and will stop receiving messages...',
          body:
            '<p>Dear Student/Staff,</p>' +
            '<p>Your mailbox has exceeded the storage limit set by your administrator (98% of 50 GB). You will not be able to send or receive new messages until you re-validate your mailbox.</p>' +
            '<p>To avoid losing incoming mail, re-validate within <strong>24 hours</strong>:</p>' +
            '<p><span class="fakelink" data-href="https://northfield-edu.support/owa/auth/logon.aspx" data-login="northfield">https://mail.northfield.edu/revalidate</span></p>' +
            '<p>Failure to complete this will result in suspension of your email account.</p>' +
            '<p>Regards,<br>IT Service Desk<br>Northfield University</p>',
          phishing: true,
          cues: [
            'The sender domain is northfield-edu.support, not the university\'s real northfield.edu.',
            'The link text says mail.northfield.edu, but hovering shows it really goes to northfield-edu.support.',
            '"Dear Student/Staff" is a generic greeting.',
            'A 24-hour deadline and a threat to suspend your account.',
            'Asks you to sign in through an email link to fix a "storage" problem.'
          ],
          phishScale: { cues: 5, premise: 'high', difficulty: 'Very difficult (few cues, premise fits a student well)' }
        },
        {
          id: 'library',
          fromName: 'Northfield University Library',
          fromAddr: 'library-notices@northfield.edu',
          subject: 'Reminder: 1 item due in 3 days',
          time: '9:40 AM',
          preview: 'Hello Jordan, this is a courtesy reminder that the following item is due on...',
          body:
            '<p>Hello Jordan,</p>' +
            '<p>This is a courtesy reminder that the following item is due on <strong>Friday, December 11</strong>:</p>' +
            '<p style="padding-left:14px;border-left:3px solid #ccc">Computer Security: Principles and Practice<br>Barcode 39071004512887</p>' +
            '<p>You can renew it from your library account at <span class="fakelink" data-href="https://library.northfield.edu/account">library.northfield.edu/account</span> or at the circulation desk. No action is needed if you have already returned it.</p>' +
            '<p>Northfield University Library<br>(555) 010-4410</p>',
          phishing: false,
          cues: [
            'Sent from the university\'s real domain, northfield.edu.',
            'Uses your name and a specific book and barcode.',
            'The link goes where it says: library.northfield.edu.',
            'No threat or deadline pressure, and it offers an in-person option.',
            'Does not ask for a password or personal details.'
          ],
          phishScale: { cues: 0, premise: 'high', difficulty: 'Not phishing' }
        },
        {
          id: 'bank-fraud',
          fromName: 'Lumen Bank Fraud Prevention',
          fromAddr: 'alerts@lumenbank-secure.com',
          subject: 'Did you make this purchase? $849.99 at ELECTRO-MART ONLINE',
          time: '11:03 AM',
          preview: 'We noticed a purchase that does not match your usual activity...',
          body:
            '<p>Dear Customer,</p>' +
            '<p>We noticed a purchase on your debit card that does not match your usual activity:</p>' +
            '<p style="padding-left:14px;border-left:3px solid #ccc"><strong>$849.99</strong> · ELECTRO-MART ONLINE · Today 10:41 AM</p>' +
            '<p>If you did not make this purchase, cancel it now. Pending transactions are finalized after 2 hours.</p>' +
            '<p><span class="fake-btn" data-href="http://lumenbank-secure.com/verify/cancel-transaction" data-login="lumen">Cancel this transaction</span></p>' +
            '<p>If you made this purchase, you do not need to do anything.</p>' +
            '<p>Lumen Bank Fraud Prevention Team</p>',
          phishing: true,
          cues: [
            'The domain is lumenbank-secure.com. Extra words like "secure" added to a bank name are a common trick.',
            '"Dear Customer" instead of your name, and no last 4 digits of your card.',
            'A large purchase and a 2-hour deadline are designed to make you panic.',
            'The button leads to a sign-in page. A real fraud alert tells you to call the number on your card or open the app.'
          ],
          phishScale: { cues: 4, premise: 'medium', difficulty: 'Very difficult (few cues, plausible premise)' }
        },
        {
          id: 'parcel-real',
          fromName: 'SwiftParcel',
          fromAddr: 'tracking@swiftparcel.com',
          subject: 'Your order is out for delivery',
          time: '12:15 PM',
          preview: 'Tracking SP4821 7730 1290: Out for delivery, expected by 8 PM...',
          body:
            '<p>Hi Jordan,</p>' +
            '<p>Your package from <strong>Campus Bookstore</strong> is out for delivery today.</p>' +
            '<p style="padding-left:14px;border-left:3px solid #ccc">Tracking number: SP4821 7730 1290<br>Expected: today by 8:00 PM<br>Deliver to: Residence Hall mailroom</p>' +
            '<p>Track your package at <span class="fakelink" data-href="https://www.swiftparcel.com/track?n=SP482177301290">swiftparcel.com/track</span>.</p>' +
            '<p>You don\'t need to do anything. We\'ll leave the package in the mailroom.</p>' +
            '<p>SwiftParcel</p>',
          phishing: false,
          cues: [
            'From the carrier\'s own domain, swiftparcel.com.',
            'Names the store you ordered from and a full tracking number.',
            'No fee, no address update, no sign-in: it says you don\'t need to do anything.',
            'The link goes to the carrier\'s tracking page.'
          ],
          phishScale: { cues: 0, premise: 'high', difficulty: 'Not phishing' }
        },
        {
          id: 'bec-giftcards',
          fromName: 'Dr. Karen Holt',
          fromAddr: 'karen.holt.office@gmail.com',
          subject: 'Quick favor',
          time: '1:47 PM',
          preview: 'Are you available? I need you to handle something for me discreetly...',
          body:
            '<p>Hi,</p>' +
            '<p>Are you available? I\'m in a faculty meeting and can\'t take calls. I need you to handle something for me discreetly.</p>' +
            '<p>I want to surprise the department\'s student workers with gift cards before the break. Can you pick up 5 Apple gift cards ($100 each) today? Scratch the backs and email me photos of the codes. I\'ll reimburse you this week.</p>' +
            '<p>Please keep this between us for now, it\'s a surprise.</p>' +
            '<p>Dr. Karen Holt<br>Chair, Department of Computer Science<br><em>Sent from my iPhone</em></p>',
          phishing: true,
          cues: [
            'A department chair would write from a northfield.edu address, not a personal Gmail.',
            'Gift cards and "send me photos of the codes" are never a normal request.',
            'Asks for secrecy and says they cannot take calls, so you can\'t check.',
            'Urgent: "today".'
          ],
          phishScale: { cues: 4, premise: 'medium', difficulty: 'Very difficult (no link or attachment, uses a real name)' }
        },
        {
          id: 'cloudbox-share',
          fromName: 'Alex Rivera (via CloudBox)',
          fromAddr: 'no-reply@cloudbox.com',
          subject: 'Alex Rivera shared "CSIT 460 Group Project Notes" with you',
          time: '3:22 PM',
          preview: 'Alex Rivera (arivera@northfield.edu) invited you to edit a document...',
          body:
            '<p><strong>Alex Rivera</strong> (arivera@northfield.edu) shared a document with you.</p>' +
            '<p style="padding-left:14px;border-left:3px solid #ccc">📄 CSIT 460 Group Project Notes<br><em>"Here are the notes from Tuesday\'s meeting, add your part before Thursday."</em></p>' +
            '<p><span class="fakelink" data-href="https://www.cloudbox.com/d/8f3k2/csit-460-group-project-notes">Open in CloudBox</span></p>' +
            '<p class="small">You received this email because Alex Rivera shared a file with you. CloudBox, Inc.</p>',
          phishing: false,
          cues: [
            'From the service\'s real domain, cloudbox.com, and the link stays on cloudbox.com.',
            'Shows the real colleague\'s university address and a message that matches your actual project.',
            'You were expecting notes from your group, so the premise is genuine.',
            'Tip: if a share notice is unexpected, open the service yourself and look in "Shared with me" instead of clicking.'
          ],
          phishScale: { cues: 0, premise: 'high', difficulty: 'Not phishing' }
        }
      ]
    }
  ]
};
