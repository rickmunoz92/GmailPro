/* Real popup DOM + production settings/popup scripts; synthetic data only. */
(async () => {
  "use strict";
  const store = window.GmailProPopupTest;
  const reports = [];
  const result = document.createElement("pre");
  result.id = "results";
  document.body.append(result);
  const byId = id => document.getElementById(id);
  const form = byId("settings-form");
  const save = byId("save-button");
  const address = byId("bcc-address");
  const bcc = byId("auto-bcc");
  const messageList = byId("apple-mail-list");
  const reverse = byId("newest-first");
  const key = name => `gmailPro.v1.${name}`;
  const settle = () => new Promise(resolve => setTimeout(resolve, 20));
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const edit = (control, value) => {
    if (control.type === "checkbox") control.checked = value;
    else control.value = value;
    control.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const submit = async () => { form.requestSubmit(); await settle(); };
  async function test(name, run) {
    try { await run(); reports.push(`PASS ${name}`); }
    catch (error) { reports.push(`FAIL ${name}: ${error.message}`); }
    result.textContent = reports.join("\n");
  }
  await settle();
  await test("public free popup has no payment or license prompt before or after consent", async () => {
    assert(GmailProBillingConfig.free && !GmailProBillingConfig.required, 'public free configuration');
    assert(byId('subscription-status').textContent.includes('free for now'), 'free status');
    for (const id of ['subscription-purchase', 'subscription-pending', 'license-restore', 'subscription-manage', 'saved-license']) assert(byId(id).hidden, id + ' hidden without legacy purchase');
  });
  await test("first use requires explicit adult and terms agreement before showing settings", async () => {
    assert(!byId('consent-form').hidden && form.hidden && byId('settings-fields').disabled, 'features paused');
    assert(!store.agreement.accepted && !byId('accept-terms').disabled, 'agreement requires clicking the enabled button');
    assert(byId('consent-acknowledgment').textContent.includes('adult of legal contracting age'), 'adult or guardian attestation stays beside the button');
    const consent = byId('consent-form');
    for (const key of ['termsURL', 'privacyURL']) {
      assert(consent.querySelector(`[data-legal-link="${key}"]`).href === GmailProLegal[key], 'versioned ' + key);
    }
    const button = byId('accept-terms');
    for (const mode of ['light', 'dark']) {
      document.documentElement.dataset.gpTheme = mode;
      for (const accent of ['blue', 'green', 'purple', 'yellow']) {
        document.documentElement.dataset.gpAccent = accent;
        assert(getComputedStyle(button).backgroundColor === 'rgb(8, 100, 217)', 'agreement stays blue across themes');
      }
      button.disabled = true;
      assert(getComputedStyle(button).backgroundColor === 'rgb(189, 216, 255)', 'unavailable button stays a distinct pale blue');
      button.disabled = false;
    }
    byId('decline-consent').click();
    consent.requestSubmit(); await settle();
    assert(consent.hidden && form.hidden && !store.agreement.accepted && !store.opened.length, 'decline leaves Gmail paused');
    store.failConsentRead = true;
    byId('review-consent').click(); await settle();
    assert(consent.hidden && form.hidden && button.disabled && !store.opened.length, 'failed read offers retry without enabling');
    store.failConsentRead = false;
    byId('review-consent').click(); await settle();
    assert(!consent.hidden && !store.agreement.accepted, 'review does not accept');
  });
  await test("only confirmed agreement opens Gmail once, before settings", async () => {
    const consent = byId('consent-form');
    for (const failure of ['failConsentWrite', 'unconfirmed']) {
      store[failure] = true; consent.requestSubmit(); await settle();
      assert(form.hidden && !store.opened.length && byId('consent-status').textContent.includes('Could not save'), failure + ' stays paused');
      store[failure] = false;
    }
    consent.requestSubmit(); consent.requestSubmit(); await settle();
    assert(store.opened.length === 1 && store.opened[0].url === 'https://mail.google.com/mail/' &&
      store.opened[0].accepted && store.opened[0].settingsHidden, 'one Gmail tab after the save');
    assert(consent.hidden && !form.hidden && !byId('withdraw-consent').hidden, 'settings available if popup stays open');
    store.consentChanged(); await settle();
    assert(store.opened.length === 1, 'passive consent updates never navigate');
  });
  await test("initial storage error offers retry without enabling settings", async () => {
    assert(byId("settings-fields").disabled && !byId("retry-button").hidden, "retry state visible");
    assert(byId("save-status").dataset.state === "error", "error announced");
  });
  await test("retry loads safe defaults without writing preferences", async () => {
    store.failRead = false; byId("retry-button").click(); await settle();
    assert(!byId("settings-fields").disabled && save.disabled, "loaded and unchanged");
    assert(!bcc.checked && reverse.checked && messageList.checked && byId("apple-mail-mode").checked && byId("appearance-theme").value === "system" && address.value === "" && store.writes === 0, "safe defaults");
    assert(store.listeners.size === 1, "one settings listener");
  });
  await test("settings sections are expanded by default", () => {
    assert([...form.querySelectorAll("details")].every(section => section.open), "all preference disclosures open");
    assert(byId("bcc-title").getClientRects().length > 0, "Auto BCC is visible without expanding a section");
  });
  if (new URLSearchParams(location.search).has("bccTab")) {
    await test("BCC tab opens under the canonical sender URL and focuses the field", () => {
      assert(!location.hash && history.state?.openBcc === true, "BCC section survives canonical navigation");
      assert(!form.hidden && !address.matches(":disabled") && document.activeElement === address, "settings are accessible with BCC focused");
      assert(byId("open-bcc-in-tab").hidden, "tab link is hidden in the BCC tab");
    });
  }
  if (new URLSearchParams(location.search).get("windowType") === "app") {
    await test("standalone Gmail opens a paste-ready editor and follows saved addresses", () => {
      const editLink = byId("open-bcc-in-tab");
      const summary = byId("bcc-address-summary");
      assert(byId("bcc-address-editor").hidden && !editLink.hidden, "standalone popup offers the tab editor");
      assert(summary.textContent === "No addresses saved" && editLink.textContent === "Add BCC addresses" && bcc.disabled,
        "empty list offers address setup first");
      const longAddress = "channel-" + "a".repeat(51) + "@forwarding.team.example.com";
      store.emit({ [key("bccAddress")]: "archive@example.com," + longAddress });
      assert(summary.textContent === "archive@example.com\n" + longAddress &&
        editLink.textContent === "Edit BCC addresses" && !bcc.disabled, "each saved address and the switch follow sync");
      assert(getComputedStyle(summary).whiteSpace === "pre-line" && summary.scrollWidth <= summary.clientWidth + 1,
        "long addresses wrap within the popup");
      store.emit({ [key("bccAddress")]: "" });
      assert(summary.textContent === "No addresses saved" && bcc.disabled, "empty synced list restores setup");
    });
  }
  await test("floating compose settings default on and save independently", async () => {
    for (const id of ["floating-reply", "floating-reply-all", "floating-forward"]) assert(byId(id).checked, "default on");
    edit(byId("floating-reply-all"), false); await submit();
    const saved = await GmailPro.settings.load();
    assert(saved.floatingReplyEnabled && !saved.floatingReplyAllEnabled && saved.floatingForwardEnabled, "independent save");
    store.writes = 0;
  });
  if (GmailPro.labelRecency.available) {
  await test('three label milestones default on, save independently, and follow sync without other edits', async () => {
    const three = byId('label-reminder-3'), six = byId('label-reminder-6'), twelve = byId('label-reminder-12');
    assert(three.checked && six.checked && twelve.checked, 'all milestones start on');
    edit(six, false); await submit();
    const prefs = await GmailPro.settings.load();
    assert(prefs.labelReminder3MonthsEnabled && !prefs.labelReminder6MonthsEnabled && prefs.labelReminder12MonthsEnabled, 'independent save');
    store.emit({ [key('labelReminder6MonthsEnabled')]: true }); assert(six.checked, 'synced milestone restored');
  });
  await test('Google connection is optional, scoped to reminders and never blocks other features', async () => {
    store.reminders = { configured: true, connected: false, enabled: true, results: [], pending: 0 };
    store.remindersChanged(); await settle();
    const hint = byId('label-reminders-connection').textContent;
    assert(hint.includes('Optional Google connection') && hint.includes('Every other Gmail Pro feature works without'), 'optional feature scope is explicit');
    assert(!store.connectionPermissionRequests && !store.reminderActions.includes('connect') && !store.reminderScans, 'no automatic Google permission or scan');
    assert(!byId('settings-fields').disabled && !byId('message-zoom').disabled && !byId('label-reminders-connect').disabled, 'features available while disconnected');
    byId('label-reminders-connect').click(); await settle();
    assert(store.connectionPermissionRequests === 1 && !store.reminderActions.includes('connect'), 'declining the optional permission does not authorize Google');
    assert(!byId('settings-fields').disabled && !byId('message-zoom').disabled && byId('label-reminders-status').textContent.includes('not granted'), 'other features remain usable after declining');
    store.reminders = { configured: false, connected: false, results: [], pending: 0 }; store.remindersChanged(); await settle();
  });
  const preview = new URLSearchParams(location.search);
  if (preview.get('preview') === 'label-cleanup') {
    store.reminders = { configured: true, connected: false, enabled: true, results: [], pending: 0 };
    store.remindersChanged();
    await GmailPro.settings.save({ appearanceTheme: preview.get('theme') === 'dark' ? 'dark' : 'light' });
    await settle(); result.textContent = 'Preview · optional connection for label reminders';
    byId('label-cleanup-title').closest('section').scrollIntoView({ block: 'start' }); return;
  }
  await test('Google connection setup is explicit and disabling during a scan cannot loop', async () => {
    assert(byId('label-reminders-connect').disabled && byId('label-reminders-status').textContent.includes('not configured'), 'no dummy OAuth connection');
    store.reminders = { configured: true, connected: true, enabled: true, account: 'fixture@example.test', pending: 10, total: 10 };
    store.remindersChanged(); await settle();
    store.disableRemindersDuringScan = true; byId('label-reminders-check').click(); await settle(); await settle();
    assert(store.reminderScans === 1 && byId('label-reminders-check').disabled, 'off response stops scan loop');
    store.disableRemindersDuringScan = false; store.reminders = { configured: false, connected: false, results: [], pending: 0 };
    store.remindersChanged(); await settle();
  });
  } else {
    await test('coming-soon reminders have no controls, permission request or worker traffic', async () => {
      const controls = byId('label-reminders-controls');
      assert(controls.hidden && controls.disabled && !controls.checkVisibility(), 'reminder controls are hidden and disabled');
      assert(byId('label-reminders-coming-soon').textContent.includes('Coming soon'), 'availability stated plainly');
      byId('label-reminders-connect').click(); byId('label-reminders-check').click(); await settle();
      assert(!store.reminderActions.length && !store.connectionPermissionRequests && !store.reminderScans, 'no hidden action can connect or scan');
      assert(!byId('settings-fields').disabled && !byId('message-zoom').disabled, 'other features stay usable');
    });
  }
  await test("keyboard shortcuts default on, save independently, and follow sync", async () => {
    const archive=byId("archive-shortcut"), send=byId("send-shortcut"), undo=byId("undo-shortcut");
    assert(archive.checked && send.checked && undo.checked, "default on");
    edit(archive, false); await submit();
    assert(!(await GmailPro.settings.load()).archiveShortcutEnabled && send.checked, "independent save");
    store.emit({[key("sendShortcutEnabled")]:false}); assert(!send.checked, "sync applied");
    assert(byId("send-shortcut-hint").textContent.includes("discard"), "native conflict explained");
    edit(undo, false); await submit();
    const saved=await GmailPro.settings.load();
    assert(!saved.undoShortcutEnabled && !saved.archiveShortcutEnabled && !saved.sendShortcutEnabled, "undo saves independently");
    store.emit({[key("undoShortcutEnabled")]:true}); assert(undo.checked, "undo sync applied");
    assert(byId("undo-shortcut-hint").textContent.includes("While editing"), "typing explained");
    assert(undo.getAttribute("aria-label") === "Z to undo", "plain Z shortcut named");
    assert(byId("undo-shortcut-hint").textContent.includes("enable Gmail keyboard shortcuts"), "native fallback prerequisite explained");
    store.writes=0;
  });
  await test("Delete shortcut defaults on, saves independently, and follows sync", async () => {
    const toggle=byId("delete-shortcut");assert(toggle.checked,"default on");
    edit(toggle,false);await submit();const saved=await GmailPro.settings.load();
    assert(!saved.deleteShortcutEnabled&&saved.undoShortcutEnabled,"independent save");
    store.emit({[key("deleteShortcutEnabled")]:true});assert(toggle.checked&&save.disabled,"sync applied");
    assert(byId("delete-shortcut-hint").textContent.includes("While typing"),"text editing explained");store.writes=0;
  });
  await test("Save thread PDF shortcut defaults on, saves independently, and follows sync", async () => {
    const toggle = byId("save-thread-pdf-shortcut");
    assert(toggle.checked, "default on");
    edit(toggle, false); await submit();
    const saved = await GmailPro.settings.load();
    assert(!saved.saveThreadPdfShortcutEnabled && saved.forwardShortcutEnabled, "independent save");
    store.emit({ [key("saveThreadPdfShortcutEnabled")]: true });
    assert(toggle.checked && save.disabled, "sync applied");
    store.writes = 0;
  });
  await test("read toggle shortcut defaults on, saves independently, and follows sync", async () => {
    const toggle=byId("read-shortcut");assert(toggle.checked,"default on");
    edit(toggle,false);await submit();const saved=await GmailPro.settings.load();
    assert(!saved.readShortcutEnabled&&saved.undoShortcutEnabled,"independent save");
    store.emit({[key("readShortcutEnabled")]:true});assert(toggle.checked&&save.disabled,"sync applied");
    store.writes=0;
  });
  await test("automatic paging defaults on, saves independently, and follows sync", async () => {
    const toggle = byId("auto-paging"); assert(toggle.checked, "default on");
    edit(toggle, false); await submit(); assert(!(await GmailPro.settings.load()).autoPagingEnabled, "saved");
    store.emit({ [key("autoPagingEnabled")]: true }); assert(toggle.checked && save.disabled, "sync applied");
    assert(byId("auto-paging-description").textContent.includes("replaces"), "page replacement explained"); store.writes = 0;
  });
  await test("expand shortcut defaults on, saves independently, and follows sync", async () => {
    const toggle=byId("expand-shortcut");assert(toggle.checked,"default on");
    edit(toggle,false);await submit();const saved=await GmailPro.settings.load();
    assert(!saved.expandShortcutEnabled&&saved.readShortcutEnabled,"independent save");
    store.emit({[key("expandShortcutEnabled")]:true});assert(toggle.checked&&save.disabled,"sync applied");
    assert(byId("expand-shortcut-hint").textContent.includes("normal default"),"opening behavior explained");store.writes=0;
  });
  await test("reply all and forward shortcuts default on and save independently", async () => {
    const all=byId("reply-all-shortcut"),forward=byId("forward-shortcut");
    assert(all.checked && forward.checked && !byId("reply-shortcut"),"defaults on; ordinary refresh has no override");
    edit(all,false);await submit();const saved=await GmailPro.settings.load();
    assert(!saved.replyAllShortcutEnabled && saved.forwardShortcutEnabled,"independent save");
    store.emit({[key("forwardShortcutEnabled")]:false});assert(!forward.checked && !all.checked,"sync applied independently");
    assert(byId("reply-shortcut-hint").textContent.includes("⌘R still refreshes"),"refresh behavior explained");store.writes=0;
  });
  await test("enabled Auto BCC requires an address", async () => {
    edit(bcc, true); await submit();
    assert(address.getAttribute("aria-invalid") === "true" && store.writes === 0, "missing address rejected");
  });
  await test("invalid address cannot be saved", async () => {
    edit(address, "invalid"); await submit();
    assert(address.getAttribute("aria-invalid") === "true" && store.writes === 0, "invalid address rejected");
  });
  await test("all features and a trimmed address save through the shared adapter", async () => {
    edit(address, " archive@example.com "); edit(reverse, true); edit(messageList, true); await submit();
    const saved = await GmailPro.settings.load();
    assert(saved.autoBccEnabled && saved.newestEmailFirstEnabled && saved.appleMailMessageListEnabled && saved.bccAddress === "archive@example.com", "stored values round trip");
    assert(save.disabled && byId("address-error").hidden, "saved state displayed");
  });
  await test("failed save preserves edits and allows retry", async () => {
    edit(address, "next@example.com"); store.failWrite = true; await submit();
    assert(address.value === "next@example.com" && !save.disabled && !byId("settings-fields").disabled, "edits retained");
    assert(store.values[key("bccAddress")] === "archive@example.com", "failed write does not persist");
  });
  await test("retry persists the edited address", async () => {
    store.failWrite = false; await submit();
    assert(store.values[key("bccAddress")] === "next@example.com" && save.disabled, "retry saved");
  });
  await test("multiple BCC addresses validate and save as one synced list", async () => {
    const before = store.writes;
    for (const invalid of ["archive@example.com, crm@example.com", "archive@example.com,",
      "archive@exam\nple.com,crm@example.com"]) {
      edit(address, invalid); await submit();
      assert(address.getAttribute("aria-invalid") === "true" && store.writes === before, "invalid list rejected as a whole");
      assert(store.values[key("bccAddress")] === "next@example.com", "prior address retained");
    }
    edit(address, "Archive@example.com,crm@example.com,archive@EXAMPLE.com"); await submit();
    assert(store.values[key("bccAddress")] === "Archive@example.com,crm@example.com", "canonical list saved");
    assert(address.value === "Archive@example.com,crm@example.com" && save.disabled, "canonical value displayed");
    store.emit({ [key("bccAddress")]: "sync1@example.com,sync2@example.com" });
    assert(address.value === "sync1@example.com,sync2@example.com" && save.disabled, "synced list displayed");
  });
  await test("paste keeps a long copied address intact in a comma-separated list", async () => {
    const alias = "channel+ea2e5f-12489a0e7351e1adc97896f2f94bb2cd38e431@team.slack.example";
    const paste = text => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", text);
      return address.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    };
    const prefix = "archive@example.com,";
    const suffix = ",backup@example.com";
    for (const copied of [" \n" + alias + "\n ", "mailto:" + alias]) {
      edit(address, prefix + "replace-me" + suffix);
      address.setSelectionRange(prefix.length, prefix.length + "replace-me".length);
      assert(!paste(copied), "wrapped paste handled");
      assert(address.value === prefix + alias + suffix && address.selectionStart === prefix.length + alias.length,
        "address, adjoining recipients, and caret preserved");
      assert(!save.disabled, "paste marks settings dirty");
    }
    assert(paste(alias) && paste("mailto:" + alias + "?bcc=other@example.com"), "plain and ambiguous clipboard text keep native paste");
    await submit();
    assert(store.values[key("bccAddress")] === prefix + alias + suffix, "pasted list saved exactly");
    const openInTab = byId("open-bcc-in-tab");
    assert(openInTab.target === "_blank" && new URL(openInTab.href).hash === "#bcc-address", "tab opens directly to BCC");
  });
  await test("incoming changes preserve unsaved local edits", async () => {
    edit(address, "draft@example.com");
    store.emit({ [key("newestEmailFirstEnabled")]: false, [key("bccAddress")]: "synced@example.com" });
    assert(!reverse.checked && address.value === "draft@example.com" && !save.disabled, "merge respects dirty input");
    await submit();
    assert(store.values[key("bccAddress")] === "draft@example.com" && !store.values[key("newestEmailFirstEnabled")], "only local edit saved");
  });
  await test("disabling Auto BCC allows an empty address", async () => {
    edit(bcc, false); edit(address, ""); await submit();
    assert(!store.values[key("autoBccEnabled")] && store.values[key("bccAddress")] === "", "disabled preferences persisted");
  });
  await test("message-list toggle saves independently and responds to sync", async () => {
    edit(messageList, false); await submit();
    assert(!store.values[key("appleMailMessageListEnabled")] && !store.values[key("autoBccEnabled")], "independent save");
    store.emit({ [key("appleMailMessageListEnabled")]: true });
    assert(messageList.checked && save.disabled, "sync renders new preference");
  });
  await test("label-order switch and reset are independent and sync-safe", async () => {
    edit(byId("custom-label-order"), false); await submit();
    edit(byId("custom-label-order"), true); await submit();
    assert(store.values[key("customLabelOrderEnabled")] === true, "label feature enabled");
    store.emit({ [key("customLabelOrder")]: ["label/B", "label/A"] });
    const hidden = [{ account: "one@example.test", path: "label/A/Child" }];
    store.emit({ [key("sidebarHiddenSublabels")]: hidden });
    assert(save.disabled, "order metadata does not become an input or dirty edit");
    byId("reset-label-order").click(); await settle();
    assert(store.values[key("customLabelOrder")].length === 0, "reset clears order only");
    assert(store.values[key("customLabelOrderEnabled")] === true, "reset keeps toggle");
    assert(JSON.stringify(store.values[key("sidebarHiddenSublabels")]) === JSON.stringify(hidden), "reset preserves hidden sublabels");
    store.failWrite = true; byId("reset-label-order").click(); await settle(); store.failWrite = false;
    assert(byId("save-status").dataset.state === "error" && !byId("settings-fields").disabled, "reset failure recoverable");
  });
  await test("organizer opens with visual ordering off through the existing Gmail entry point", async () => {
    edit(byId('custom-label-order'), false); await submit();
    let closed = 0, accept = true; const messages = [], previousClose = window.close;
    const writesBefore = store.writes;
    window.chrome.tabs = {
      async query() { return [{id:7}]; },
      async sendMessage(id, message) { messages.push({id,message}); return {ok:accept}; }
    };
    window.close = () => { closed++; };
    try {
      byId('edit-label-order').click(); await settle();
      assert(closed === 1 && messages[0].id === 7 && messages[0].message.type === 'gmail-pro-edit-label-order', 'existing entry point used');
      assert(store.writes === writesBefore && !store.values[key('customLabelOrderEnabled')], 'organizing alone leaves ordering off');
      accept = false; byId('edit-label-order').click(); await settle();
      assert(closed === 1 && byId('save-status').textContent.includes('Open Gmail'), 'unavailable sidebar gets an actionable message');
    } finally { window.close = previousClose; delete window.chrome.tabs; }
  });
  await test("message zoom toggle saves independently", async () => {
    edit(byId("message-zoom"), false); await submit();
    edit(byId("message-zoom"), true); await submit();
    assert(store.values[key("messageZoomEnabled")] === true, "zoom enabled");
    edit(byId("message-zoom"), false); await submit();
    assert(store.values[key("messageZoomEnabled")] === false, "zoom disabled");
    assert(!Object.hasOwn(store.values,key("messageZoom")), "temporary level never stored");
  });
  await test("appearance changes save immediately without saving an invalid BCC edit", async () => {
    edit(address, "invalid-unsaved");
    const mode = byId("apple-mail-mode"), theme = byId("appearance-theme"), accent = byId("accent-color");
    for (const [control, value, name] of [[mode, true, "appleMailModeEnabled"], [theme, "light", "appearanceTheme"], [accent, "yellow", "accentColor"]]) {
      edit(control, value); control.dispatchEvent(new Event("change", { bubbles: true })); await settle();
      assert(store.values[key(name)] === value, "appearance saved immediately");
      assert(address.value === "invalid-unsaved" && store.values[key("bccAddress")] === "", "BCC edit stays local");
    }
    assert(document.documentElement.dataset.gpTheme === "light" && document.documentElement.dataset.gpAccent === "yellow", "preview updated");
    store.failWrite = true; edit(accent, "purple"); accent.dispatchEvent(new Event("change", { bubbles: true })); await settle(); store.failWrite = false;
    assert(accent.value === "yellow" && byId("save-status").dataset.state === "error", "failure rolls back and announces");
    edit(address, "");
    store.emit({ [key("appearanceTheme")]: "system", [key("accentColor")]: "pink" });
    assert(theme.value === "system" && accent.value === "pink", "incoming sync updates appearance");
  });
  await test("withdrawing consent hides settings while keeping support and subscription help available", async () => {
    byId('withdraw-consent').click(); await settle();
    assert(form.hidden && byId('settings-fields').disabled && !byId('consent-form').hidden, 'paused and disabled');
    assert(!store.agreement.accepted && !byId('accept-terms').disabled, 'renewed acceptance requires another click');
    assert(byId('consent-status').textContent.includes('Free access requires no payment'), 'billing distinction explained');
    assert(document.querySelector('footer a[href$="/support"]'), 'support remains accessible');
    assert(document.querySelector('.subscription-card'), 'billing remains accessible');
  });
  await test("navigation failure keeps consent, settings and a direct Gmail link", async () => {
    store.failOpen = true;
    byId('consent-form').requestSubmit(); await settle();
    assert(store.agreement.accepted && !form.hidden && !byId('withdraw-consent').hidden, 'saved agreement preserved');
    assert(byId('consent-status').querySelector('a')?.href === 'https://mail.google.com/mail/', 'manual fallback');
  });
  await test("popup exit releases its storage subscription", async () => {
    window.dispatchEvent(new Event("pagehide"));
    assert(store.listeners.size === 0, "subscription removed");
  });
  const failures = reports.filter(line => line.startsWith("FAIL")).length;
  result.textContent = `${reports.join("\n")}\n\n${reports.length - failures}/${reports.length} checks passed.`;
  result.dataset.failures = String(failures);
})();
