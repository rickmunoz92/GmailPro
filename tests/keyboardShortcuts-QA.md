# Keyboard shortcuts — 2026-09-21

## Plain Z and missing Undo notifications — 2026-10-01

Mailbox Undo now uses unmodified Z. Command-Z remains native, including normal
draft text undo. Editable fields, composers, menus, dialogs, extra modifiers,
and composition events retain their original keys. The existing saved Undo
preference is unchanged; the popup and README name the new key.

With a usable native Undo link, Z delegates one mouse gesture to Gmail. A press
already bridged to that link consumes its repeats and companion events even if
Gmail removes the link during restoration. Without a usable link, the complete
original Z gesture reaches Gmail's native shortcut unchanged, including after a
notification expires. Gmail handles held keys and owns its Undo history. This
path requires Gmail keyboard shortcuts to be enabled. No mail-state history or
synthetic key forwarding was added. Both paths clear the transient filing card.

Read-only live inspection, authorized by the user, found no native Undo link
after the reported Inbox-to-Mgr move. Gmail's help showed keyboard shortcuts
enabled and Z assigned to Undo. The extension preference was confirmed enabled
by the user; extension settings pages could not be inspected through the browser
tool. Live mail restoration with the updated extension remains unverified.

Validation passed: 38 configuration/lifecycle checks, 135 keyboard checks,
89 label-filing checks, 22 popup checks, and 31 reading-pane checks (315 total).
Regressions cover Inbox-to-Mgr restoration with no native Undo link and a
background draft, native event phases, disappearing links, repeat latches,
typing boundaries, and Command-Z remaining native. Actual macOS Z input in
`labelFiling.html?preview=light&draft&native-undo` restored the synthetic row with
no Undo link. With the row still filed, Z typed into the draft and Command-Z
restored draft text without moving mail; a subsequent mailbox Z restored the row.

The Command-Z entries below record previous versions and test runs.

## Move Undo integration — 2026-10-01

The existing Command-Z bridge delegates Gmail's latest available Undo for Move to,
drag-to-label moves, and Archive-based label-click filing. A native Undo click now
also clears Gmail Pro's transient move confirmation, including clicks dispatched
by Command-Z. Gmail remains the mail-state and Undo-window owner; no history is
stored. Focused editors retain normal text Undo, including an open draft.

The new filing regression failed before the fix because the move confirmation
survived restoration. Validation passed: 38 configuration/lifecycle checks,
132 keyboard checks, 88 label-filing checks, and 31 reading-pane checks. One
existing narrow-layout geometry assertion failed on the first full filing run;
the complete rerun passed 88/88. Real macOS Command-Z input in the synthetic
Chrome preview restored the moved row with a background draft open, and separately
restored edited draft text without moving mail. Live Gmail was not inspected:
automatic approval review blocked access to private mailbox content.

## v0.9.46 expand/collapse toggle — 2026-09-30

Command-Shift-O delegates one native mouse gesture to the open conversation’s
current **Expand all** or **Collapse all** header control. Gmail owns the state,
message loading, and expansion; opening a conversation retains Gmail’s default.
Each press resolves the current visible control afresh. Missing, hidden, disabled,
ambiguous, selected-row, and authored-content controls fail closed. Search/editable
fields, composers, menus, and dialogs block the action. Held-key repeats and
companion events cannot activate it twice.

The independent `expandShortcutEnabled` preference defaults on and uses the
existing Chrome Sync settings adapter and popup. Conversation shortcuts subscribe
to the existing thread discovery owner even with appearance, ordering, and zoom
off, and release that subscription when disabled or stopped. There is no second
discovery observer, polling, or stored expansion state.

Validation: **96/96** keyboard checks, **21/21** popup checks, and **37/37** Node
configuration/lifecycle checks passed. Real macOS Command-Shift-O presses in the
Chrome synthetic fixture produced exactly `expand, collapse`, with zero Send,
Discard, Archive, or compose actions. The browser stayed on the fixture.
Related regressions passed: thread ordering **54/54**, reading pane **31/31**,
floating compose **33/33**, message zoom **16/16**, and automatic read **59/59**.

The native header-control structure and accessible labels were inspected in live
English desktop Gmail. A live follow-up found that Chrome loads
`/Users/rmunoz/Documents/GmailPro`, while this workspace is a separate copy. The
installed popup omitted the O shortcut and its keyboard module had no O binding,
despite both manifests already reporting 0.9.47. Version alone did not establish
that the feature files had been deployed.

