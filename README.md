# Gmail Pro

**Power-user enhancements for Gmail.**

Gmail Pro is a lightweight Chrome extension that adds useful power-user
functionality to the Gmail web interface. Mail features run locally in your
browser using bundled HTML, CSS, and JavaScript. The current Chrome Web Store candidate is free for now, with no payment or license required. Earlier-purchase management uses a small Netlify service backed by Stripe.

## Features

- **Gmail Pro Mode:** a cleaner macOS-inspired Gmail interface, with dark/light/system
  themes, eight accent colors, unread dots, accent-selected conversations, and a
  neutral selected mailbox with accent text/icons. Gmail remains the mail engine.

- **Native floating composer:** automatically open Reply, Reply All, and Forward in Gmail’s own floating composer.
- **Undo Send:** Gmail’s native sent notice stays visible at the bottom left,
  including with the header collapsed. In Gmail Pro Mode it follows your theme
  and accent, with a clear Undo button and a thin elapsed-time line spanning the
  full width along the top.
  The line fills left to right over the currently verified five-second period;
  its duration must be updated if you change Gmail's Undo Send setting.
  Gmail owns cancellation and its saved
  Undo Send window; View message and Close keep their native behavior.
- **Read immediately on opening:** in Gmail Pro Mode, the displayed reading-pane
  conversation is marked read when opened by a click, arrow navigation, or Gmail's
  automatic advance after Archive/Delete.
- **One-click label filing:** in Gmail Pro Mode, click a custom-label badge in
  an Inbox conversation row to mark the conversation read and archive it. You
  stay in Inbox, all existing labels remain, and Gmail supplies Archive Undo.
  Enter or Space works on a focused badge. Clear checked conversations first.
- **Mark read when archiving:** in Gmail Pro Mode, Archive (including row hover
  actions and ⌘⇧A) marks the targeted conversation or checked rows read first.
  Gmail must confirm the read state before Archive runs. Gmail’s Archive Undo
  stays available; undoing Archive does not restore the previous unread state.
  Gmail’s native E shortcut and Send & archive keep their current behavior.
  See [archive/read checks](tests/archiveRead-QA.md).
- **Auto BCC:** automatically add your configured BCC addresses to new messages, replies,
  reply-all messages, and forwards. Each composition is handled independently.
- **Newest Email First:** show the newest message at the top of an opened Gmail
  conversation. This changes presentation only; it does not sort the Inbox or
  change Gmail's stored messages.
- **Two-line message list:** displays Gmail messages using a cleaner
  two-line sender/subject layout optimized for readability, especially beside
  the reading pane. Labels, attachments, selection and native controls stay available.
- **Automatic page changes:** scroll down at the bottom for Gmail’s next page or up at the top for the previous page, in Gmail Pro Mode with the reading pane on the right.
- **Message-only Zoom:** enlarge or reduce message content with ⌘+, ⌘−, and ⌘0
  without scaling Gmail’s interface. Resets to 100% for each new conversation.
- **Organize labels:** reorder AI Inbox, Inbox, and top-level labels visually, move sublabels to new
  Gmail parents, and hide individual sublabel branches from this sidebar.

The first-run preset enables Gmail Pro Mode, newest-first conversations, message-only
zoom, custom label order, the two-line list, automatic paging, floating composition
and keyboard shortcuts. Appearance follows **System** with a Blue accent. Auto BCC
starts off with no addresses. Existing saved choices remain unchanged.
Open the extension popup to customize **Gmail Pro Mode**. Appearance settings save
and apply immediately. Compose preferences and **Mail tools & advanced appearance**
use **Save preferences**.

## Gmail native floating composer

Reply, Reply All, and Forward automatically use Gmail’s own floating composer.
Their independent **Compose** switches default **ON**; save preferences to apply.
New Compose is unchanged. Gmail owns recipients, quoted history, signatures,
attachments, formatting, autosave, Send, and minimize/restore/full-screen behavior.
Gmail Pro intentionally does not style any composer, including its title, addressing,
editor, toolbars, buttons, or detached menus/dialogs. Gmail’s current theme applies.

For ordinary native and persistent-toolbar clicks, Gmail Pro forwards each native mouse
phase once with Gmail’s Shift modifier, opening the floating composer directly. This
includes header controls that start their action before `click`; the original target
and Gmail’s own handlers remain responsible for creating the draft.
Existing modifier keys are preserved. The persistent toolbar uses the same native
handler through an explicit synchronous bridge; it never creates a second draft.
Gmail’s keyboard shortcuts stay unchanged. Existing drafts, including minimized drafts
and **Show your draft here**, are left alone.

There is no inline-to-pop-out conversion, draft observer, hiding rule, transition timer,
or delayed retry. If Gmail ignores Shift or a control is not recognized, Gmail’s normal
inline behavior remains usable. Gmail controls construction and rendering speed.

Auto BCC discovers native drafts independently and retains its existing duplicate,
focus, and manual-removal protections. A five-second, short-lived watch handles a
floating shell that receives focus before Gmail creates its addressing form. The
100-entry memory-only `data-compose-id` history preserves recipient decisions across
native form replacement; a new identity, page reload, or history eviction can reapply
a manually removed BCC. Review BCC after reopening a draft.

All Gmail menus, listboxes, and dialogs use native Gmail styling. Gmail Pro Mode still
styles the main inbox, sidebar, and reading toolbar. There is no popup ownership tracking,
custom white override, or inherited dark composer skin.

DOM assumptions: English desktop Gmail, native action labels/classes and the validated
conversation shell. Unknown structures fall back to Gmail. Mail features use
`storage` and Gmail content-script access; subscription checks additionally use
the dedicated billing host. See [native compose QA](tests/floatingCompose-QA.md).

## Installation

Keep only one Gmail Pro installation enabled per Chrome profile. If you also
have the Chrome Web Store version, switch it off before loading the development
copy. Two versions can compete for Gmail's toolbar and freeze a conversation.
After switching, refresh existing Gmail tabs and check the active copy's Auto
BCC settings before sending. Each installation has its own preferences.

1. Clone this repository or download and extract its source ZIP.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Review the disclosure and linked terms and privacy policy in the welcome tab.
   **Decline and stay paused** leaves mail features off. **Agree and enable Gmail Pro**
   saves the adult or guardian agreement and opens Gmail in that tab.
5. Use Chrome’s **Extensions → Gmail Pro** to revisit setup, change preferences
   or withdraw consent. Existing preferences survive withdrawal.

After updating the source, reload Gmail Pro in `chrome://extensions`, refresh
Gmail, and reopen the popup. The repository contains the unpacked extension; no
Chrome Web Store installation is required. Label cleanup reminders are disabled in this release.

Before reloading, open Gmail Pro's **Details** and verify **Source → Loaded from**.
Chrome runs that folder, which may differ from the development workspace. Apply
the tested changes to the loaded folder first, then use the extension's **Reload**
button and refresh Gmail. Restarting the Gmail app alone does not deploy files
from a different folder. Verify the version in Details and the visible result in
Gmail before considering an update applied.

## How it works

### One-click label filing

In Gmail Pro Mode, a custom-label badge in an Inbox conversation row becomes
an accessible **Mark conversation as read and file under…** button. Click it,
or focus it and press Enter/Space, to file that conversation without opening it.
The full native tooltip must match the current account's custom-label sidebar
metadata; abbreviated visible names and badge colors are never used to guess a
label. Hidden sidebar labels work when Gmail retains their native metadata.
Unknown structures and labels retain Gmail's own behavior.

