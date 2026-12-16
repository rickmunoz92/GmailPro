# Reading pane and persistent native actions — 0.9.0

## Floating Reply all recipient moves — December 16, 2026

Chrome tests reproduced extra work on focus changes and clicks when an
expanded message lacked recipient details. A temporary recipient chip attached
directly to the page also triggered conversation discovery. Auto BCC had already
finished in the primary case. Turning it off did not eliminate the refreshes.
The reported six-second delay has not been reproduced in live Gmail.

### Regression checks

Run `python3 scripts/serve-tests.py` and open the following local fixtures.

- `/tests/readingPane.html` checks for zero toolbar measurements and heading
  visibility checks during recipient changes with resolved, blocked, interrupted
  and exhausted Details lookups. Closing a draft, leaving an inline form or
  receiving fresh native details must still allow the header to update.
- `/tests/autoBcc.html` checks exact To, Cc and Bcc membership, including a
  temporary gap between removal and insertion, cancellation, moving the saved
  Bcc address and a pending native confirmation.
- `/tests/reverseThreads.html` checks that a detached recipient list does not
  wake conversation subscribers and that a simultaneous pane replacement does.
  `/tests/floatingCompose.html` covers the native Reply all handoff.

### Synthetic timing comparison

An isolated Chrome 159 run compared commit `098b8d4`, the fix and an
extension-free control. The test loaded the manifest scripts and styles with
synthetic settings, repeated the reading-pane fixture to 100 messages, left
one Details lookup blocked by a floating draft and used one Auto BCC address.
After one warm-up, seven pointer drags alternated between an autocomplete
selection and an existing To recipient. The adapter faded the source, mounted
a temporary chip under the page body and removed and inserted the recipient in
separate tasks. No Gmail account or network access was involved.

| Measurement | Before | After | Extension off |
| --- | ---: | ---: | ---: |
| Median pointer release to Cc insertion | 49.0 ms | 16.3 ms | 15.8 ms |
| Median release to second animation frame after insertion | 81.2 ms | 48.6 ms | 47.9 ms |
| Median main-thread task time across a drag | 108.5 ms | 32.0 ms | 18.8 ms |
| Toolbar measurements across seven drags | 28 | 0 | 0 |

The frame measurement approximates a rendering opportunity. The fixture
controls the drop timing, so these numbers quantify extension overhead and
cannot establish real Gmail latency. Keep regression assertions on work counts
and recipient correctness to avoid machine-dependent timing failures.

## Recipient grouping recovery — November 10, 2026

The formatter now requires the same complete recipient reconciliation before
both rendering fields and declaring a native Details probe successful. Empty
or partial tables remain pending. Probes run serially, allow one retry after
250 ms, and have a one-second deadline per attempt. Completion and timeout
release the next expanded header. Navigation, message identity changes, mode
cleanup and user takeover prevent stale gestures; focus and scoped popup
observation wake safely deferred work without observing message/editor content.

Verified headers render at most one To, CC and BCC label, with all recipients
for that field on the same wrapping row. Unresolved native summaries stay intact
but hidden, replaced by “Loading recipients…” during resolution and a “View
recipient details” button afterward. The button delegates to that message's
native Details control. Missing controls show “Recipient details unavailable.”
Mode OFF removes status UI/visibility markers and restores original markup.

The focused fixtures cover repeated BCC fragments, delayed/partial tables,
ignored gestures, retry limits, multiple expanded headers, blocked focus/popup
recovery, user ownership, navigation/OFF cancellation, body/editor lookalikes,
idle header stability and native contact/markup restoration.

Validation: `node scripts/validate.cjs` passed **47/47** plus manifest/resource,
syntax and permission checks; the Chrome reading-pane fixture passed **57/57**;
header/reading-pane integration passed **6/6**. Narrow-pane resolved rows in dark
mode and the unavailable Details prompt in light mode were visually inspected.
The final diff passed `git diff --check`. Chrome's browser security policy blocked
the `chrome://extensions/` page, so reloading the unpacked extension and verifying
this implementation in the live mailbox remain pending. No commit or push occurred.

## Startup recovery after reload — November 9, 2026

Live reload exposed an absent early initialization phase: the idle Auto BCC
script threw while reading `app.settings.defaults`, followed by a missing
`GmailPro.startAutoBcc` function. The idle manifest entry now includes the same
ordered local JS/CSS prerequisites as early startup. Existing module guards
retain one owner when both phases run; consent initialization now has the same
guard. The cause of the missing early injection in Chrome was not established.

