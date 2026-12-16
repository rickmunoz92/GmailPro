# Chrome Web Store listing

## Name

Gmail Pro

## Short description

A cleaner Gmail with themes, Auto BCC, newest-first threads, label organization, message-only zoom, and keyboard shortcuts.

## Detailed description

A cleaner, better way to use Gmail.

Less clutter. More room to read. The latest reply right where you need it.

Gmail Pro turns your existing Gmail inbox into a clean, desktop-style workspace. A compact thread list sits beside a large reading pane, while search and message actions stay within reach. Collapse the header and side panels, choose your theme, and make the inbox feel like yours.

Preview the actual interface and explore the features:
https://gmail-pro.netlify.app/

A BETTER VIEW OF YOUR INBOX
Read sender and subject on separate lines, spot unread mail with clear dots, and keep the thread list beside your open message. New setups start with roughly 25% of the mail area for threads and 75% for reading. Drag Gmail’s divider to find your preferred balance; saved layout choices stay yours.

THE LATEST REPLY, FIRST
Open a thread and start with its newest message, without scrolling through the whole thread. Gmail Pro changes the presentation; Gmail keeps your original thread history.

ZOOM THE MESSAGE, KEEP YOUR WORKSPACE
Make an email easier to read with message-only zoom from 80% to 200%. Your toolbar and sidebar keep their size, and each new thread starts at 100%. Zoom shortcuts require macOS.

ORGANIZE GMAIL YOUR WAY
Reorder mailbox and top-level label shortcuts. Move sublabels to another parent or hide a sidebar branch in Gmail Pro. In Gmail Pro Mode, click an existing custom-label badge in Inbox to mark the thread read and archive it, keeping its labels. Gmail’s Archive Undo stays available.

COMING SOON: LABEL CLEANUP REMINDERS
Label cleanup reminders are disabled in this release. No Google connection controls or Gmail API checks for reminders are available. Other Gmail Pro features work without connecting Google.

KEEP REPLIES AND ACTIONS IN REACH
Open Reply, Reply All and Forward in Gmail’s floating composer. Keep supported message actions in the reading toolbar. Add individually configurable macOS shortcuts for common actions, and keep Gmail’s Undo Send notice visible with the header collapsed.

QUICK SETTINGS, GEMINI AND THREAD PDFS
In Gmail Pro Mode, Quick Settings and Ask Gemini sit beside the header arrow where Gmail provides them. Full Settings respects your collapsed header preference, and Gemini fits beside the reading pane with a dark theme. On macOS, press Command-Shift-P to save an open conversation as a PDF.

KEEP GOING THROUGH YOUR INBOX
With Gmail Pro Mode and the reading pane on the right, keep scrolling at the list edge to change Gmail pages automatically. See useful dates and times directly in the list, clearer To/CC/BCC lines, and click a sender or recipient name to copy an available email address.

MAKE IT FEEL LIKE YOURS
Follow your system appearance or choose Light or Dark, with eight accent colors. Most tools start enabled. You can change individual features, and existing saved preferences are preserved.

OPTIONAL AUTO BCC
Add your configured BCC addresses to new messages, replies, Reply All and forwards. Separate addresses with commas and no spaces. Auto BCC starts off with no saved addresses. The saved list can apply across Gmail accounts and synced browsers. Use only authorized addresses and review recipients before sending.

YOUR MAIL STAYS WITH GMAIL
Mail features run locally in your browser. They use Gmail page content, including sender and recipient addresses, to provide the tools you enable. Gmail message content, BCC preferences, label names and Gmail account addresses are not uploaded to our service. These local uses still count as data handling under Chrome Web Store rules.

Preferences can sync through Google Chrome Sync. The current free release makes no automatic subscription checks. Optional management of an earlier purchase contacts our service and Stripe. See the Privacy Policy for support, storage and earlier-purchase details.

FREE FOR NOW. EVERY FEATURE.
No payment details, subscription, license or trial countdown are required. Using Gmail Pro does not authorize a payment. Any future paid offer requires separately disclosed pricing and an affirmative purchase.

BEFORE YOU ENABLE GMAIL PRO
An adult must review the in-extension data disclosure, Terms and Privacy Policy, then choose Agree and enable Gmail Pro. Users must be at least 13. A parent or legal guardian must accept and authorize use for minors. Shortcuts can send, archive or delete mail. Gmail label and layout changes can persist after uninstalling. Pausing mail features does not cancel an earlier subscription. Purchase management remains available.
Terms: https://gmail-pro.netlify.app/terms
Privacy: https://gmail-pro.netlify.app/privacy