Copied and byte-verified the five shortcut production files (keyboard controller,
selectors, settings adapter, popup markup, and popup controller) into the loaded
folder. Originals are backed up under
`/var/folders/lx/klmbtxrd0bjf1bd3hrzf4l1c0000gp/T/gmail-pro-before-expand-shortcut-c7bistth`.
The installed discovery module exposes the required shared subscription API;
its unrelated changes were left intact. Installed JavaScript syntax passed.
After the user reloaded the extension and refreshed Gmail, real macOS
Command-Shift-O presses passed in a four-message live conversation: the first
press changed one expanded / three collapsed messages to four expanded and the
native control to **Collapse all**. The second restored one expanded / three
collapsed messages and **Expand all**, matching Gmail's native collapse behavior.
No mail was sent, archived, or changed. The conversation ended in its original
expansion state.

## v0.9.35 read/unread toggle

Command-Shift-U invokes exactly one currently visible, enabled native **Mark as
read** or **Mark as unread** main-toolbar control. Each press resolves the current
Gmail action again; there is no cached read state. Native bulk actions retain
Gmail's behavior. Missing, hidden, disabled, or ambiguous controls do nothing.
Search/editable fields, composers, menus, and dialogs block the action. Repeats
and companion events cannot toggle a message twice, and extra modifiers remain
native. The independent `readShortcutEnabled` preference defaults on and uses
the existing settings owner and popup.

In Gmail Pro Mode the ordinary native click reaches the existing reading-pane
controller, so marking unread keeps the conversation open without restarting
auto-read. A later shortcut press marks it read immediately; leaving and opening
it again retains the existing 300ms dwell behavior.

Validation: **82/82** keyboard checks, **59/59** automatic-read/integration checks,
**19/19** popup checks, and **34/34** Node configuration checks passed. Manifest,
resource, JavaScript syntax, permission, and diff whitespace checks passed.
Actual Command-Shift-U key presses in the synthetic Chrome fixture produced
exactly `unread, read`, with zero Send, Discard, Archive, or compose actions.

The five changed production files were copied to the installed extension, with
backups in `/tmp/gmail-pro-before-0.9.35`. Automatic approval review blocked
reloading the extension/Gmail while an open compose draft was present. Live
activation/verification is pending user approval to use **Save & close** first;
no draft was closed or changed as part of this release's verification.

## v0.9.18 Undo verification

Command-Z activates Gmail's currently available native Undo notification. Gmail owns
the previous labels/Inbox state, bulk semantics, and Undo Send window. No history is
stored. Expired, missing, disabled, or ambiguous native controls do nothing. Editing
fields, composers (including their controls), menus, and dialogs retain normal text
undo. Shift-Command-Z and Gmail's Z shortcut stay untouched.

Verified the native `link_undo` link within Gmail's structured alert after both Archive
and Move to. The installed extension's Command-Z produced "Action undone" for both;
the test conversation's Inbox membership was restored and the temporary destination
label removed. No real email was sent. Native Undo Send is covered synthetically.

Live verification caught an InboxSDK theme class applied to Gmail's entire body.
The exclusion now targets InboxSDK-owned notification containers, not page-wide theme
classes. A regression checks that native Undo remains available alongside those classes.

Real macOS Command-Z invoked one Undo callback per press in Chrome and the Gmail app
window. In both environments, editing the synthetic draft and pressing Command-Z
restored its original text without activating mailbox Undo. The app was returned to
Gmail after local fixture checks.

Current release checks: **187 passed** — settings/lifecycle 28, keyboard shortcuts 56,
popup 16, Gmail Pro Mode appearance 54, and floating composer 33. Shortcut coverage includes
single/bulk restoration, successive notifications, expiration, lookalikes, excluded
focus, modifiers/IME, repeat/release behavior, sync preferences, navigation, and teardown.
Other suite results below were recorded for v0.9.17, not rerun for this change.

Refresh existing Gmail windows after reloading the installed v0.9.18 extension.

## Behavior

Mac only. All three preferences default on and use the existing versioned Chrome Sync
settings owner. The popup saves them independently with Save preferences. The content
owner starts after settings load and stops on pagehide or when all three preferences are off.
There are three delegated keyboard listeners and one blur listener, no observers, timers,
background worker, new permissions, network calls, or alternate selection/draft store.

- Command-Shift-A invokes the currently enabled main-toolbar Archive button once.
  Gmail owns the open conversation / bulk-selection semantics. Search fields, editable
  content, composers, menus, and non-compose dialogs block Archive.
- Command-Shift-D invokes only the normal Send button in the focused composer. Body,
  recipient, subject, and composer-control focus are supported. Hidden/minimized,
  missing, disabled, ambiguous and unfocused composers do nothing. Authored-content
  button lookalikes, Send & archive, and More send options are excluded.
- Enabled chords are consumed even without a valid action. Failed Send resolution
  never falls through to Gmail's Discard shortcut. Turning Send off restores that
  native shortcut. Extra modifiers, composition input and other keys are untouched.
