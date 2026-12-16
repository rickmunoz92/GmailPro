# Two-line message list QA

## Message drag pickup — November 10, 2026

Native Gmail changes `body.style.cursor` to its closed-hand cursor when message
dragging begins. A focused DevTools attribute breakpoint confirmed that change
inside Gmail's native drag handler. Gmail Pro's label, header and workspace
observers treated it as a layout update and performed unnecessary reconciliation
and geometry work during pickup.

Those controllers now ignore document cursor-only style changes through a shared
native-DOM helper. Other style declarations, custom properties, priorities,
visibility, structural changes and account updates remain relevant. Ordinary
message presses also skip modifier-selection discovery and scroll-position
reads; direct scrollbar presses retain position capture. Known label hover/drop
feedback no longer reparses the complete label list. Gmail continues to own
drag thresholds, movement, dropping and label-click filing.

| Check | Result |
| --- | --- |
| `node scripts/validate.cjs` | Manifest/assets/syntax/permissions and 47/47 checks passed |
| Gmail Pro Mode appearance fixture | 81/81 passed, including selection, native drop feedback and direct scrollbar capture |
| Label ordering fixture, dark appearance | 54/54 passed, including 300-label cursor/feedback bursts, mixed structural batches and style-filter negative cases |
| Header fixture, `case=document cursor` | 1/1 passed; cursor changes skip discovery, real layout changes still refresh |
| Workspace fixture | 17/17 passed, including cursor and real-layout changes |
| Label filing fixture | 97/97 passed |

Synthetic message presses changed from 6 row checks, 32 scroll-owner checks and
6 scroll-position reads to zero for each. Eight feedback deliveries across 300
labels now produce zero full-list scans, account queries or ordering writes;
the final fixture also changes the document cursor and measured about 1.1 ms.

After reloading the unpacked extension and refreshing standalone Gmail, a
three-drag capture reported **63 ms INP** (0 ms input delay, 1 ms processing,
62 ms presentation), compared with roughly 1,036–1,119 ms before the cursor
filter. The final full capture attributed 9.6 ms of aggregate JavaScript work to
Gmail Pro. CPU/network throttling, screenshots, selector statistics and advanced
paint instrumentation were disabled for these timing captures. The user then
confirmed pickup felt responsive in standalone Gmail.

These captures include automation and state inspection; INP is an interaction
measure, not a direct video measurement from Gmail's movement threshold to the
first drag-image frame. Inbox arrivals changed rendered rows from 14 to 16 while
the sidebar retained 128 custom labels, so no controlled percentage improvement
is claimed. A full extension-disabled comparison was not recorded. Temporary
appearance/list comparisons were restored to the original enabled settings.
An experimental CSS scope change showed no useful improvement and was reverted;
the retained change has no CSS or manifest edits. No live conversation was filed
during verification. Changes remain local and uncommitted.

## Mailbox navigation styling — September 30, 2026

The existing message-list controller now owns `data-gp-message-row=""` after
validating native grid/row structure. Both row stylesheets reuse that marker.
Date parsing remains independent: a supported row with localized or unsupported
date text keeps native date text and enhanced layout. Native unread, open, and
checkbox states remain CSS-only. No mailbox data cache, network calls, settings,
public API, or dependencies were added.

One existing DOM ownership map tracks the row marker and optional date overlay.
Mutation batches reconcile staged metadata, row/grid/main replacements, and
protected message/editor boundaries. Empty markers inherited by Gmail clones
are adopted and removed on invalidation or stop, rather than restored as prior
ownership. Owned attributes are excluded from observer filters; ordinary row
state class changes do not trigger formatting. Cleanup restores prior non-owned
attribute values and releases rows even when date parsing never succeeded.

Navigation-only styles are scoped to the navigation region, preserving native
selection, unread counts, drop targets, collapsed navigation, and protected
content. Portaled tooltips, organizer component classes, global sidebar width
rules, and scrollbar owner rules keep their established scopes. Caption width
is read before caption/list DOM writes; width/text/title writes remain guarded.

| Validation | Result |
| --- | --- |
| `node scripts/validate.cjs` | Manifest/assets/syntax/permissions and 38/38 checks pass |
| `tests/messageList.html` | 53/53 checks pass |
| `tests/appleMail.html` | 62/62 checks pass |
| `tests/headerLayout.html` | 58/58 checks pass |
| `tests/labelFiling.html` | 49/49 checks pass |
| `tests/labelOrder.html?appearance=dark` | 45/45 checks pass |
| `tests/readingPane.html?appearance=dark` | 31/31 checks pass |
| `git diff --check` | Pass |