REQUIREMENTS
English desktop Gmail in Chrome 118 or newer, for personal and Google Workspace accounts. Keyboard shortcuts require macOS. Some features need Gmail Pro Mode or Gmail’s native right reading pane. Gmail updates can require compatibility fixes. Gmail keeps control of messages, drafts, delivery, native actions and Undo windows.

Gmail Pro is operated by Rick Munoz, Colorado, USA. It is independent of Google and Apple and is not affiliated with or endorsed by either. Gmail is a trademark of Google LLC.

## Feature screenshot carousel

Generate with `node scripts/build-store-slides.cjs`, then render the generated
HTML at exactly 1280×800 and save JPEGs in this order. Each slide reuses the
website's feature titles/icons and the actual extension screenshots containing
fictional mail. No personal inbox capture or generated marketing asset ships in
the extension ZIP.

1. **A cleaner way to use Gmail:** newest-first threads, message-only zoom,
   desktop layout, system/light/dark themes.
2. **Your inbox. Your organization:** custom label order, one-click filing,
   automatic page changes.
3. **Keep your momentum:** floating replies, macOS keyboard shortcuts, toolbar
   message actions, visible native Undo Send notice.
4. **See what matters. Skip the clutter:** two-line threads, readable search,
   dates and times.
5. **The details make the difference:** optional Auto BCC, clear recipients,
   click-to-copy addresses, immediate read state.

## Listing links and distribution

- Homepage: https://gmail-pro.netlify.app
- Support: https://gmail-pro.netlify.app/support
- Privacy: https://gmail-pro.netlify.app/privacy
- Terms: https://gmail-pro.netlify.app/terms
- Language: English
- Suggested category: Productivity (communication/email)
- Current offer: free, with no in-app purchases or subscription requirement.

## Permission explanations

- **storage:** Save user-selected features, appearance, BCC and label preferences
  with Chrome Sync. Store earlier-purchase records and accepted legal versions/time locally
  with trusted-context access only. Free access makes no subscription check.
- **scripting:** After consent, start the bundled Gmail Pro scripts and styles
  in already-open Gmail inboxes on installation or update. This avoids reloading
  a mailbox that may contain an unfinished draft.
- **mail.google.com content access:** Apply the requested Gmail interface and
  workflow features to the top-level Gmail page, using its native controls.
- **gmail-pro.netlify.app host access:** Manage an earlier purchase through Stripe
  customer-portal sessions in the extension's service worker. New Checkout is disabled. No email
  content or Gmail preference data is sent to this host.
- **Remote code:** None. All extension executable code is bundled.
- **Single purpose:** Enhance the Gmail web interface and email workflow with
  user-controlled presentation, compose, reading and organization features.

## Reviewer notes template — private review field only

No review license, payment details or subscription are needed for version 1.0.18.
Remove obsolete reviewer credentials from the private dashboard field.

1. Use English Gmail with a review-owned inbox containing fictional messages.
   Install the uploaded ZIP through the store review flow.
2. In the welcome tab, review the disclosure, Terms version 2026-12-08.1 and
   Privacy Policy version 2026-11-30.1. Choose Decline and stay paused to verify
   that mail features remain off. Choose Review agreement, then Agree and enable
   Gmail Pro to confirm eligibility and agreement in one action. The same tab
   opens Gmail. Existing inboxes can activate without reloading. Access settings
   later through Chrome’s Extensions menu → Gmail Pro.
3. Most features start enabled; appearance starts at System with Blue accents.
   Switch Dark/Light and observe the inbox. Auto BCC remains off.
4. On a fresh account, verify the native right reading pane starts at about 25/75 and both app rails are collapsed. Use the visible right-edge arrow to toggle the Workspace panel. Existing saved layout choices remain respected.
5. Open a multi-message thread and verify newest-first presentation and
   message-only zoom. These start enabled and can be disabled independently.
6. Auto BCC defaults off. Save `archive@example.com,crm@example.com` and confirm
   that both addresses appear as separate BCC recipients in an unsent test draft.
7. Inspect label organization and the native floating reply controls. Actions
   use Gmail's own draft and message behavior.
8. Choose Pause Gmail Pro and withdraw consent. Mail features stop; existing
   settings and billing management remain. Accept again to resume features.
9. Confirm the popup shows Free for now, with no purchase or license prompt.

Review every final privacy-practices checkbox against the live dashboard's
definitions, including locally processed data. The public privacy policy is
the source of truth; do not claim that the extension handles no user data.