The real manifest lists are checked for alignment. Repository validation passed
**47/47**, including idle-only startup, early-plus-idle replay, preserved saved
preferences, agreement gating, no writes and cleanup. Consent checks passed
**4/4**. The existing recipient/read-status fixture results below still apply;
their production logic was unchanged by this startup follow-up.
Chrome's full-script startup fixture passed **3/3**, executing the actual
manifest JS/CSS registrations with real feature controllers and synthetic
storage. It covers missing early startup, replay without duplicate ownership,
agreement gating and subscription cleanup. After the user reloaded the corrected
manifest and refreshed Gmail, the live mode marker was still absent. The ordinary
extension popup then confirmed that the current Terms/Privacy agreement was not
accepted, intentionally pausing every feature. The user reviewed and enabled it,
then confirmed Gmail Pro was restored and CC displayed correctly. The inactive
service-worker badge alone was not evidence of a worker failure.

## Correct To/CC membership — November 9, 2026

Gmail's condensed header combines To and CC contacts under one `to` fragment;
the previous formatter incorrectly labeled that whole list `To:`. The controller
now reads the same message's native Details table and groups existing contact
nodes into To, CC and BCC rows in native field order. It primes the lazy Details
table once with a native open/close gesture and restores focus. Deferred popups
have a bounded cleanup window; user input takes ownership immediately.

Only complete, unique address membership is accepted. Unknown/truncated or
ambiguous summaries retain their contacts with a `To/CC:` label. Quoted message
HTML cannot provide field membership. Original contact nodes, handlers, wrappers
and header markup restore when the mode is disabled. Message IDs bind retained
table ownership; no recipient data is logged, persisted or sent elsewhere.

Validation: `node scripts/validate.cjs` passed all 44 settings/lifecycle checks
and manifest/resource/syntax/permission validation. The Chrome reading-pane
fixture passed **47/47**, including merged headers, native field order, BCC,
deferred Details, comments, restoration and invalid/incomplete membership.
Live Gmail's Details table confirmed the reported To/CC assignments before the
fix. After reloading and reviewing/enabling the current agreement, the user
confirmed the corrected CC line in live Gmail. Browser policy blocked direct
extension-management actions, so the user performed the reloads and acceptance.

## Recipient rows and email copying — November 4, 2026

- To, CC and BCC use consecutive lines, omitting absent fields. Long lists wrap
  within the header; Gmail's Details control stays available. Only direct native
  label text changes, and disabling Gmail Pro Mode restores original markup.
- Sender and recipient names with valid native email metadata copy the exact
  address on click, Enter or Space. Copy feedback reports success or failure;
  body/compose lookalikes and names without addresses remain native. Addresses
  are neither logged nor persisted, and no extension permission was added.
- Validation: repository checks 43/43; reading pane 41/41; Gmail Pro Mode appearance
  78/78; automatic read 70/70; header/reading-pane integration 5/5. Total 237.
  Coverage includes all four recipient combinations in light/dark themes,
  narrow wrapping, restoration, replacement/metadata changes, rejected writes,
  held/modified keys, and stale feedback after disabling the mode.
- Real Chrome preview: clicking a synthetic recipient and pasting into a local
  verification field produced the exact `to+tag@example.test` address. The
  three-line synthetic layout was visually inspected.
- Live Gmail header structure was inspected before implementation. Activating
  the updated extension and checking the live mailbox remain pending: the
  browser tool blocks Chrome's extension-management page. Reload Gmail Pro in
  Chrome, then refresh Gmail to load the changed content script and stylesheet.

Baseline: `bc6aaa9` on `codex/apple-mail-mode`, clean in both local repositories.
Implementation: `feat: refine reading pane and add persistent message actions`.

## Scope and architecture

- CSS compacts Gmail-owned subject/header/avatar wrappers, removes the reading
  Gemini summary and suggested-reply toolbar, and widens the document region.
  It preserves sender/recipient/time/Details/security/attachment controls.
- Native body HTML is neither copied nor modified. The .ii wrapper gets padding
  and horizontal scrolling; arbitrary body typography/colors are untouched.
  Simple messages retain the established readable canvas; no forced darkening.
- The toolbar contains presentation buttons delegating to fresh native controls,
  rather than moved controls or new compose/send logic. Native footer semantics
  are preserved even after newest-first visual ordering and older-message expansion.
- More is the stable insertion anchor. In the inspected Gmail toolbar, this is
  after the Labels/Phish Alert group. No third-party generated class is used.
- Only a fully recognized, visible, fitting replacement enables footer hiding.
  New/unknown native controls, missing toolbar/anchor, and ambiguity fail open to
  native footer presentation. OFF removes injected UI and restores all markers.
- Conversation discovery is shared with reverseThreads; its identity listener
  still works unchanged for Message-only Zoom. The new observer is confined to
  chrome/ancestor nodes and the primary toolbar, not body/editor subtrees.
- No message text, subject, address, signature, attachment or authentication data
  is logged or persisted. No networking or telemetry is added.

## Automated coverage

- Node manifest/security/syntax/settings/lifecycle checks: 21/21.
- New browser suite: 27/27. Covers OFF restoration; hook present/absent; four
  native actions; unavailable Reply All/reaction; disabled actions; native target
  replacement before observer delivery; SPA/main/toolbar rebuilds; empty reading
  pane; unknown controls; newest-first/collapse; warnings/details/attachments;
  authored HTML/table/image/signature/quote preservation; white/dark newsletter
  content; actual message zoom; theme/accent changes; Shift-pop-out delegation;
  native synthetic Reply/Reply All/Forward draft creation with Auto BCC; narrow
  toolbar/resize fallback; body-mutation isolation; route replacement/Back/Forward
  notifications; and missing/restored More anchor.