Gmail Pro checks only the clicked row using Gmail's native checkbox, waits for
Gmail to confirm the entire conversation is read, then invokes Archive once.
This removes the conversation from Inbox while retaining its existing labels.
It does not open the destination mailbox or remove other labels. Gmail owns the
reading pane, counts, mail changes, Archive acknowledgement, and Undo. Archive
Undo returns the conversation to Inbox but does not promise to restore unread.
Press **Z** while focus is in the mailbox, or click Gmail's native Undo link.
Both clear the transient move confirmation. When no Undo link is present, Z uses
Gmail's own keyboard shortcut, which requires Gmail keyboard shortcuts to be on.
While typing in a draft or another text field, Z types normally and ⌘Z undoes text.

Existing checked rows block filing with **Clear your selection to file one
conversation.** Modified clicks remain native. One operation can run at a time;
read retries are bounded to ten seconds, and Archive is never automatically
retried. Navigation, account-path changes, selection changes, user keyboard
commands, tab/window departure, mode disablement, and cleanup cancel pending
work. Both native thread IDs and selection are rechecked before every mouse
phase. If reading succeeds but filing fails, a dismissible notice reports
**Marked read, but couldn’t file. Try again.**

This feature applies to Inbox and its native pagination routes. Custom-label
mailboxes, searches, system-label badges, conversation-header labels, message
bodies, and compose editors retain their native behavior. It adds no preference,
permission, network access, mailbox cache, or persistent mail state. See
[one-click filing QA](tests/labelFiling-QA.md).

### Gmail Pro Mode

Provides a cleaner macOS-inspired Gmail interface while retaining Gmail as the
underlying mail engine. This is a presentation layer, not a separate mail client.

Under **APPEARANCE**, Gmail Pro Mode starts on. Choose **System** (default),
**Dark**, or **Light**, independently of **Accent color**: Blue (default),
Purple, Pink, Red, Orange, Yellow, Green, or Graphite. Changes persist through the
existing `chrome.storage.sync` adapter and reach open Gmail tabs without a reload.
No Gmail permissions, API calls, data stores, analytics, or dependencies are added.

Gmail Pro Mode starts with Gmail's native right-hand reading pane and gives
the conversation list about 25% of the available mail area. Gmail's minimum
pane widths apply in narrow windows. Drag the native divider to resize; Gmail
keeps control of saved pane widths. The initial 25/75 preset stays reversible;
manual layout choices are remembered using a small hashed-account marker and
take priority on later starts.
Ordinary input during startup briefly defers initialization; it does not cancel
the preset. Active typing, open menus and composers keep their focus until the
workspace is available. Hidden cached Gmail controls do not block the visible view.
Unknown account or layout structures keep Gmail's native behavior. The vertical
divider paints a single 1px line inside Gmail's original
resize handle, keeping its full drag area. The line is pale gray in Light and
dark in Dark. The expanded mailbox sidebar is about
216px on wide desktop windows; narrow
windows and collapsed navigation retain Gmail's sizing. The collapsible header described below reclaims space while fitting the right reading
pane to Gmail’s measured viewport.

The left Mail/Chat/Meet rail and right Workspace side panel start collapsed.
Use the left edge arrow or the theme-colored native right edge arrow to reopen them.
The right control stays visible at the bottom edge in both themes. If Gmail's
native handler is not ready, startup collapse makes at most three spaced attempts.
Each explicit expansion/collapse saves independently. The mailbox sidebar and
all original app links remain available; disabling Gmail Pro Mode restores the
native left rail and removes its extra arrow. See [workspace layout QA](tests/workspaceLayout-QA.md).

System mailboxes and custom labels share a filled tag marker in both classic and
integrated Gmail navigation. Selected mailboxes use the accent color; uncolored
labels use a readable neutral, while explicit Gmail label colors stay intact.
Unread counts use sharp, shadow-free text with a readable neutral in each theme.
Native disclosure arrows and menu controls retain their behavior. Gmail's
Happening soon cards, expanded Show less footer, delivery summaries and calendar
indicators use the current interface theme without changing message HTML.

- **Scrollbars:** Gmail pane thumbs appear only on the axis that moves and hide
  after 700ms idle. Tracks keep a stable size, with a square, theme-colored corner.
  This includes the unsplit inbox viewport as well as split reading panes.
  Message/editor content retains its native scrolling and formatting.
- **Unread:** Gmail's `.zE` state displays an 8px accent dot aligned with the sender line and
  identical text styling for read and unread messages: bold senders with regular
  subjects/dates in compact, approximately 46px rows. The dot
  alone indicates unread status; both states share the same background.
- **Current conversation:** Gmail's `.aps` reading-pane state fills the row with
  the chosen accent. Text, timestamps, and icons receive contrasting colors.
  Label badges retain their Gmail background and text colors when opened or selected.
  An unread dot turns white while selected and disappears only when Gmail marks
  the conversation read.
  Opening an unread reading-pane conversation by click, keyboard navigation, or
  Gmail's automatic advance after Archive/Delete immediately invokes Gmail's native
  **Mark as read** action once the selected row and visible body match both thread
  IDs. Gmail owns counts and read status. If the native control is late or ignores
  the gesture, retries run every 250ms for at most ten seconds. Leaving the
  conversation, switching tabs/windows, navigation, bulk selection, or disabling
  Gmail Pro Mode cancels pending work. Loading messages are never marked read
  against the previous conversation.
  Manual **Mark as unread** restores the same conversation if Gmail clears the
  pane and keeps it unread during that visit. Clicking it again or leaving and
  returning starts another immediate read. Enabling the mode leaves an already-open
  conversation's status unchanged.
  Automatic reads also dismiss the **Conversation marked as read.** confirmation
  through Gmail's native Close control. Other notifications and their Undo
  controls stay available. The watch ends after one dismissal or five seconds.
  Gmail's own automatic-read preference still applies independently; use **Never**
  in Gmail's reading-pane settings to let Gmail Pro control automatic reads.
  Unsupported layouts/actions are left to Gmail. See [automatic-read QA](tests/autoRead-QA.md).
  Multi-selection follows Gmail's `aria-checked` state, with row checkboxes hidden.
  **Ctrl-click** (or **Command-click** on Mac) toggles individual conversations.
  **Shift-click** selects a range of currently displayed rows; Ctrl/Command-Shift-click
  adds that range. A normal click still opens the conversation. Keyboard focus
  (`.btb`) keeps an outline and is not mistaken for an opened conversation.
