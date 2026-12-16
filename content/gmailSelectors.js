(() => {
  "use strict";
  const app = (globalThis.GmailPro ??= {});
  if (app.selectors) return;

  // Verified with Gmail's English desktop UI, September 2026. No generated
  // classes for compose/thread discovery. The form owns addressing but NOT the editable message body.
  // Accessible names are localized; unknown layouts/locales fail closed.
  // Message-list layout hooks are documented in content/messageList.css.
  // messageList.js repeats its structural gate for local timestamp formatting.
  // Gmail Pro Mode chrome/state hooks live in appleMail.css; appearance.js
  // repeats the structural row gate solely for modifier-click selection.
  // .zE = native unread, .aps = open split-pane row, .TO.nZ = current mailbox.
  app.selectors = Object.freeze({
    // Label hooks verified against desktop Gmail, September 2026. gh=cl
    // excludes system folders. Gmail currently uses flat .aim siblings inside
    // .TK; require href + matching data-label-name + explicit indentation too.
    // Unknown structures fail closed. Never treat all sidebar links as labels.
    labelContainer: '[gh="cl"]',
    labelList: ':scope > .TK',
    labelRow: '.aim',
    labelLine: '.TN',
    labelLink: 'a[href*="#label/"]',
    labelMenu: '[data-label-name]:is([aria-haspopup="true"], [aria-haspopup="menu"])',
    labelSection: '[aria-labelledby]',
    labelCreate: '[role="button"][aria-label="Create new label"]',
    labelAccount: 'header[role="banner"] [aria-label^="Google Account:"]',
    labelNativeMenu: '[role="menu"].aka',
    labelEditor: '[role="alertdialog"], [role="dialog"]',
    labelExpand: '[role="link"][aria-label^="Expand label:"], [role="link"][title^="Expand label:"]',
    main: '[role="main"]',
    // Integrated Chat/Meet Gmail has a separate .WR application rail and a
    // mailbox .aBO owner. Its native Compose button omits the legacy gh=cm.
    // Verified in both desktop layouts, 2026-10-29. Never size the app rail as mailboxes.
    mailboxNavigation: ':is([role="navigation"]:not(:has(> .Xa > .V6[role="link"])), .aBO:has(> .aic > .z0 > .T-I-KE[role="button"]))',
    headerComposeSource: '[role="navigation"]:not(:has(> .Xa > .V6[role="link"])) > .aic > .z0 > [gh="cm"][role="button"], .aBO > .aic > .z0 > .T-I-KE[role="button"]',
    appRail: '[role="navigation"].WR:has(> .Xa > .V6[role="link"])',
    sidePanelToggle: '.bAw .brC-dA-I-Jw > [role="button"].brC-dA-I:is([aria-label="Show side panel"], [aria-label="Hide side panel"])',
    splitMenuButton: '[role="main"] [aria-label="Toggle split pane mode"] + .apG[role="button"][aria-haspopup="true"]',
    // Header/search ownership inspected in English desktop Gmail, 2026-09-21.
    // Use the actual HEADER: search suggestions also contain role=banner cells.
    headerBanner: 'header[role="banner"]',
    headerShell: '.w-asV',
    headerSearch: 'form[role="search"]',
    headerSearchInput: 'input[name="q"]',
    headerSearchClear: 'button[type="button"][aria-label="Clear search"]',
    headerToolbar: '[role="main"] [gh="tm"]',
    // Direct thread links put the native toolbar above the mail viewport.
    standaloneThreadMain: '.aeH + .AO > .Tm > .aeF > .nH > [role="main"]:has(> .nH.g.id > .iY)',
    standaloneThreadToolbar: ':scope > [gh="tm"]',
    standaloneThreadPager: ':scope > .adF',
    standaloneThreadBack: ':scope > .G-tF > .G-Ni > [role="button"][act="19"]',
    headerViewport: '.Tm',
    headerRightSplit: ':scope > .Nr.Nm',
    headerSuggestions: '.gssb_c',
    headerAdvancedPanel: '.ZF-Av:has(.ZF-zT)',
    // Native automatic paging: English desktop Gmail, September 2026.
    // Require right-pane geometry, one native grid, and one list pager.
    // English names supplement the relationship; they are not the sole gate.
    pagingList: '.Nu.tf',
    pagingReadingPane: '.Nu.S3',
    pagingGrid: 'table[role="grid"]',
    pagingRow: ':scope > tr[role="row"]',
    pagingIdentity: '[role="link"] [data-thread-id][data-legacy-thread-id]',
    pagingPager: '.Di',
    pagingRange: ':scope > [role="button"][aria-label="Show more messages"]',
    pagingRangeNumber: '.ts',
    pagingOlder: ':scope > [role="button"]:is([aria-label="Older"], [aria-label="Next results"])',
    pagingNewer: ':scope > [role="button"]:is([aria-label="Newer"], [aria-label="Previous results"])',
    form: 'form',
    // Native addressing form and action boundaries, English desktop Gmail.
    composeForm: 'form:has(input[name="composeid"])',
    composeExcluded: '.ii, .a3s, [contenteditable], input, textarea, select',
    composeAction: 'button, [role="button"], [role="link"], [role="menuitem"]',
    composeMarker: 'input[name="composeid"]',
    region: '[role="region"], [role="dialog"]',
    editor: '[contenteditable="true"]',
    recipientInput: 'input[role="combobox"][aria-label="To recipients" i], input[role="combobox"][aria-label="CC recipients" i], input[role="combobox"][aria-label="BCC recipients" i]',
    bccInput: 'input[role="combobox"][aria-label="BCC recipients" i]',
    recipientList: '[role="listbox"]',
    chip: '[role="option"][data-hovercard-id]',
    summaryRecipient: 'span[email], span[data-hovercard-id]',
    // Inline replies initially hide their addressing UI behind this focusable
    // summary. Require recipient metadata; never click a generic tabindex node.
    summary: '[tabindex]:not([role])',
    addBcc: '[role="link"][aria-label^="Add Bcc recipients"]',
    // Live Gmail: complete message envelopes, not the nested body divs. Older
    // grouped messages lose role/aria-expanded; revealing them restores role
    // without necessarily restoring aria-expanded. They keep the same
    // action attribute and one-div wrapper as their neighboring message slots.
    threadHeading: 'h2[data-thread-perm-id][data-legacy-thread-id]',
    // Native conversation-header toggle, English desktop Gmail, September 2026.
    threadToggle: '.bHJ :is(button, [role="button"]):is([aria-label="Expand all"], [aria-label="Collapse all"])',
    threadPrint: ':is(button, [role="button"]):is([aria-label="Print all"], [data-tooltip="Print all"])',
    threadList: '[role="list"]',
    threadMessage: '[data-message-id][data-legacy-message-id]',
    threadItem: 'div[role="listitem"][tabindex="-1"][jsaction]',
    threadPlaceholder: 'div[tabindex="-1"][jsaction]:not([role]):not([aria-expanded])',
    // Message zoom's CSS repeats this structural contract. .a3s is the read
    // body only; .ii excludes compose and the outer message/header/attachments.
    readingBody: '[role="list"] [role="listitem"][aria-expanded="true"] [data-message-id][data-legacy-message-id] .ii > .a3s',
    zoomExcluded: 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="search"], [role="searchbox"], [role="dialog"], [role="menu"], [data-gmail-pro-label-ui]',
    // Reading chrome / native thread-footer bridge, English desktop Gmail.
    // Structural/semantic guards accompany Gmail's presentation class hooks.
    readingShell: '.iY:has(h2[data-thread-perm-id][data-legacy-thread-id])',
    readingExcluded: '.ii, .a3s, [contenteditable], [role="dialog"], form',
    readingChrome: '.gE, .gA, .gB, .ip, .amr, .nr, .amn, .btDi4d',
    readingRecipients: '.gE .hb',
    nativeActionButton: 'button, [role="button"]',
    // Native Undo toast, verified in desktop Gmail. Send uses role=alert;
    // Archive/Move use role=link. Resolve the native ID within its structured
    // notification boundary. Gmail can park an idle notice offscreen with
    // its old link still attached.
    nativeUndo: '.b8[role="alert"]:not([style*="-10000"]) > .J-J5-Ji > .vh > .aT > .bAo > [id="link_undo"]',
    nativeNotice: '.b8[role="alert"]',
    nativeNoticeMessage: ':scope > .J-J5-Ji > .vh:not(.inboxsdk__butterbar) > .aT > .bAq',
    // An ordinary reading region can hold focus. A compose region owns its keys.
    shortcutArchiveExcluded: 'input, textarea, select, [contenteditable], [role="textbox"], [role="combobox"], [role="search"], [role="searchbox"], [role="region"]:has(form input[name="composeid"]):not(:has([role="main"])), [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-gmail-pro-label-ui]',
    primaryToolbar: '[gh="tm"] [gh="mtb"]',
    // Automatic read uses the opened native split-pane row and both IDs;
    // never infer a conversation from its subject, focus, or checkbox alone.
    readingRow: '[role="main"] .Nu.tf table[role="grid"] > tbody > tr[role="row"]:has(> td > [role="checkbox"]):has(> td[role="gridcell"] [role="link"] [data-thread-id][data-legacy-thread-id]):not([data-message-id] *)',
    nativeThreadLabels: '[role="main"] .Nu.S3 .apa > .apb, [role="main"] .a0V > h2[tabindex="-1"], .biW > .Th > .T-I .Bn, .Aitr4c, .b8[role="alert"] > .J-J5-Ji > .vh:not(.inboxsdk__butterbar) > .aT > .bAq',
    archive: 'button[aria-label="Archive"], [role="button"][aria-label="Archive"]',
    markRead: '[role="button"][aria-label="Mark as read"], button[aria-label="Mark as read"]',
    markUnread: '[role="button"]:is([aria-label="Mark as unread"], [aria-label="Mark unread"]), button:is([aria-label="Mark as unread"], [aria-label="Mark unread"])',
    toolbarMore: '[role="button"][aria-label="More email options"]',
    nativeFooter: '.btDi4d .amn, .gA .amn',
    nativeReplyAll: '.ams.bkI[role="link"]',
    nativeReply: '.ams.bkH[role="link"]',
    nativeForward: '.ams.bkG[role="link"]',
    nativeReaction: 'button[aria-label="Add reaction"], [role="button"][aria-label="Add reaction"]',
    threadRow: '[role="row"]',
    threadFixed: 'button, [role="button"], [role="toolbar"], [role="region"], h1, h2, h3'
  });

  app.standaloneThreadHeader = main => {
    const S = app.selectors;
    if (!main?.matches(S.standaloneThreadMain) || main.closest(S.readingExcluded)) return null;
    return main.closest(S.headerViewport).parentElement.previousElementSibling;
  };

  // A detached recipient preview can appear directly under body while dragging.
  // Never skip a mixed batch, a dialog closing, or a replacement mail pane.
  app.isRecipientOverlayMutation = record => {
    if (record.type !== 'childList' || record.target !== document.body) return false;
    const { chip, recipientList, main } = app.selectors;
    return [...record.addedNodes, ...record.removedNodes].every(node =>
      node.nodeType === 1 && (node.matches(chip) || (node.matches(recipientList) && node.querySelector(chip))) &&
      !node.querySelector(main));
  };

  // Gmail sets/restores the document cursor when native message dragging
  // starts/ends. That inherited paint change cannot change our chrome layout.
  // Callers must request attributeOldValue; keep every other style declaration
  // (including priorities) so visibility, geometry and account UI still update.
  app.isNativeCursorMutation = record => {
    if (record.type !== 'attributes' || record.attributeName !== 'style' ||
        (record.target !== document.body && record.target !== document.documentElement)) return false;
    const before = document.createElement('span').style, after = document.createElement('span').style;
    before.cssText = record.oldValue || '';
    after.cssText = record.target.getAttribute('style') || '';
    before.removeProperty('cursor'); after.removeProperty('cursor');
    return before.cssText === after.cssText;
  };
})();
