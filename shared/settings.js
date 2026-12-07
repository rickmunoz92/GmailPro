(() => {
  "use strict";

  const app = (globalThis.GmailPro ??= {});
  if (app.settings) return;

  const defaults = Object.freeze({
    appleMailModeEnabled: true,
    headerCollapsed: true,
    leftRailCollapsed: true,
    rightRailCollapsed: true,
    appearanceTheme: "system",
    accentColor: "blue",
    floatingReplyEnabled: true,
    floatingReplyAllEnabled: true,
    floatingForwardEnabled: true,
    archiveShortcutEnabled: true,
    deleteShortcutEnabled: true,
    readShortcutEnabled: true,
    expandShortcutEnabled: true,
    sendShortcutEnabled: true,
    undoShortcutEnabled: true,
    replyAllShortcutEnabled: true,
    forwardShortcutEnabled: true,
    saveThreadPdfShortcutEnabled: true,
    autoBccEnabled: false,
    bccAddress: "",
    newestEmailFirstEnabled: true,
    appleMailMessageListEnabled: true,
    autoPagingEnabled: true,
    messageZoomEnabled: true,
    customLabelOrderEnabled: true,
    labelReminder3MonthsEnabled: true,
    labelReminder6MonthsEnabled: true,
    labelReminder12MonthsEnabled: true,
    customLabelOrder: Object.freeze([]),
    sidebarHiddenSublabels: Object.freeze([])
  });
  // Independent, versioned keys avoid overwriting unrelated preferences when
  // different extension contexts save changes. Same-key conflicts are last-write-wins.
  const keys = Object.freeze({
    appleMailModeEnabled: "gmailPro.v1.appleMailModeEnabled",
    headerCollapsed: "gmailPro.v1.headerCollapsed",
    leftRailCollapsed: "gmailPro.v1.leftRailCollapsed",
    rightRailCollapsed: "gmailPro.v1.rightRailCollapsed",
    appearanceTheme: "gmailPro.v1.appearanceTheme",
    accentColor: "gmailPro.v1.accentColor",
    floatingReplyEnabled: "gmailPro.v1.floatingReplyEnabled",
    floatingReplyAllEnabled: "gmailPro.v1.floatingReplyAllEnabled",
    floatingForwardEnabled: "gmailPro.v1.floatingForwardEnabled",
    archiveShortcutEnabled: "gmailPro.v1.archiveShortcutEnabled",
    deleteShortcutEnabled: "gmailPro.v1.deleteShortcutEnabled",
    readShortcutEnabled: "gmailPro.v1.readShortcutEnabled",
    expandShortcutEnabled: "gmailPro.v1.expandShortcutEnabled",
    sendShortcutEnabled: "gmailPro.v1.sendShortcutEnabled",
    undoShortcutEnabled: "gmailPro.v1.undoShortcutEnabled",
    replyAllShortcutEnabled: "gmailPro.v1.replyAllShortcutEnabled",
    forwardShortcutEnabled: "gmailPro.v1.forwardShortcutEnabled",
    saveThreadPdfShortcutEnabled: "gmailPro.v1.saveThreadPdfShortcutEnabled",
    autoBccEnabled: "gmailPro.v1.autoBccEnabled",
    bccAddress: "gmailPro.v1.bccAddress",
    newestEmailFirstEnabled: "gmailPro.v1.newestEmailFirstEnabled",
    appleMailMessageListEnabled: "gmailPro.v1.appleMailMessageListEnabled",
    autoPagingEnabled: "gmailPro.v1.autoPagingEnabled",
    messageZoomEnabled: "gmailPro.v1.messageZoomEnabled",
    customLabelOrderEnabled: "gmailPro.v1.customLabelOrderEnabled",
    labelReminder3MonthsEnabled: "gmailPro.v1.labelReminder3MonthsEnabled",
    labelReminder6MonthsEnabled: "gmailPro.v1.labelReminder6MonthsEnabled",
    labelReminder12MonthsEnabled: "gmailPro.v1.labelReminder12MonthsEnabled",
    customLabelOrder: "gmailPro.v1.customLabelOrder",
    sidebarHiddenSublabels: "gmailPro.v1.sidebarHiddenSublabels"
  });
  const choices = Object.freeze({
    appearanceTheme: Object.freeze(["dark", "light", "system"]),
    accentColor: Object.freeze(["blue", "purple", "pink", "red", "orange", "yellow", "green", "graphite"])
  });
  const subscribers = new Map();
  const emailPattern = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  function isValidEmail(value) {
    return typeof value === "string" && value.length <= 254 && emailPattern.test(value);
  }

  function parseBccAddresses(value) {
    if (typeof value !== "string") return null;
    const list = value.trim();
    if (!list) return [];
    // Valid addresses are ASCII. Leave the same headroom as other sync settings.
    if (list.length > 7500 || /\s/.test(list)) return null;
    const addresses = new Map();
    for (const address of list.split(",")) {
      if (!isValidEmail(address)) return null;
      const key = address.toLowerCase();
      if (!addresses.has(key)) addresses.set(key, address);
    }
    return [...addresses.values()];
  }

  // Stay below Chrome Sync's per-item quota, including key/JSON overhead.
  function validOrder(value) {
    return Array.isArray(value) && value.length <= 502 &&
      value.every(id => typeof id === "string" &&
        (id.startsWith("label/") || ["mailbox/aiinbox", "mailbox/inbox"].includes(id)) && id.length <= 1024) &&
      value.filter(id => id.startsWith("label/")).length <= 500 &&
      new TextEncoder().encode(JSON.stringify(value)).length <= 7500;
  }

  function validHiddenSublabels(value) {
    return Array.isArray(value) && value.length <= 500 && value.every(entry =>
      entry && typeof entry === "object" && !Array.isArray(entry) &&
      Object.keys(entry).length === 2 && isValidEmail(entry.account) &&
      typeof entry.path === "string" && entry.path.length <= 1024 &&
      ((entry.path.startsWith("label/") && entry.path.length > 6) ||
        ["inbox", "sent", "drafts", "starred", "important", "spam", "trash", "unread", "all", "snoozed", "scheduled",
          "category/personal", "category/social", "category/promotions", "category/updates", "category/forums"].some(route => entry.path === "mailbox/" + route))) &&
      new TextEncoder().encode(JSON.stringify(value)).length <= 7500;
  }

  function normalize(name, value) {
    if (choices[name]) return choices[name].includes(value) ? value : defaults[name];
    if (name === "customLabelOrder") return validOrder(value) ? [...new Set(value)] : [];
    if (name === "sidebarHiddenSublabels") {
      if (!validHiddenSublabels(value)) return [];
      const entries = new Map();
      for (const { account, path } of value) {
        const normalized = { account: account.toLowerCase(), path };
        entries.set(JSON.stringify(normalized), normalized);
      }
      return [...entries.values()];
    }
    if (name === "bccAddress") return parseBccAddresses(value)?.join(",") ?? "";
    return typeof value === "boolean" ? value : defaults[name];
  }

  async function load() {
    const stored = await chrome.storage.sync.get(Object.values(keys));
    return Object.fromEntries(
      Object.entries(keys).map(([name, key]) => [name, normalize(name, stored[key])])
    );
  }

  async function save(patch) {
    if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
      throw new TypeError("Settings must be an object.");
    }
    const stored = {};
    for (const [name, value] of Object.entries(patch)) {
      if (!Object.hasOwn(keys, name)) throw new TypeError("Unknown setting.");
      if (choices[name]) {
        if (!choices[name].includes(value)) throw new TypeError("Unknown appearance choice.");
      } else if (name === "bccAddress") {
        const addresses = parseBccAddresses(value);
        if (!addresses || (patch.autoBccEnabled === true && !addresses.length)) {
          throw new TypeError("Enter valid BCC addresses separated by commas with no spaces.");
        }
        stored[keys[name]] = addresses.join(",");
        continue;
      } else if (name === "customLabelOrder") {
        if (!validOrder(value)) throw new TypeError("Label order is too large or invalid.");
      } else if (name === "sidebarHiddenSublabels") {
        if (!validHiddenSublabels(value)) throw new TypeError("Hidden sublabels are too large or invalid.");
      } else if (typeof value !== "boolean") {
        throw new TypeError("Setting must be a boolean.");
      }
      stored[keys[name]] = normalize(name, value);
    }
    // No writes on startup or per keystroke. Do not mask storage/quota failures.
    if (Object.keys(stored).length) await chrome.storage.sync.set(stored);
  }

  function onChanged(changes, areaName) {
    if (areaName !== "sync") return;
    const patch = {};
    for (const [name, key] of Object.entries(keys)) {
      if (Object.hasOwn(changes, key)) patch[name] = normalize(name, changes[key].newValue);
    }
    if (!Object.keys(patch).length) return;
    for (const listener of subscribers.keys()) listener(Object.freeze({ ...patch }));
  }

  // A subscriber receives a normalized patch, not a full settings snapshot.
  // Register before load() and merge intervening events to avoid a startup race.
  function subscribe(listener) {
    if (typeof listener !== "function") throw new TypeError("Listener must be a function.");
    if (subscribers.has(listener)) return subscribers.get(listener);
    // Keep the registered event: reloading the extension can remove chrome.storage
    // from an old Gmail tab before its pagehide cleanup runs.
    const storageChanges = chrome.storage.onChanged;
    if (subscribers.size === 0) storageChanges.addListener(onChanged);
    const unsubscribe = () => {
      // An old cleanup must not remove a newer subscription of the same callback.
      if (subscribers.get(listener) !== unsubscribe) return;

      if (subscribers.delete(listener) && subscribers.size === 0) {
        try {
          storageChanges.removeListener(onChanged);
        } catch (error) {
          // Chrome already owns disposal of an invalidated extension context.
          // Local subscribers are released first so the remaining cleanup can run.
          if (error?.message !== "Extension context invalidated.") throw error;
        }
      }
    };
    subscribers.set(listener, unsubscribe);
    return unsubscribe;
  }

  async function readingLayoutKey(account) {
    if (!isValidEmail(account)) throw new TypeError('A verified Gmail account is required.');
    const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(account.toLowerCase()));
    return 'gmailPro.v1.readingLayout.' + [...new Uint8Array(hash)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  }
  async function readingLayoutHandled(account) {
    const key = await readingLayoutKey(account);
    return (await chrome.storage.sync.get([key]))[key] === true;
  }
  async function markReadingLayoutHandled(account) {
    // Independent account markers cannot overwrite another tab's initialization.
    // Store only a hashed identity and boolean, never pane sizes or mail content.
    const key = await readingLayoutKey(account);
    await chrome.storage.sync.set({[key]:true});
  }
  app.settings = Object.freeze({ defaults, choices, load, save, subscribe, isValidEmail, parseBccAddresses,
    readingLayoutHandled, markReadingLayoutHandled });
})();
