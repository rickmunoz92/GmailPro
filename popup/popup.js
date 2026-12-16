(() => {
  "use strict";

  const app = globalThis.GmailPro;
  if (app.popupInitialized) return;
  app.popupInitialized = true;

  const form = document.getElementById("settings-form");
  const fields = document.getElementById("settings-fields");
  const address = document.getElementById("bcc-address");
  if (location.hash === "#bcc-address") {
    history.replaceState({ ...history.state, openBcc: true }, "", location.pathname + location.search);
    // Chrome retains the original sender URL for messages from this context.
    // Reload once so the existing worker checks see the canonical settings URL.
    location.reload();
    return;
  }
  const openBcc = history.state?.openBcc === true;
  const addressEditor = document.getElementById("bcc-address-editor");
  const addressSummary = document.getElementById("bcc-address-summary");
  const openBccInTab = document.getElementById("open-bcc-in-tab");
  openBccInTab.hidden = openBcc;
  const error = document.getElementById("address-error");
  const status = document.getElementById("save-status");
  const saveButton = document.getElementById("save-button");
  const retryButton = document.getElementById("retry-button");
  const appearanceNames = new Set(["appleMailModeEnabled", "appearanceTheme", "accentColor"]);
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const controls = {
    appleMailModeEnabled: document.getElementById("apple-mail-mode"),
    appearanceTheme: document.getElementById("appearance-theme"),
    accentColor: document.getElementById("accent-color"),
    floatingReplyEnabled: document.getElementById("floating-reply"),
    floatingReplyAllEnabled: document.getElementById("floating-reply-all"),
    floatingForwardEnabled: document.getElementById("floating-forward"),
    archiveShortcutEnabled: document.getElementById("archive-shortcut"),
    deleteShortcutEnabled: document.getElementById("delete-shortcut"),
    readShortcutEnabled: document.getElementById("read-shortcut"),
    expandShortcutEnabled: document.getElementById("expand-shortcut"),
    sendShortcutEnabled: document.getElementById("send-shortcut"),
    undoShortcutEnabled: document.getElementById("undo-shortcut"),
    replyAllShortcutEnabled: document.getElementById("reply-all-shortcut"),
    forwardShortcutEnabled: document.getElementById("forward-shortcut"),
    saveThreadPdfShortcutEnabled: document.getElementById("save-thread-pdf-shortcut"),
    autoBccEnabled: document.getElementById("auto-bcc"),
    bccAddress: address,
    newestEmailFirstEnabled: document.getElementById("newest-first"),
    appleMailMessageListEnabled: document.getElementById("apple-mail-list"),
    autoPagingEnabled: document.getElementById("auto-paging"),
    messageZoomEnabled: document.getElementById("message-zoom"),
    customLabelOrderEnabled: document.getElementById("custom-label-order"),
    labelReminder3MonthsEnabled: document.getElementById('label-reminder-3'),
    labelReminder6MonthsEnabled: document.getElementById('label-reminder-6'),
    labelReminder12MonthsEnabled: document.getElementById('label-reminder-12')
  };
  let saved = { ...app.settings.defaults };
  let loadingChanges = {};
  let loaded = false;
  let saving = false;
  let accepted = false;
  let loadGeneration = 0;
  const dirty = new Set();

  if (!openBcc) {
    chrome.windows?.getCurrent({ windowTypes: ["normal", "popup", "app"] }).then(window => {
      if (window.type !== "app" || dirty.has("bccAddress") || dirty.has("autoBccEnabled") ||
          document.activeElement === address) return;
      // The installed web app can dismiss the action popup on paste.
      addressEditor.hidden = true;
      addressSummary.hidden = false;
      openBccInTab.classList.add("bcc-edit-link");
      renderBccTabLink();
    }).catch(() => {});
  }

  function values() {
    return {
      appleMailModeEnabled: controls.appleMailModeEnabled.checked,
      appearanceTheme: controls.appearanceTheme.value,
      accentColor: controls.accentColor.value,
      floatingReplyEnabled: controls.floatingReplyEnabled.checked,
      floatingReplyAllEnabled: controls.floatingReplyAllEnabled.checked,
      floatingForwardEnabled: controls.floatingForwardEnabled.checked,
      archiveShortcutEnabled: controls.archiveShortcutEnabled.checked,
      deleteShortcutEnabled: controls.deleteShortcutEnabled.checked,
      readShortcutEnabled: controls.readShortcutEnabled.checked,
      expandShortcutEnabled: controls.expandShortcutEnabled.checked,
      sendShortcutEnabled: controls.sendShortcutEnabled.checked,
      undoShortcutEnabled: controls.undoShortcutEnabled.checked,
      replyAllShortcutEnabled: controls.replyAllShortcutEnabled.checked,
      forwardShortcutEnabled: controls.forwardShortcutEnabled.checked,
      saveThreadPdfShortcutEnabled: controls.saveThreadPdfShortcutEnabled.checked,
      autoBccEnabled: controls.autoBccEnabled.checked,
      bccAddress: address.value.trim(),
      newestEmailFirstEnabled: controls.newestEmailFirstEnabled.checked,
      appleMailMessageListEnabled: controls.appleMailMessageListEnabled.checked,
      autoPagingEnabled: controls.autoPagingEnabled.checked,
      messageZoomEnabled: controls.messageZoomEnabled.checked,
      customLabelOrderEnabled: controls.customLabelOrderEnabled.checked,
      labelReminder3MonthsEnabled: controls.labelReminder3MonthsEnabled.checked,
      labelReminder6MonthsEnabled: controls.labelReminder6MonthsEnabled.checked,
      labelReminder12MonthsEnabled: controls.labelReminder12MonthsEnabled.checked
    };
  }

  function render(names = Object.keys(controls)) {
    for (const name of names) {
      if (!controls[name]) continue;
      if (controls[name].type !== "checkbox") controls[name].value = saved[name];
      else controls[name].checked = saved[name];
    }
    address.required = controls.autoBccEnabled.checked;
    renderBccTabLink();
    renderAppearance();
  }

  function renderBccTabLink() {
    if (addressSummary.hidden) return;
    const addresses = saved.bccAddress;
    const toggle = controls.autoBccEnabled;
    toggle.disabled = !addresses && !toggle.checked;
    addressSummary.textContent = addresses ? addresses.replaceAll(",", "\n") : "No addresses saved";
    openBccInTab.textContent = addresses ? "Edit BCC addresses" : "Add BCC addresses";
  }

  function renderAppearance() {
    document.documentElement.dataset.gpTheme = saved.appearanceTheme === "system"
      ? (systemTheme.matches ? "dark" : "light") : saved.appearanceTheme;
    document.documentElement.dataset.gpAccent = saved.accentColor;
  }
  renderAppearance();
  systemTheme.addEventListener("change", renderAppearance);

  function setStatus(message, state = "ready") {
    status.textContent = message;
    status.dataset.state = state;
  }

  function updateDirty() {
    dirty.clear();
    for (const [name, value] of Object.entries(values())) {
      if (value !== saved[name]) dirty.add(name);
    }
    saveButton.disabled = !accepted || !loaded || saving || dirty.size === 0;
  }

  function clearError() {
    error.hidden = true;
    error.textContent = "";
    address.removeAttribute("aria-invalid");
  }

  function validateBcc(current) {
    const addresses = app.settings.parseBccAddresses(current.bccAddress);
    if (addresses && (addresses.length || !current.autoBccEnabled)) return addresses.join(",");
    error.textContent = !addresses
      ? "Enter valid email addresses separated by commas with no spaces. Use up to 7,500 characters."
      : "Add at least one BCC address to turn on Auto BCC.";
    error.hidden = false;
    address.setAttribute("aria-invalid", "true");
    (addressEditor.hidden ? openBccInTab : address).focus();
    return null;
  }

  // Keep local edits when Chrome Sync changes another preference. Merge any
  // events received during the initial read, so an older read cannot win.
  const unsubscribe = app.settings.subscribe((patch) => {
    if (!accepted) return;
    if (!loaded) {
      Object.assign(loadingChanges, patch);
      return;
    }
    Object.assign(saved, patch);
    render(Object.keys(patch).filter((name) => !dirty.has(name)));
    updateDirty();
    if (!saving) setStatus(dirty.size ? "Unsaved preferences" : "Preferences up to date");
  });

  async function load() {
    if (!accepted) return;
    const generation = ++loadGeneration;
    retryButton.hidden = true;
    saveButton.hidden = false;
    setStatus("Loading preferences…");
    try {
      const settings = await app.settings.load();
      if (!accepted || generation !== loadGeneration) return;
      saved = { ...settings, ...loadingChanges };
      loadingChanges = {};
      render();
      loaded = true;
      fields.disabled = !accepted;
      if (openBcc) {
        address.closest("details").open = true;
        address.focus();
      }
      updateDirty();
      setStatus("Preferences ready");
    } catch {
      if (!accepted || generation !== loadGeneration) return;
      app.debug.log("settings-load-failed");
      setStatus("Couldn’t load preferences.", "error");
      saveButton.hidden = true;
      retryButton.hidden = false;
    }
  }

  form.addEventListener("input", () => {
    clearError();
    address.required = controls.autoBccEnabled.checked;
    updateDirty();
    setStatus(dirty.size ? "Unsaved preferences" : "Preferences up to date");
  });

  address.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });

  address.addEventListener("paste", (event) => {
    const plain = event.clipboardData?.getData("text/plain");
    if (!plain) return;
    const trimmed = plain.trim();
    // Unwrap a single literal address. A mail link with parameters or escapes
    // needs to be reviewed as entered because it can describe different recipients.
    const addressLink = /^mailto:([^?#%,]+)$/i.exec(trimmed);
    const text = addressLink && app.settings.isValidEmail(addressLink[1]) ? addressLink[1] : trimmed;
    if (text === plain) return;
    const { value, selectionStart, selectionEnd } = address;
    const next = value.slice(0, selectionStart) + text + value.slice(selectionEnd);
    if (!text || !app.settings.parseBccAddresses(next)?.length) return;
    event.preventDefault();
    address.setRangeText(text, selectionStart, selectionEnd, "end");
    address.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste", data: text }));
  });

  // Immediate writes use the existing adapter, one setting at a time. Unrelated
  // unsaved tools (including an invalid BCC edit) never block appearance changes.
  for (const name of appearanceNames) controls[name].addEventListener("change", async () => {
    if (!accepted || !loaded || saving) return;
    const patch = { [name]: values()[name] };
    saving = true;
    fields.disabled = true;
    updateDirty();
    try {
      await app.settings.save(patch);
      Object.assign(saved, patch);
      render([name]);
      setStatus("Appearance saved");
    } catch {
      render([name]);
      setStatus("Couldn’t save appearance. Please try again.", "error");
    } finally {
      saving = false;
      fields.disabled = !accepted;
      updateDirty();
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!accepted || !loaded || saving || dirty.size === 0) return;
    clearError();
    const current = values();
    current.bccAddress = validateBcc(current);
    if (current.bccAddress === null) return;
    const patch = Object.fromEntries([...dirty].map((name) => [name, current[name]]));
    saving = true;
    fields.disabled = true;
    updateDirty();
    saveButton.textContent = "Saving…";
    setStatus("Saving preferences…");
    try {
      await app.settings.save(patch);
      Object.assign(saved, patch);
      render();
      setStatus("Preferences saved");
    } catch {
      app.debug.log("settings-save-failed");
      setStatus("Couldn’t save. Please try again.", "error");
    } finally {
      saving = false;
      fields.disabled = !accepted;
      saveButton.textContent = "Save preferences";
      updateDirty();
    }
  });

  document.getElementById("edit-label-order").addEventListener("click", async () => {
    if (!accepted || !loaded || saving) return;
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const response = await chrome.tabs.sendMessage(tab.id, { type: "gmail-pro-edit-label-order" });
      if (!response?.ok) throw new Error();
      window.close();
    } catch {
      setStatus("Open Gmail with its sidebar expanded, refresh it, then try again.", "error");
    }
  });
  document.getElementById("reset-label-order").addEventListener("click", async () => {
    if (!accepted || !loaded || saving) return;
    saving = true;
    fields.disabled = true;
    updateDirty();
    try {
      await app.settings.save({ customLabelOrder: [] });
      saved.customLabelOrder = [];
      setStatus("Label order reset to Gmail’s order.");
    } catch {
      setStatus("Couldn’t reset label order. Please try again.", "error");
    } finally {
      saving = false;
      fields.disabled = !accepted;
      updateDirty();
    }
  });

  retryButton.addEventListener("click", load);
  window.addEventListener("pagehide", () => {
    unsubscribe();
    systemTheme.removeEventListener("change", renderAppearance);
  }, { once: true });
  document.addEventListener('gmail-pro-consent-status', event => {
    const previous = accepted;
    accepted = event.detail?.accepted === true;
    form.hidden = !accepted;
    fields.disabled = !accepted || saving || !loaded;
    if (!accepted) { loadGeneration++; loaded = false; }
    else if (!previous) void load();
    updateDirty();
  });
})();