- **Current mailbox/label:** Gmail's `.TO.nZ` state gets neutral gray selection
  chrome with an accent-tinted icon/text. Native unread counts sit at the right
  edge in a shadow-free neutral (**#4F535A** in Light, **#AAACAE** in Dark),
  including nested labels; mailboxes with no unread messages
  show no number. Gmail owns the totals and updates, so counts are not limited to
  the currently loaded message page. Nesting and disclosure controls retain
  Gmail's hierarchy and behavior.
- **Mailboxes sidebar:** the heading sits directly below the Gmail Pro logo.
  When Gmail provides AI Inbox, it defaults directly below Mailboxes and above
  Inbox. Both rows can be moved among your labels using **Organize labels**;
  the saved order survives Gmail refreshes. Inbox uses the same filled label icon and spacing as your
  labels. Your saved label order and nested branches remain intact. One collapsed
  **More** at the bottom reveals Starred, Snoozed, Sent, Scheduled, Drafts,
  Categories, Important, All Mail, Spam, Trash, category links, subscription/label
  management, and labels Gmail normally keeps under More. **Less** collapses them.
  Gmail's original links, unread counts, selection and handlers remain the owners;
  only validated section wrappers receive a visual order. Reloading or enabling
  the mode starts More collapsed. Gmail's row/section refreshes keep an opened
  More section and its keyboard focus. Compact and unknown sidebar layouts stay native,
  and turning the mode off restores original headings and disclosure states.

JavaScript in `content/appearance.js` applies one root class,
`gmail-pro-apple-mail-mode`, and two preference attributes. Four delegated capture
listeners implement modifier-click selection by clicking Gmail's own checkbox
controls; the extension never writes Gmail's selection attributes or stores a
parallel selected-message list. Range discovery is limited to visible rows in the
clicked table body, on a user gesture. The anchor is validated against its thread
identity, current table and route to avoid stale selections after navigation.
An ordinary click below the last row in the split conversation-list pane clears
native checked rows and the range anchor. Gmail's native `u` (back-to-list) key
sequence clears any open reading pane; Gmail keyboard shortcuts must be enabled
for that native command. The extension does not change that account preference.
Row clicks, message content, controls, footers and modified blank clicks remain
native. The dedicated top-center label-loading banner is hidden; other alert/Undo
toasts remain visible, apart from the automatic-read confirmation described above.
These changes apply only while Gmail Pro Mode is enabled.
The root/row appearance controller has no per-row listeners, polling, message
parsing, or ongoing DOM observers. Reading-pane actions use the separate narrow
chrome observation described below.
A one-shot observer handles document-start before `<html>` exists; a media-query
listener runs only for Follow system. Disabling/page exit removes all listeners,
root styling, and the temporary range anchor.

`shared/theme.css` is the single token/palette definition for Gmail chrome and the
popup. It supplies surface, text, border, focus, sidebar, and accent variables.
Precomputed luminance-based foreground choices use dark text for Orange/Yellow and
white for the other six accents. Blue uses vivid **#007AFF** selection backgrounds
and **#00AEFF** selected sidebar text/icons in Dark. Light uses the darker
**#005EC7** selected label shade for readable contrast. Neutral masked label icons
use the theme foreground at full opacity; explicit Gmail label colors stay intact.
White selection text on vivid blue retains about **4:1** contrast. Other accent
foreground pairs retain the **4.5:1** checks across both themes.
`content/appleMail.css` documents the native selector contract and scopes
chrome styling away from message HTML and editable content.

The existing `messageList.css` supplies the two-line layout. Auto BCC, Newest Email
First, Message-only Zoom, and Custom Label Order keep their existing implementations
and independent settings. Reorder controls adopt the selected appearance. Native
reply, forwarding, attachments, warnings, search, message actions, compose and
compose Shift-pop-out handlers remain Gmail's. Shift-click on a conversation row
selects a range while Gmail Pro Mode is enabled. Conversation date formatting is
owned by the existing message-list controller in both appearance modes.

Message fonts, HTML, images and tables are not rewritten or inverted. A light Gmail
message-wrapper canvas keeps transparent documents readable beside dark chrome.
It applies immediately to newly sent copies, including BCC-to-self, before Gmail
finishes assigning message identity metadata; no page refresh is required.
If Dark Reader advertises ownership of document colors, its canvas is left alone.
All composer surfaces and compose-owned popups retain Gmail’s native appearance.
Editable content, addressing, formatting, and outgoing HTML are untouched.
Gmail Pro cannot recolor Chrome's own tab/address bars or a separate window's frame.

Dark main surfaces, sidebar, and toolbar use `#23292B`, with neutral interface text
in `#DEE0E2`. Accent labels and selected-row foregrounds retain their own colors. Conversation-list stars and
importance chevrons are hidden in this mode, without changing their Gmail state or
reading-pane actions. Label/conversation hover backgrounds and pointer-following row
outlines are suppressed, including the row focus outline that Gmail can retain
after deselection, and the separate left-edge focus bar. Actual selection stays filled; keyboard focus behavior and
focus indicators on individual controls remain intact. Native
row checkboxes and their column are hidden; modifier-click selects conversations. Per-row hover action buttons are hidden;
dates and attachment icons stay visible, and actions remain in the main toolbar.
Mailbox-name hover tooltips are suppressed,
and native label drop targets use the selected accent with a contrasting foreground.
Turning the mode off restores native controls and tooltip/drop-target styling.

Turn **Gmail Pro Mode OFF** to restore Gmail's native chrome immediately. Other
independent features remain as configured. If **Two-line message list** was
already enabled, it remains on; switch it off under advanced settings for fully
native rows. No uninstall or Gmail refresh is needed for preference changes.

Compatibility is intentionally conservative: desktop Gmail/Chrome 118+ only. Native
roles and structure are used where available; Gmail's undocumented presentation
classes remain necessary for unread/selection and some chrome. Unknown row layouts
retain native presentation. All menus/dialog interiors and Workspace/Chat/Meet
controls stay native; the Workspace rail remains reachable, including installed
security add-ons. Gmail's Quick Settings and Ask Gemini buttons sit beside the
toolbar's header arrow when they fit. Gemini appears on accounts that have it.
On crowded toolbars these buttons return to the full Gmail header. Gmail's
search (including an Ask Gmail-branded field), advanced search, and account
controls remain available. The Google app launcher is hidden in Gmail Pro Mode.
Other theme extensions can recolor the result. Turn them off for Gmail when
evaluating Gmail Pro's own theme and palette.

See [Gmail Pro Mode QA and handoff](tests/appleMail-QA.md) for verification, remaining
manual checks, performance boundaries and the implementation file map. The visual
reference is [Apple's Mail viewing settings](https://support.apple.com/en-nz/guide/mail/cpmlprefview);
this implementation is independently designed and does not bundle Apple fonts.

### Toolbar search and collapsible header

Gmail Pro Mode keeps Gmail’s search field between the mail actions and page
controls at a stable 360px width. Compose appears as an icon beside the selection
checkbox, freeing its original sidebar row so Inbox and labels move up. The
Phish Alert toolbar icon uses a neutral tint while keeping its original action.
Reply All remains available for single-recipient conversations by using Gmail's
native Reply when Gmail omits Reply All; recipient handling stays native.
Expanded message headers show To, CC, and BCC on separate lines, omitting absent
fields. While Gmail loads reliable field assignments, the header shows a brief
loading state, followed by a native Details prompt if assignments remain unavailable.
Click a sender or recipient name to copy its email address, or focus the
name and press Enter or Space. A brief notice confirms the copy or reports failure.
Inbox, Sent, Starred, other mailboxes, labels, and search results use the same
single toolbar row. The redundant From/time/attachment filter row is hidden;
Gmail's native advanced search remains available from the search bar's filter
button. Turning Gmail Pro Mode off restores the native filter row.
AI Inbox keeps the same Gmail Pro logo, Mailboxes sidebar, native search, Compose
shortcut, and saved header state. Its dashboard receives a matching toolbar
without requiring ordinary message actions or pagination; Gmail owns the AI content.
A slim, muted caption below the toolbar shows the current mailbox or final label
name and Gmail's total (for example, `Flowserve • 231 messages`). It reserves 22px
above the conversations and stays attached to the toolbar while the list scrolls.
The caption is part of the native toolbar. CSS anchors it below the toolbar border;
its position does not depend on measurements of the scrolling pane.
Conversations begin immediately below it, including in short folders and labels.
The name and total persist while floating Reply, Reply All, and Forward drafts
open and save. Draft URL parameters do not change the current mailbox.
Totals use Gmail's conversation pagination, including approximate counts;
unavailable or pending counts show just the name. No messages are read or tallied
separately.
Use the chevron at the far right of the toolbar to collapse or expand the Gmail header.
When the toolbar gets crowded, the chevron hides and releases its reserved space;
it returns when the window is widened or fewer native actions are shown. Hiding
the chevron retains your current header state and does not change your preference.
The header starts collapsed unless you have saved an expanded preference. Your
choice saves immediately through the existing Chrome Sync preferences and applies
across Gmail tabs/accounts in this profile.
Expand it to reach Gmail’s main menu, settings, support, and account controls.

Search results and messages opened from them keep the query visible in Gmail’s
editable search field, which can shorten to fit the toolbar. On other views, a
compact search icon opens the same field when needed. The × button and Escape
close that overlay. Gmail’s `/` shortcut, suggestions, and advanced filters
stay native.

The extension positions the original search form without cloning or reparenting
it. A bounded header controller watches only chrome and shallow ancestor changes,
with a ten-second initial shell watch. Gmail recalculates its layout when the
header changes. The right-split main wrapper fills Gmail’s measured viewport to
remove its otherwise retained header-height allowance. Pane widths and scroll
positions remain Gmail-owned.

If the toolbar is too crowded for the active query or the compact search icon, a
slim row holds the search field above the actions while the Gmail banner stays
collapsed. Widen the window to
return search to the toolbar. If the native header, search or toolbar cannot be
identified, Gmail’s original layout returns. Turning Gmail Pro Mode off
restores all native placement and removes the controller. No extra permissions,
networking, saved queries, or message data are added. See [header layout QA](tests/headerLayout-QA.md).

### Auto BCC

From the standalone Gmail window, choose **Add BCC addresses** or **Edit BCC addresses**
to open the editor in Chrome. Enter one or more authorized addresses, separated by commas
with no spaces, for example `archive@example.com,crm@example.com`. Click
**Save preferences**. The saved list can apply across Gmail accounts and synced browsers.

Each composition captures its settings when first detected. Gmail Pro skips
addresses already in To, Cc, or Bcc and adds the remaining addresses through
Gmail's recipient controls, waiting for each BCC chip before adding the next.
Matching ignores case and preserves dots and plus tags. Ready recipients are
handled in short bursts so Chrome can render and process typing during longer
lists. Gmail Pro restores draft focus and caret between bursts and while awaiting
recipient confirmation. A draft has up to five seconds for pending additions.

Manually removing an inserted BCC keeps it removed for that composition. Editing
the list or disabling Auto BCC cancels pending additions. The new settings apply
to future compositions.
Existing recipients are not rewritten. Reopening a saved draft or refreshing Gmail
creates a new composition instance; existing recipients still prevent duplicates.
Auto BCC does not intercept or trigger **Send**. The optional keyboard shortcut below
clicks Gmail’s normal Send button with the draft’s current recipients.

### Keyboard shortcuts

Shortcuts default **ON** and can be switched independently in **Keyboard shortcuts**
in the extension popup. Use **Save preferences** to apply changes.

- **⌘⇧A — Archive:** clicks Gmail’s main Archive button for selected conversations or
  the open conversation. Does nothing in search/editable fields, composers, or menus/dialogs.
- **Delete — Move to Trash:** both Mac delete keys (Backspace and forward Delete)
  click Gmail’s native Delete button for selected conversations or the open
  conversation, without modifiers. Gmail’s Undo stays available. Typing in search,
  editable fields, and composers keeps normal text deletion; menus/dialogs block
  the action. It never activates Delete forever.
- **⌘⇧U — Toggle read/unread:** uses Gmail’s currently available **Mark as read**
  or **Mark as unread** action. Each press toggles the open conversation; selected
  groups follow Gmail’s bulk-action behavior. In Gmail Pro Mode, marking unread
  keeps the reading-pane message selected without restarting automatic read.
  Search/editable fields, composers, and menus/dialogs do not change read status.
- **⌘⇧D — Send:** clicks the normal Send button only in the composer currently focused
  in its body, recipients, subject, or controls. It never guesses another draft, sends a
  minimized draft, or substitutes Send & archive.
- **⌘⇧O — Expand/collapse all:** toggles all messages in the open conversation
  through Gmail’s current **Expand all** or **Collapse all** button. Opening a
  conversation keeps Gmail’s normal default. Search/editable fields, composers,
  menus/dialogs, and selected conversation checkboxes block the action. Each press
  resolves the native control again; missing or ambiguous controls do nothing.
- **Z — Undo:** activates Gmail’s native Undo link for Move to menu actions,
  drag-to-label moves, label-click filing, archives, and Undo Send. If Gmail Pro Mode
  is still waiting for read confirmation before archiving, Z cancels that archive.
  Without a link, the original Z press reaches Gmail’s own Undo shortcut. Enable
  **Keyboard shortcuts** in Gmail settings for this path. Gmail owns restoration of the previous labels
  and Inbox state and decides which action remains undoable. Inside editable fields,
  composers, menus, and dialogs, Z stays native. ⌘Z retains normal text undo.
  Gmail Pro keeps no separate action history.
- **⇧⌘R — Reply All**, **⇧⌘F — Forward:** use the currently open
  conversation and preserve the existing floating-composer preferences. They do nothing
  while editing, in menus/dialogs, with selected conversation checkboxes, or without
  an available native action. Gmail owns recipients, quoted content, and draft creation.
- **⌘⇧P — Save thread as PDF** downloads the open conversation directly to
  **Downloads** by default, using Chrome’s configured download location. Gmail Pro
  builds the PDF locally from Gmail’s printable text, including
  collapsed replies, senders, dates, and attachment names when Gmail shows them.
  Chrome’s **Ask where to save each file** setting controls whether a save dialog appears.
  You can drag the PDF directly from Chrome’s Downloads tray into a site or app
  that accepts attachments.

⌘R keeps Chrome’s normal refresh behavior. Reply All replaces Chrome’s ⇧⌘R hard reload
shortcut inside Gmail while enabled, including while editing. Disable the Reply All
switch to restore hard reload. **⌘N remains Chrome’s New Window shortcut** because
Chrome does not deliver it to the page. Gmail’s native **C** opens a new message when
Gmail keyboard shortcuts are enabled; Gmail Pro does not change that setting.

Enabling ⌘⇧D replaces Gmail’s **Discard draft** shortcut. Even if Send is unavailable,
the enabled shortcut does nothing instead of discarding. Turning the switch off restores
Gmail’s native shortcut. Enabled combinations are reserved in the Gmail page, except
Z and Delete in the editing contexts above; Delete also stays native outside the
mailbox. Outside Gmail, Chrome and macOS retain their own shortcuts. Gmail’s native
**E** and **⌘Enter** remain available. These features are independent of Gmail Pro Mode
and apply only on Mac. Only Undo without a native link requires Gmail’s own
keyboard-shortcut preference to be on.

Gmail retains recipient validation, confirmation prompts it already requires, Undo,
Undo Send, and all send behavior. There is no deferred send, retry, recipient rewrite,
or send-time Auto BCC step. Holding a bridged shortcut triggers one action; release
and press again for another. Undo without a usable link follows Gmail’s native key
handling. Native controls are resolved afresh for every action.

See [keyboard shortcut QA](tests/keyboardShortcuts-QA.md) and
[compose shortcut QA](tests/composeShortcuts-QA.md) for compatibility and tests.

### Newest Email First

A bundled stylesheet loads early. Narrow MutationObservers validate the conversation
container and activate CSS ordering before the next paint. Lists containing only
message wrappers use `column-reverse`. A fallback preserves fixed controls' slots
when they are interleaved with messages. Turning the feature off restores the native
presentation.

Read status and expanded/collapsed state do not affect ordering. Revealing a
numbered group of older messages keeps the newest message first, including Gmail
summaries that omit `aria-expanded` until opened. Discovery waits
for Gmail's list role, heading metadata, and complete message wrappers, including
slow or staged reading-pane loads. Once validated, it returns to shallow watches
outside message bodies. Those watches also cover empty pane containers, so a cached
conversation cannot stop discovery of a newly opened or replacement pane. Each pane
must have its own completed heading metadata before ordering is applied.
Native tooltip headings and lists, including Gmail's hidden importance explanation,
are excluded from conversation identity. They cannot disable newest-first ordering
or substitute for the pane's actual subject when its metadata is still loading.
See [conversation ordering QA](tests/reverseThreads-QA.md) for the regression checks.

Temporary hiding, native layout changes, and cleared ordering markers are revalidated
when Gmail updates the list. Reopening a cached conversation or rendering a new reply
can therefore restore newest-first ordering without reloading Gmail. Active competing
layout styles are still left alone; ordering resumes when they are removed. Mailbox
row contents, message bodies, and compose editors are excluded from discovery watches.

Complete wrappers keep their sender details, attachments, message controls, and
inline composers. Message nodes are never moved or cloned; timestamps and server-side
conversation data are unchanged. No threads are prefetched, opened in the background,
or downloaded by the extension.

### Two-line message list

Under **Mail tools & advanced appearance → MESSAGE LIST**, enable **Two-line message list** and select
**Save preferences**. Sender and date appear on the first line; the actual subject
and right-aligned labels appear on the second. Known snippet elements are hidden visually,
with their DOM and preview data preserved. Long text truncates with an ellipsis.
Rows are approximately 56px tall, and Gmail continues to control unread weights,
selected backgrounds, stars, importance, attachment indicators and hover actions.

This is a CSS Grid presentation of Gmail's existing cells, not a replacement inbox.
No messages or cells are moved or cloned. The shared settings
adapter stores `gmailPro.v1.appleMailMessageListEnabled` in `chrome.storage.sync`.
Turning both list appearance modes off restores native dates and layout immediately,
without a Gmail refresh. Auto BCC and Newest Email First remain independent.

Both enhanced list modes keep conversation message counts in regular weight and
reserve space for them beside the participant names. Names truncate at the end.
Gmail retains its native participant order, sender nodes, hovercards and handlers.
Opening or closing a conversation does not reorder the names.

Both this option and Gmail Pro Mode display conversation dates as follows:

- Today: `Today, 1:31 PM`.
- Yesterday: `Yesterday, 1:31 PM`.
- Other dates: `Mon, 9/14/26, 1:31 PM`.

Dates use English weekday abbreviations, unpadded month/day, a two-digit year, and 12-hour
time without a leading hour zero. Today/yesterday follow the computer's local
calendar, including daylight-saving transitions. Normal dates use exact
`#9C9EA0` in light and dark themes; selected dates retain their existing contrasting
foreground. Long senders truncate while the full date remains right-aligned.
Opened-message timestamps are unchanged.

The controller parses the full English date already supplied in Gmail's tooltip.
Unknown formats or row structures keep Gmail's native date. An extension-owned
attribute supplies the visible date through CSS; original date nodes, tooltip and
accessible name remain intact. Disabling both modes removes that attribute and
reveals Gmail's latest text, including changes made while the feature was active.

Scoped grid observers process changed or added rows, while main-region discovery
handles Gmail navigation and replaced lists. No polling, layout measurements,
networking or per-row event handlers are added. A single timer refreshes dates at
local midnight; focus/visibility return also refreshes them after sleep. Observers,
retained row references and timers are released on disable/page exit. The standalone
option retains Gmail's other colors and fonts; Gmail Pro Mode supplies the separate
optional theme described above.

### Message-only Zoom

Under **READING**, turn on **Message-only zoom** and save preferences. While reading
an open conversation, use **Command +** (or **Command =**) to enlarge its content,
**Command −** to reduce it, and **Command 0** to reset to 100%. Supported levels are
**80%, 90%, 100%, 110%, 125%, 150%, 175%, and 200%**, clamped at either end.

Zoom is temporary for the current conversation. **Opening another conversation,
leaving it, refreshing Gmail, or disabling the feature resets it to 100%.** Expanding
another email within the same conversation keeps the current level, consistently
across all expanded bodies. Only the on/off preference is saved in `chrome.storage.sync`
(`gmailPro.v1.messageZoomEnabled`); the level is never stored or synchronized.

The feature applies layout-aware [CSS `zoom`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/zoom)
to `.ii > .a3s` message bodies inside expanded, identified message envelopes in the
conversation list under `role="main"`. It does not zoom the sender header, attachments,
reply controls, toolbar, message list, sidebar, or reading-pane container. Text reflows;
fixed-width tables or images that cannot fit scroll inside their message body instead
of expanding the pane. Nodes, links, images, message HTML, selection, and native
handlers are preserved. At 100% all native body styles are restored.

A capture-phase `keydown` handler checks `metaKey`, modern `key` values, cancelability,
visible conversation structure, and focus. It calls `preventDefault()` only for the
three recognized reading shortcuts; it does not stop propagation. Search, inputs,
editable controls, compose editors, extension controls, visible menus/dialogs,
ambiguous contexts, and pages with no open message retain their existing behavior.
No outgoing font formatting or compose visual zoom is implemented. With the switch
off, Gmail Pro installs no zoom keyboard handler.

The existing thread-discovery observer also reports conversation identity changes
for resetting zoom, independently of whether Newest Email First is enabled. There
is no second broad observer, polling, or observation within message bodies. CSS
covers message insertion/expansion. A one-shot document-start observer is used only
if `<html>` does not exist yet. Discovery watches disconnect once a supported thread is validated; idle pages do not run timers repeatedly.

Native macOS shortcuts were verified in Chrome **153.0.8010.48** on macOS **26.6.2**,
including the installed Gmail app window and full conversation view. Local reading
zoom kept Chrome page zoom at 100%; Inbox/search and feature-off cases retained
Chrome’s zoom. No extension-command fallback was needed. Browser menus, trackpad
zoom, other browsers, non-US keyboard layouts, competing extensions, and future
Gmail/Chrome changes are not covered by that guarantee. Existing browser zoom is
never forcibly reset. See [message zoom QA](tests/messageZoom-QA.md).

### Organize labels

Click the **↑↓ Organize labels** button immediately left of Gmail's Labels **+**,
or **Organize labels** in the extension popup. The sidebar must be expanded.
**Done** or **Escape** outside a native menu/editor exits editing. The organizer works even when **Custom label
order** is off.

- Drag a top-level label's handle to change its visual position, or focus the
  handle and press **↑ / ↓**. Each move saves and enables Custom label order.
  In Gmail Pro Mode with AI Inbox available, AI Inbox and Inbox also have
  reorder handles. Parent labels keep their descendants together; these mailbox
  rows cannot become label parents. Turning the switch off restores the default order; **Reset label order**
  clears only visual ranks.
- Drag a sublabel's handle onto another custom label to **Move under [parent]**.
  Dropping saves the real Gmail parent change through its native **Edit → Nest
  label under** dialog. Its name and descendants move together. Gmail owns the
  labels and message assignments; the resulting hierarchy applies in other clients.
  Sublabel order within the same parent stays native. Focus a sublabel handle
  and press **Enter** or **Space** for Gmail's accessible parent picker and Save/Cancel.
  Edge scrolling helps reach distant destinations.
- Click a sublabel's eye button, **Hide from sidebar — Gmail Pro**, to hide its
  branch here. While editing, **Show hidden sublabels** temporarily reveals these
  rows; click the crossed eye on the hidden branch to restore it. A descendant
  hidden by its parent must be restored through that parent. Expand collapsed
  parents first. This changes neither email label badges nor Gmail's own settings.

You can also open a sublabel's ordinary **three-dot menu → Hide from sidebar —
Gmail Pro** without entering the organizer. This separate action hides the same
branch and works with Custom label order off. Gmail's **In message list → Hide**
continues to control email badges. Existing badge-hiding choices are not converted
into sidebar hiding. In the organizer, reveal hidden rows and use the eye or their
menu's **Show in sidebar — Gmail Pro** to restore them. Descendants hidden with a
parent must be restored through that parent. The new menu action supports arrow
keys, End, Enter/Space, and Escape; other menu actions stay native.

Gmail's native **Hide / Show / Show if unread**, More, collapse controls, and
message-list settings retain their behavior. On the inspected Gmail interface,
top-level labels have native sidebar visibility settings; sublabel Show/Hide
controls message badges. Editing never opens More automatically. Visual ranks
apply within Gmail's existing visibility containers and preserve hidden entries.
Gmail Pro hiding stays active independently of Custom label order.

The existing controller uses reversible CSS order on original Gmail rows and
never moves, clones or replaces them. Gmail relies on that native DOM sequence.
Pointer Events are confined to extension handles; ordinary message dragging stays
native. Each top-level branch keeps consecutive visual positions. Idle observation
is confined to sidebar sections and their shallow ancestor chain; native editor
discovery uses bounded temporary watches. Moves are serialized, reject self,
descendant, unchanged-parent and name-collision destinations, and verify Gmail's
committed path before reporting success. Unknown controls or failed saves show
an actionable message without automatic retries. Exiting after Save still allows
verification and hidden-path migration to finish.

Identity is the decoded `#label/…` navigation path, checked against native menu
metadata and indentation. External renames are treated as new paths. Missing
ordering entries are retained for unseen labels. `gmailPro.v1.customLabelOrder`
and its existing enable switch remain shared across accounts in a Chrome profile.
The new `gmailPro.v1.sidebarHiddenSublabels` stores `{ account, path }` records only
for a verified Gmail account; another account's sidebar remains unaffected. After
a confirmed parent move, that account's hidden branch paths are migrated. Both
arrays have a 500-entry / 7,500-byte JSON bound and use the sole shared settings
adapter and Chrome Sync. Storage failures leave previous preferences unchanged;
if Gmail already saved, a partial-success message explains the visibility issue.
Outside editing, sidebar visibility confirmation and dismissible errors appear
beneath the Labels heading. A bounded menu-discovery watch associates the native
popup with its triggering label; only that open menu is watched afterward. Closing
or reusing the popup removes extension controls and temporary presentation styles.

Visual ordering and custom hiding affect Gmail Pro sidebars only. Screen readers
and Tab traversal retain Gmail's native DOM sequence. English desktop Gmail is
required for the native editor bridge; interface changes may require selector
updates. See [label organization QA](tests/labelOrder-QA.md).

## Privacy

- Mail features process Gmail page elements locally, including displayed message
  content, labels, account addresses, recipients and read status as needed.
- Gmail Pro does not send Gmail bodies, subjects, attachments, recipients, BCC
  settings, label names or Gmail account addresses to its billing service.
- There are no advertising trackers, behavioral analytics or remotely loaded code.
- The current free release makes no automatic subscription checks. Optional
  earlier-purchase management sends a saved license to our Netlify service and
  Stripe. No Gmail content is sent. New Checkout is blocked in this release.
- Existing mail tools interact with Gmail’s DOM. Optional label cleanup uses documented Google APIs in the background worker after a separate authorization. No feature intercepts Gmail network traffic or calls undocumented Gmail APIs.
- Preferences are stored through **`chrome.storage.sync`**. This includes the configured
  BCC addresses, feature toggles, theme/accent choices, custom-label navigation paths/order,
  and verified Gmail account addresses paired with hidden sublabel paths. Chrome can
  synchronize those preferences through Google's Chrome Sync service when enabled;
  this is not strictly device-only storage.
- Small boolean manual-layout markers use separate, hashed-account Sync
  keys so two tabs cannot overwrite each other's layout choices. They contain
  no message data or saved pane dimensions.
- License keys, purchase tokens and cached subscription status stay in trusted
  local extension storage, outside Chrome Sync and Gmail content-script access.
- Netlify hosts the website and service, processes routine security/request logs,
  and stores submitted support forms. Do not include mailbox content or secrets
  in support requests. The public [privacy policy](https://gmail-pro.netlify.app/privacy)
  describes these services and deletion requests.
- Gmail may save recipient changes as part of its normal draft behavior. If you send
  a message, the configured BCC recipient receives a copy through Gmail.

No user preferences, mailbox data, browser profiles, or credentials belong in this
repository. Documentation and fixtures use synthetic examples only.

## Permissions

| Capability | Purpose |
| --- | --- |
| `storage` | Save preferences, private local activation and cached subscription status. |
| `scripting` | Activate the bundled extension in already-open Gmail inboxes after agreement or an update with valid consent. |
| Host permission and content-script match: `https://mail.google.com/*` | Run only on Gmail over HTTPS, in the top-level frame. |
| Host permission: `https://gmail-pro.netlify.app/*` | Allow optional earlier-purchase verification/recovery and Stripe customer-portal sessions. Free access makes no subscription check; new Checkout is blocked. No Gmail content is sent. |

The background worker handles consent, settings, mailbox activation and optional
earlier-purchase management. The current manifest requests no Google identity,
Gmail API, browsing history or all-sites permissions. Extension pages use
bundled code and can connect only to the dedicated billing host.

## Free access and release builds

All features are **free for now**. No payment details, subscription, license or
trial countdown are required. Planned monthly US$0.99 / annual US$10 pricing is
crossed out on the website and is not an active offer. Future paid access would
require separately disclosed terms and affirmative purchase authorization.

`shared/billing-config.js` sets `free:true` and `required:false` in both the
canonical checkout and the store package. Packaging strips unrelated files but
preserves public free access. The same setting hard-blocks new server Checkout,
even if the paid launch environment flag is accidentally enabled. Keep
`GMAIL_PRO_LAUNCH_ENABLED=false`. Existing-purchase management remains available.

The adult/guardian Terms and Privacy agreement remains required before mail
features start. See [release setup and acceptance](release/README.md).

## Clean reading pane and persistent message actions

Gmail Pro Mode streamlines Gmail's message-reading interface by reducing
Gmail-specific chrome while preserving the original email content. It uses a
compact subject/sender header, a 28px avatar, tighter metadata spacing, and a 16px
outer gutter instead of Gmail's 72px avatar column alongside the whole message.
The Gmail-owned body wrapper adds 16px of readable inner padding and horizontal
scrolling for wide content. Received HTML, fonts, colors, links, tables, images,
signatures, quotes, attachments and outgoing editor formatting are not rewritten.
White documents remain white; simple messages retain a safe readable document
canvas rather than risking black text on dark chrome. Security/external warnings
and Gmail's Details control remain available. The reading summary card and
suggested-reply toolbar are hidden only in Gmail Pro Mode.

Reply, Reply All, Forward, and supported reaction actions are available in the
main toolbar while a message is selected. The compact icon group has accessible
names, tooltips, native button keyboard activation, and a CSS divider. It is
inserted before Gmail's More group, after the existing Labels/third-party hook
group in the inspected layout. No phishing-extension class name is required; the
same insertion point works when that extension is absent.

The new controls **delegate to Gmail's current native footer controls**. They do
not move native nodes, build drafts, derive recipients, send mail, call Gmail APIs,
or use network endpoints. Available/disabled native actions determine what is
shown. Every activation resolves the visible thread and native control again;
there is no captured message-action handler or selected-message store. Shift and
other activation modifiers are forwarded to Gmail. The independent floating-composer preferences also apply to these native delegated actions.

Target semantics deliberately match Gmail's native bottom action bar. Newest Email
First changes visual order only and therefore does not retarget replies. Expanding
an older message does not independently make it the thread footer's reply target;
use that message's retained native header/menu for an explicit reply to it. If
Gmail itself retargets/replaces the footer, the top controls follow immediately.

The original bottom bar is hidden only after recognized native actions have a
visible, fitting top replacement. Missing/ambiguous controls, a missing toolbar,
unrecognized actions, or insufficient toolbar space retain the native footer.
Composer controls and editors are never hidden by that replacement. Turning Apple
Mail Mode OFF removes the group, divider, temporary markers and observation,
restoring native reading chrome and bottom actions.

`content/readingPane.js` shares `reverseThreads`' existing conversation discovery.
One additional narrow observer watches reading chrome, toolbar controls and their
ancestor spine, excluding received-message documents and compose editors. There
is no new document-wide observer, polling, telemetry, or persisted message data.
Selectors are centralized in `content/gmailSelectors.js`; presentation selectors
are documented in `content/appleMail.css`. This targets current English desktop
Gmail: `.iY`, `[gh="tm"] [gh="mtb"]`, the accessible More control, and native
`.amn` action links (`.bkI/.bkH/.bkG`) plus the accessible reaction button. Gmail
DOM changes or another extension moving those controls may disable only this
bridge; native actions remain the fallback. See [reading-pane QA](tests/readingPane-QA.md).

## Development

### Automatic page changes

Enable **Automatic page changes** in Gmail Pro and save preferences. With Gmail Pro Mode and Gmail’s reading pane on the right, reaching either end of a supported
single conversation list shows a small paging prompt. Keep scrolling in that
direction for about three-quarters of a second to fill the indicator and change
pages, or click its **Next page / Previous page** button. Stop scrolling to stay
and read; reaching the edge or waiting there never changes pages by itself.
This also works backward from a short final page. Forward paging lands at the top;
backward paging lands at the bottom
so scrolling can continue in the same direction. Gmail’s page arrows remain native
and work in both directions, with larger click targets and loading feedback;
manual clicks take priority over automatic paging.
Inbox, labels, search, Spam, and Trash use the same native paging mechanism.

The feature defaults on. It pauses while conversations are selected, a composer
is open, a menu/dialog is open, or the tab is hidden. Scrolling the reading pane,
startup, and layout changes never load a page. Only one page can load at a time;
unknown layouts or a failed load leave Gmail’s native controls available. There
are no retained/cloned conversations, API requests, new permissions, or stored mail.

The earlier row-retention experiment has been removed. Its first live test showed
Gmail replacing the container holding old rows; the user chose automatic page
changes instead. See [paging QA](tests/autoPaging-QA.md).

### Validation

Use Node.js 22 or newer for the release tooling and billing tests:

```sh
npm ci
npm test
```

This checks the manifest, referenced assets, icon dimensions, JavaScript syntax,
permissions, settings/lifecycle behavior, and mocked billing/security scenarios.
`node scripts/validate.cjs` also runs the local extension checks independently.
Mocked tests do not replace Stripe sandbox acceptance.

For real-Chrome synthetic DOM tests, run the local development server with Python 3:

```sh
python3 scripts/serve-tests.py
```

Open these pages in Chrome:

- `http://127.0.0.1:8765/tests/autoBcc.html`
- `http://127.0.0.1:8765/tests/reverseThreads.html`
- `http://127.0.0.1:8765/tests/popup.html`
- `http://127.0.0.1:8765/tests/autoPaging.html`
- `http://127.0.0.1:8765/tests/messageList.html`
- `http://127.0.0.1:8765/tests/labelOrder.html`
- `http://127.0.0.1:8765/tests/messageZoom.html`
- `http://127.0.0.1:8765/tests/appleMail.html`
- `http://127.0.0.1:8765/tests/readingPane.html`
- `http://127.0.0.1:8765/tests/autoRead.html`
- `http://127.0.0.1:8765/tests/archiveRead.html`
- `http://127.0.0.1:8765/tests/headerLayout.html`
- `http://127.0.0.1:8765/tests/headerReadingPane.html`
- `http://127.0.0.1:8765/tests/workspaceLayout.html`
- `http://127.0.0.1:8765/tests/floatingCompose.html`
- `http://127.0.0.1:8765/tests/keyboardShortcuts.html`

Repeat Auto BCC, reverseThreads, messageZoom, and labelOrder with `?appearance=1`
to run the same regressions with Gmail Pro Mode active.

The fixtures use synthetic messages and addresses; they cannot send email. The popup
fixture serves the actual popup with a test-only Chrome storage adapter. This server
binds only to the loopback interface, disables caching for source edits, and is never
part of the installed extension. Stop it with Ctrl+C after testing.

The regression suites cover duplicate prevention, manual removal, simultaneous
drafts, settings races, focus, SPA navigation, first-frame ordering, collapsed groups,
attachments, restoration, and observer cleanup, including threads with 500 synthetic
messages. Passing fixtures is not a guarantee of compatibility with every Gmail UI.
The message-list suite checks narrow/wide layouts, native state, labels, ellipsis,
hover spacing, handlers, SPA replacement, restoration and CSS boundaries. Auto BCC
and thread-ordering fixtures also run with the message-list feature enabled.
See the [recorded message-list QA](tests/messageList-QA.md) for live coverage and
the checks intentionally limited to synthetic data.

### Structure and maintenance

- `content/appearance.js`: root appearance lifecycle and optional system-theme listener.
- `content/headerLayout.js`: reversible toolbar search, header collapse, and responsive layout.
- `content/readingPane.js`: native message-action bridge and narrow reading-chrome lifecycle.
- `content/appleMail.css`: gated native chrome, sidebar and message state presentation.
- `shared/theme.css`: shared light/dark tokens, palette and contrast variants.
- `content/autoBcc.js`: per-composition detection, insertion, and removal state.
- `content/reverseThreads.js` and `.css`: shared conversation discovery and reversible visual ordering.
- `content/messageZoom.js` and `.css`: scoped reading magnification, shortcut guards, and per-conversation reset.
- `content/messageList.js` and `.css`: scoped two-line layout and reversible conversation dates.
- `content/labelOrder.js` and `.css`: visual label ordering, native parent moves,
  account-scoped sidebar hiding, and organizer controls.
- `content/gmailSelectors.js`: centralized JavaScript selectors; points to the
  message-list selector contract in `content/messageList.css`.
- `content/content.js`: one settings subscription and shared lifecycle, started early.
- `content/autoBccStart.js`: preserves Auto BCC's `document_idle` startup.
- `shared/settings.js`: the sole preference adapter; no parallel preference store.
- `shared/debug.js`: allowlisted lifecycle logging, off by default.
- `popup/`: settings UI; `tests/`: synthetic regression fixtures.

Keep changes focused, observers narrow, and operations idempotent. Run all suites
before contributing. Never commit real Gmail captures, addresses, message content,
cookies, credentials, or browser profiles. Use disposable drafts for live testing,
verify recipients yourself, and **never send test mail**. Debug logs must contain
only lifecycle codes; restore `DEBUG = false` before committing.

## Gmail DOM compatibility and known limitations

Gmail's DOM is not a public API. The current implementation targets the English
desktop interface. Composition and conversation discovery rely on accessibility
attributes and structural relationships. Unknown recipient labels or ambiguous
conversation layouts fail closed rather than guessing.

Composition discovery uses addressing forms, `composeid` markers, labeled recipient
comboboxes, and recipient chips. Conversation discovery uses the thread heading,
a nearby message list, and complete message envelopes. Collapsed message slots must
retain the structural attributes shared with their neighboring messages. Header and
thread toolbar elements must remain outside the message list. Recheck these assumptions
when Gmail changes.

The message list uses a structural CSS gate: a table with `role="grid"` inside
`role="main"`, native rows/cells, a checkbox, a subject link containing
`data-thread-id`, a sender cell and a timestamp with a title. Opened message bodies
are excluded. Gmail does not expose semantic roles for subject, snippet or labels,
so the scoped stylesheet also depends on documented presentation hooks: `.yX/.yW`
(senders), `.xS/.xT/.y6/.bog` (subject), `.y2` (snippet), `.yi` (labels), `.yf`
(indicators), `.byZ` (extra metadata), `.xW` (date) and the native toolbar role.
These hooks are centralized in that stylesheet, never scattered across scripts.
Recheck them when Gmail changes. If the structural gate no longer matches, the row
keeps Gmail's normal layout. Unknown snippet markup is retained rather than parsed.

Custom-label selectors in `gmailSelectors.js` validate `[gh="cl"] > .TK`, flat
`.aim` rows, `.TN` indentation, label navigation links and matching menu metadata.
System-folder containers are excluded. The sidebar section is observed for relevant
structural changes; ancestors have shallow child-list watches to detect replacement.
A temporary document subtree observer supports initial shell loading for up to ten
seconds, then disconnects; navigation can rediscover a late shell. No continuous
polling runs, unread text changes do not reconcile ordering, and own style/control
writes occur with observation disconnected. See [label-order QA](tests/labelOrder-QA.md).

Additional limits:

- Auto BCC is a convenience, not a send-time guarantee. Check BCC before sending a
  message that requires a copy. Incomplete layouts, rapid focus changes, and late
  Gmail rendering can prevent insertion. An isolated first-reply miss during live
  testing was not reproducible and remains a hardening concern.
- Removal decisions are in memory per composition, not shared across refreshed pages,
  reopened drafts, or Gmail tabs. Preferences apply across Gmail accounts in one
  Chrome profile.
- Thread ordering assumes Gmail's native message sequence is chronological. No
  localized timestamp parsing or message-ID decoding is used.
- CSS changes visual order only. Screen-reader and sequential keyboard order retain
  Gmail's native DOM order. Focus and scroll positions are not forcibly changed.
- Early rendering before asynchronous preferences are available is not guaranteed
  to be flash-free. Unavailable storage leaves Gmail's normal behavior in place.
- Other recipient or thread-ordering extensions may conflict. Existing competing
  layout styles are left alone. Full-thread view, attachment interactions, keyboard
  shortcuts, and assistive technology deserve additional live QA.
- The two-line stylesheet uses CSS `@scope` (Chrome 118+); older browsers retain
  native rows. It targets desktop message tables, not mobile/basic HTML Gmail.
- Gmail still abbreviates conversation participants and labels in its own DOM;
  the extension does not reconstruct full names. Long label groups share at most
  45% of the second line and retain native tooltips. Native attachment previews or
  additional metadata may make a row taller than 56px.
- CSS preserves DOM/focus order and event handlers, but this is not a complete
  screen-reader certification. Gmail redesigns and competing layout extensions
  can require selector updates.

## License and affiliation

Released under the [MIT License](LICENSE).

Gmail Pro is an independent project and is not affiliated with, endorsed by, or
sponsored by Apple or Google. Gmail is a trademark of Google LLC; macOS is a trademark of Apple Inc.


### Label cleanup reminders

Three independent 3-, 6-, and 12-month switches default on. The Google connection is optional and used only for label cleanup reminders; every other Gmail Pro feature works without it. Authorization starts only when the user clicks **Connect Google for reminders**. After connecting Google, existing label dates are checked retroactively and a small monochrome zz control opens Hide label / Dismiss. Checks use the newest email date, not the date a label was applied. Parent recency includes every descendant at any nesting depth. Only empty leaves receive immediate suggestions. Unknown or failed descendants prevent an inactive-parent suggestion.

Supported custom labels and native Inbox, Sent, Drafts, Starred, Important, Spam, Trash, category rows and supported All Mail/Snoozed/Scheduled views can be hidden only in Gmail Pro’s sidebar. Unknown/virtual destinations such as AI Inbox are excluded. Organize labels → Show hidden labels restores them. Existing hidden-sublabel preferences are preserved. Native nodes, unread counts, ordering and message-label assignments are retained.

The worker uses one verified Google account per Chrome profile, newest-message queries (`maxResults=1`) and date-only metadata reads. Four concurrent requests maximum, 20-label resumable chunks, a shared cross-tab queue, bounded retries and 24-hour caching limit work. Failed label results retry after five minutes when Gmail is visible. No checks run in the scrolling/rendering path or with every reminder switched off. Only nearby sidebar rows receive controls, from cached results, in short animation-frame batches. Hide always verifies the selected branch again before saving. Hiding a parent hides every descendant; restoring the parent restores the branch, preserving any child that was separately hidden.

Recency and dismissals use trusted local storage, keyed by the verified account and stable label IDs. The three switches and existing hidden-label paths use the shared Sync settings adapter. No Google token or mail metadata reaches Netlify/Stripe. Clearing the connection clears the local reminder cache; native Gmail mail and label definitions are unchanged.

**Local setup is required:** see [Google OAuth setup](release/google-oauth-setup.md). No dummy OAuth client is shipped. The settings UI reports an unconfigured build until real public Chrome Extension client IDs are configured. Publish the new versioned privacy notice before distributing/enabling the updated consent version. This source change does not submit a store release or publish the website.

Focused checks: `node scripts/validate.cjs`, `node --test tests/labelReminders.test.cjs tests/consent.test.cjs`, and the label reminder/label organizer/popup/startup sidebar fixtures. The reminder fixture supports `?preview=light` and `?preview=dark`. Synthetic results do not establish live Google access or zero Gmail performance impact.