The unpacked extension was reloaded from `/Users/rmunoz/Documents/GmailPro`, then
Gmail was refreshed. Live mailbox switches showed validated row markers and
native mailbox counts. No conversation was opened or mail action performed.
Chrome Performance used no CPU/network throttling and **CSS selector diagnostics
and advanced paint instrumentation were off**. A complete-load capture waited
for the destination caption's native count, rather than stopping at route change.

| Capture | Click to next paint (INP) | All-page style recalculation | Attributed Gmail Pro script work |
| --- | --- | --- | --- |
| Earlier investigation baseline, first visit | 69 ms | 1,075.9 ms | Not recorded separately |
| Complete first visit after reload | 62 ms | 938.2 ms | 10.8 ms |
| Repeat visit | 49 ms | 958.2 ms | 11.3 ms |
| Switch after about one minute idle | 41 ms | 932.2 ms | 12.4 ms |

An initial short post-change trace showed 236.7 ms styling, but ended before the
later loading work completed; it is excluded from the comparison above. The
baseline recording lasted 19.1 seconds, while the complete post-change captures
lasted 4.0–5.2 seconds. They include profiler overhead (roughly 0.9–1.1 seconds),
so these are observations, not a controlled percentage improvement or a measure
of total user-visible mailbox loading time.

The checked click responses meet the 100 ms target. Attributed extension script
work stayed below 50 ms **in aggregate**, so no attributed script task exceeded
that target in these captures. Gmail fetches mailbox data asynchronously and the
remaining style work is reported at page level; these traces do not establish
that every extension-attributable CSS task is below 50 ms or that the reported
two-second wait is fully resolved. CSS diagnostics were used in the earlier
investigation to identify expensive rules, not to time normal navigation.

## Native sender order and regular counts — September 30, 2026

Sender reordering has been removed at the user's request. The message-list
controller is restored to date formatting only; it no longer reads sender
headers, subscribes to conversation discovery or stores sender ordering state.
Gmail's participant order and native nodes remain unchanged before, during and
after opening a conversation, on new replies, and on native row replacements.
The separate Newest Email First feature remains independent.

Both enhanced list modes retain regular-weight message counts (400), including
read, unread and selected rows, and reserve count space beside truncated names.
Regression fixtures verify native participant/separator identity, hovercard
metadata, row handlers, replacements, enable/disable and observer cleanup.
Existing width, date, label, attachment and appearance checks remain in place.

| Suite | Result |
| --- | --- |
| Current validator | Manifest/assets/syntax/permissions pass; 37/37 Node tests |
| `tests/messageList.html` | 47/47 browser checks |
| `tests/appleMail.html` | 61/61 browser checks |
| `tests/reverseThreads.html` | 54/54 browser checks |
| `tests/readingPane.html` | 31/31 browser checks |

Only `content/messageList.js` and the explanatory comment in
`content/messageList.css` were updated in Chrome's loaded folder,
`/Users/rmunoz/Documents/GmailPro`. The retained count styles in both list CSS
files match the workspace. The original loaded files are backed up at
`/private/tmp/gmail-pro-remove-order-backup-p29qqugy`.

A temporary harness using the loaded folder's production files and current
validator/fixtures also passes 37/37 Node tests, 47/47 message-list checks and
61/61 Gmail Pro Mode checks. The loaded folder's older validator still rejects its
existing background manifest entry; the current validator validates that entry.
Manual extension Reload followed by a Gmail refresh is required to apply the
removal in existing Gmail tabs. Live mailbox verification remains pending; no
mailbox actions were performed during this removal.

Validated September 18, 2026 with the installed unpacked extension and current
English desktop Gmail in Chrome. No email was sent. No mailbox captures, message
content, addresses or browser credentials are stored in these fixtures.

## Automated results

| Suite | Result |
| --- | --- |
| `node scripts/validate.cjs` | Manifest/assets/syntax/permissions pass; 17/17 Node tests |
| `tests/messageList.html` | 19/19 browser checks |
| `tests/autoBcc.html` | 27/27 browser checks with message-list mode enabled |
| `tests/reverseThreads.html` | 34/34 browser checks with message-list mode enabled |
| `tests/popup.html` | 11/11 browser checks |

Message-list fixtures use synthetic Gmail structure, including separate subject
and snippet nodes, labels, an optional quick-action wrapper, toolbar margins and
Gmail-owned visibility/state rules. They exercise real Chrome layout at 320, 380,
560 and 1200px; they are not copies of live mailbox data. Native event ownership
checks use synthetic handlers and do not prove every Gmail action end to end.

## Live checks