- Native validation and undo behavior remain Gmail's. No queued send or retry occurs,
  and no send-time recipient/BCC change is made. The draft's current recipients apply.
- Native repeat flags suppress held-key repetition. macOS can omit release events for
  Command chords; every fresh non-repeating keydown remains usable, and the next plain
  letter must still type normally. Companion-event state clears on release/blur/stop.
- Native controls receive one mousedown/mouseup/click sequence. Gmail's toolbar needs
  this pressed state; click alone does not activate Archive. If a phase removes or
  disables the control, the remaining phases stop.

## v0.9.17 compatibility gate and real-key verification

Before feature implementation, used `keyboardCompatibility.html` in normal Chrome and
inside the installed Gmail app window (`com.google.Chrome.app.fmgjjmmmlfnkbppncabfkddbjimcfncm`).
Native macOS app keyboard input delivered trusted, cancelable A and D keydowns to the
local page. Chrome Tab Search and Bookmark All Tabs did not open.

Then loaded the production handler in `keyboardShortcuts.html` in both environments.
Used Prepare real-key check, Command-Shift-D in the synthetic editor, and Command-Shift-A
with the synthetic Archive button focused. Counters showed one native-button callback
per press and zero Discard callbacks. Repeated separate Send presses and subsequent
plain `d` typing passed in the Gmail app after fixing omitted macOS release events.
The user's Gmail app was returned to Gmail after each local fixture check.

These pages have no Gmail connection and cannot send mail or archive real conversations.
The compatibility page intentionally only counts key events; production logic lives
solely in the content module. No private content or diagnostic footage is committed.

With the installed extension in Gmail, Command-Shift-A displayed Gmail's native
"Conversation archived" confirmation. The test conversation was then restored using
Move to Inbox and verified in the inbox. No actual email was sent.

## v0.9.17 regression results

Run `node --test tests/settings.test.cjs`, then `python3 scripts/serve-tests.py` and the
browser fixtures at `http://127.0.0.1:8765/tests/`.

| Suite | Passed |
|---|---:|
| Settings / lifecycle / Mac platform gate | 27/27 |
| Keyboard shortcuts | 35/35 |
| Popup settings | 16/16 |
| Floating composer | 33/33 |
| Auto BCC | 32/32 |
| Message zoom | 16/16 |
| Message list / right-aligned labels | 20/20 |
| Gmail Pro Mode appearance | 54/54 |
| Reading pane | 30/30 |
| Thread ordering | 42/42 |
| Label ordering | 14/14 |

All 319 checks passed.

Shortcut scenarios cover fresh target resolution after navigation/replacement, independent
preferences, key repeats/releases, missing/disabled/hidden/ambiguous controls, competing
native event handlers, zero discard activation on enabled paths, multiple drafts, nested
regions, full-screen/minimized surfaces, preserved text, BCC insertion/manual removal,
native-button validation, listener deduplication, and teardown.

## User-triggered live Send check

Actual Gmail sending remains a user-triggered acceptance check. Refresh Gmail after
loading 0.9.17, focus a draft you intend to send, then press Command-Shift-D. Confirm the
normal Send result and Undo Send availability. Also confirm that Command-Enter still
works normally. No actual email was sent automatically during development.

Supported contract: English desktop Gmail in Mac Chrome/app windows. Browser chrome
focus is outside page interception; disabled features and non-Mac platforms retain
native behavior. Gmail markup changes fail closed for actions. If the extension fails
to load or is disabled, Gmail's original Discard shortcut applies.


## Delete key — 2026-09-30

Unmodified Backspace and forward Delete now delegate to the visible main
Gmail toolbar's exact Delete action. Gmail owns the selected/open conversations,
Trash operation, and Undo. The shortcut defaults on with its own Chrome Sync
setting and popup switch; it never invokes Delete forever.

Validation: `node scripts/validate.cjs` passed (38 settings/lifecycle tests).
Real-Chrome synthetic fixtures passed: keyboard shortcuts 131/131, popup 22/22,
reading pane 31/31, and message zoom 16/16 (238 checks total). Coverage includes
both keys, editing/search fields, draft controls, overlays, modifier combinations,
IME, held-key repeats, cancelled events, detached/replaced/ambiguous controls,
preference changes, native Undo, and listener cleanup.

Real browser key input on the synthetic manual fixture produced one Delete
activation for Backspace and one for forward Delete, with no Archive, Send,
or Discard. In its search input, Backspace changed `test` to `tes` without
another Delete activation.

Reloaded Gmail Pro from the Chrome extension details page, confirmed the loaded
folder is `~/Documents/GmailPro`, refreshed Gmail, and verified the new Delete
switch is on in the installed settings page. No real message was moved or deleted;
end-to-end real-mail deletion remains untested. Current English desktop Gmail's
native toolbar action remains the compatibility boundary.