- Existing browser suites and Gmail Pro Mode appearance integrations are also run.
  Final completed results and live validation are recorded below.

Synthetic tests establish extension behavior, not Gmail's undocumented internals.
The new route test uses synthetic view replacement plus popstate notifications;
it is not a claim that every live Gmail route was exercised.

## Native Gmail assumptions and manual checks

The bridge requires an unambiguous visible validated thread, `.iY` shell, primary
`[gh="tm"] [gh="mtb"]` toolbar, accessible English More control, and native
`.ams.bkI/.bkH/.bkG` footer controls. Supported reactions expose “Add reaction.”
The preferred footer is `.btDi4d .amn`; one unambiguous `.gA .amn` is the fallback.
Action correctness follows that native footer, not screen position or guessed
recipient count. To explicitly reply to an older message, use its original
message header/menu unless Gmail has itself retargeted the thread footer.

Manually verify after refreshing Gmail:

1. Compare the supplied email in dark/light themes; check its signature, white
   body, timestamp, recipient Details, and external warning.
2. Open Reply, Reply All and Forward; inspect recipients and Auto BCC before any
   real send. Check Shift-pop-out and discard only the newly created test drafts.
3. Open and dismiss the emoji picker without choosing a reaction; check a message
   whose reactions are disabled and a single-recipient thread without Reply All.
4. Switch conversations rapidly, expand older messages with Newest Email First,
   use message zoom, and test attachment/quoted-history controls.
5. Visit a label, search, Sent and Drafts; try browser Back/Forward, blank-area
   deselection, and a narrow window. Native bottom controls must remain available
   whenever the top replacement cannot be safely established.
6. Turn Gmail Pro Mode OFF and confirm Gmail's original reading/bottom controls.


## Completed suite results

Node 21/21; Auto BCC 27/27; Newest Email First 41/41; Message List 20/20;
Label Order 14/14; Message Zoom 16/16; Gmail Pro Mode appearance 44/44; popup 14/14;
reading pane 27/27. The Auto BCC, Newest Email First, Label Order and Message Zoom
suites also passed with `?appearance=1` (98 additional checks). Total: 322 checks.
Real browser Enter/Space activation in the synthetic preview invoked the native
Reply/Forward handlers. Synthetic visual preview reviewed with compact header, four top actions, widened
white document surface, retained dark table/signature/quotes, and no bottom bar.

## Live validation status

Before implementation, a separate Gmail tab was used to inspect the exact email
from the comparison screenshots and a ten-message thread. Verified the real
subject/header/body wrappers, summary card, sticky action footer, disabled reaction
case, expanded older message behavior, and native toolbar/Phish Alert arrangement.
Expanding an older message left Gmail's thread-footer target in place; this bridge
intentionally preserves that native behavior.

Live action validation completed on 2026-09-18 with version 0.9.2. Gmail's
positioned toolbar `::before` layer intercepted pointer hits on the initially
unpositioned action group. The group now uses `position: relative; z-index: 0`,
matching native controls above that background without modifying Gmail's layer.
A fixture reproduces the overlay and verifies pointer hits on all four icons
before delegating their clicks. Reading pane checks: 29/29; Node checks: 21/21.

In a separate Gmail tab, all four button centers resolved to their own controls.
Reply All, Reply, and Forward each opened Gmail's native composer. Each newly
created test draft was discarded; no message was sent. Add reaction opened the
native emoji picker, which was dismissed with Escape without choosing a reaction.
No visible composer or picker remained after testing. Version 0.9.1 also verified
avatar/header alignment and full-row unread-dot centering live.



## Changed files and delivery

- `content/appleMail.css`: scoped reading layout and toolbar presentation.
- `content/readingPane.js`: native action delegation and chrome lifecycle.
- `content/gmailSelectors.js`: centralized native-action selectors.
- `content/reverseThreads.js`: shared current-conversation accessor.
- `content/content.js`: start/update/stop integration.
- `manifest.json`: version 0.9.0 and bundled module registration.
- `tests/readingPane.html`, `tests/readingPane.fixture.css`,
  `tests/readingPane.browser.js`: regression and visual/keyboard fixtures.
- `tests/settings.test.cjs`: coordinator lifecycle regression.
- `README.md` and this report: behavior, DOM assumptions and validation limits.

Feature commit: `0dc83a3` — `feat: refine reading pane and add persistent message actions`.
Hardening commit: `0569ec3` — `fix: preserve native actions during toolbar changes`.
Both were pushed to the existing GitHub origin on `codex/apple-mail-mode`, without
force-pushing. The final documentation update follows on that same branch.