| Scenario | Result |
| --- | --- |
| Inbox; read/unread rows; conversation participants | Two lines, native weights and content retained |
| Selected/current message; right reading pane | Native highlight and row click work; original message restored |
| Existing starred message | Star remains visible in Starred view |
| Labels; attachment/calendar indicators | Retained in Inbox, Sent, label and search views |
| Sent | All 50 visible rows styled, including optional `.a4X` quick-action wrappers |
| Drafts | All 3 existing rows styled; existing drafts were not edited |
| User-created label | All 49 visible rows styled |
| Attachment search | All 50 visible rows styled on both tested pages |
| Reading-pane list / full-width list | About 689px / 1382px wide; 56px rows; no horizontal overflow |
| Hover actions | Native actions visible; no row-height jump or text overlap |
| Checkbox and multi-select | Two rows selected, then both deselected successfully |
| Keyboard navigation | Arrow key advances native focused row |
| Right click | Native context menu opens and dismisses |
| SPA; refresh; pagination; Back/Forward | New and cached rows retain layout |
| OFF, then ON, through real popup | Immediate native 28px rows/snippets, then 56px two-line rows; no refresh |
| Auto BCC and Newest Email First enabled | Existing preferences retained throughout; live thread reversal confirmed |
| Console | No warnings/errors returned for the tested Gmail session |

Long/short subjects, very long senders, missing importance markers, label width,
RTL, unknown structures, CSS leakage, exact DOM restoration and observer cleanup
are covered by synthetic browser tests. The original CSS-only lifecycle described
by these September 18 results is superseded by the timestamp update below.

## Remaining limits

- Archive, Delete, Snooze and read/unread actions were inspected and exercised
  with synthetic handlers, not executed against real messages during this QA.
- Drag handler identity is tested synthetically; no real messages were moved.
- Auto BCC composition behavior is covered by the full regression suite; this
  pass did not create new live drafts. Existing drafts were left untouched.
- A screen reader was not used. CSS preserves native DOM/focus order, but that
  does not certify every assistive-technology behavior.
- Other Gmail densities, locales and future DOM variants may differ. The known
  semantic and presentation hooks are documented in `content/messageList.css`.
  Unknown structural layouts retain Gmail's native presentation.

## Conversation timestamp update — September 21, 2026

Both Gmail Pro Mode and the standalone message-list preference now format the
full English timestamp supplied in Gmail's date tooltip. Today uses `Today, 1:31 PM`,
yesterday uses `Yesterday, 1:31 PM`, and other dates use
`Mon, 9/14/26, 1:31 PM`. Normal dates use exact `#9C9EA0`; native/Gmail Pro Mode
selected foregrounds remain unchanged. Local calendar comparisons handle midnight,
year/month boundaries and daylight-saving changes. Unsupported formats stay native.

The formatted string lives only in an extension-owned attribute. CSS preserves
Gmail's original date nodes, tooltip and accessible name; disabling both modes
reveals the latest native text. Grid observers batch new/changed rows. Main-region
and shallow ancestor discovery handle staged rendering and replaced Gmail pages.
One midnight timer, plus focus/visibility refresh, handles relative-day changes.
There is no polling, added permission, networking, persisted mail data, or per-row
listener. Cleanup releases observers, timers, row references and owned attributes.

| Current suite | Result |
| --- | --- |
| `node scripts/validate.cjs` | Manifest/assets/syntax/permissions pass; 28/28 Node tests |
| `tests/messageList.html` | 40/40 browser checks |
| `tests/appleMail.html` | 54/54 browser checks |
| `tests/reverseThreads.html` | 42/42 browser checks |
| `tests/autoBcc.html` | 32/32 browser checks |
| `tests/messageZoom.html` | 16/16 browser checks |

Coverage includes a controlled clock, midnight/noon, unpadded month/day, leap days,
calendar boundaries, DST transition dates, future dates, invalid metadata, all
preference combinations, reused/replaced rows, deeply staged main replacement,
100-row mutation bursts, no idle feedback loops, latest-native-text restoration,
and observer/timer cleanup. Full older-date strings pass 320/380/560/1200px list
geometry checks; Gmail Pro Mode geometry and selected contrast pass both themes and
all eight accents. The accessible full date is retained; a screen reader was not
used for certification.

The first live check verified the metadata contract only. Follow-up testing found
Chrome loaded a separate installed folder, so workspace changes had not reached
the running extension. After confirming every installed file matched the prior
baseline, the tested changes were copied to Chrome's loaded folder. Version
0.9.19 was confirmed in extension Details, the extension was reloaded, and the
existing Gmail page was refreshed.

Live verification now confirms all 13 current rows display the formatted text,
including full older dates, with exact computed `rgb(156, 158, 160)` (`#9C9EA0`).
All tooltip/accessible labels are preserved, no sender/date bounds overlap, and
the live page reports no console errors. A screenshot inspection confirmed the
visible result. The installed copy passes all 28 Node tests. Yesterday and
selected-row variants remain covered by the synthetic suites above; no mailbox
actions or preference changes were needed for this deployment check.
