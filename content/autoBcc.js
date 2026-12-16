(() => {
  "use strict";
  const app = (globalThis.GmailPro ??= {});
  if (app.autoBcc) return;
  const S = app.selectors;
  const seen = new WeakMap();
  const active = new Map();
  const queued = new Set();
  const draftTimeout = 5000;
  const replyFocusLimitMs = 50;
  const maxAttemptsPerTurn = 2;
  const turnBudgetMs = 8;
  // Session-only decisions for Gmail's native data-compose-id. The native
  // pop-out rebuilds forms but retains this identity. Bound detached history;
  // never persist recipient content or match drafts by subject/recipient.
  const identities = new Map();
  function remember(state) {
    state.identity ||= state.form.closest(S.region)?.getAttribute("data-compose-id");
    if (!state.identity) return;
    identities.delete(state.identity);
    identities.set(state.identity, {
      addresses: state.addresses, cursor: state.cursor, awaiting: state.awaiting,
      status: state.status, expiresAt: state.expiresAt
    });
    if (identities.size > 100) identities.delete(identities.keys().next().value);
  }
  let running = false;
  let enabled = false;
  let savedList = "";
  let addresses = [];
  let discovery;
  let main;
  let focusOwner = null;
  let drainScheduled = false;
  let turnTimer = null;
  let attemptsThisTurn = 0;
  let workThisTurn = 0;
  // Focus can precede Gmail's addressing form. These short-lived watches belong
  // to this recipient owner; they neither control nor wait for a pop-out.
  const incompleteHosts = new Map(), watchedHosts = new WeakSet();

  // Keep plus tags and dots: different providers assign different meanings.
  function normalizeAddress(value) {
    if (typeof value !== "string") return "";
    const match = value.trim().match(/<([^<>]+)>$/);
    const address = (match ? match[1] : value).trim();
    return app.settings.isValidEmail(address) ? address.toLowerCase() : "";
  }

  function visible(element) {
    return !!element && element.isConnected && element.getClientRects().length > 0;
  }

  function inputs(form) {
    return [...form.querySelectorAll(S.recipientInput)];
  }

  function chipAddresses(input) {
    return [...(input.closest(S.recipientList)?.querySelectorAll(S.chip) || [])]
      .map(chip => normalizeAddress(chip.getAttribute("data-hovercard-id")));
  }

  function recipientAddresses(form, recipientInputs) {
    const addresses = new Set();
    for (const input of recipientInputs) {
      for (const address of chipAddresses(input)) addresses.add(address);
      // Pending text also counts, so we do not race a user entering a recipient.
      for (const value of input.value.split(/[;,]/)) addresses.add(normalizeAddress(value));
    }
    for (const chip of form.querySelectorAll(S.summaryRecipient)) {
      if (!chip.closest(S.editor)) addresses.add(normalizeAddress(chip.getAttribute("email") || chip.getAttribute("data-hovercard-id")));
    }
    return addresses;
  }

  function bccCommitted(state) {
    return [...state.form.querySelectorAll(S.bccInput)].some(input => chipAddresses(input).includes(state.awaiting));
  }

  function recipientSummary(form) {
    const summaries = [...form.querySelectorAll(S.summary)]
      .filter(node => !node.closest(S.editor) && !node.querySelector(S.editor) &&
        node.querySelector(S.summaryRecipient) && visible(node));
    return summaries.length === 1 ? summaries[0] : null;
  }

  function releaseHeaderLayout(state) {
    const restore = state.restoreLayout;
    if (!restore) return;
    state.restoreLayout = null;
    restore();
    if (state.status === "complete" && active.get(state.form) === state) watchForLateIdentity(state);
  }

  function holdHeaderLayout(state) {
    const { form } = state;
    if (state.restoreLayout || form.querySelector(S.editor) || inputs(form).some(visible)) return;
    const height = getComputedStyle(form).height;
    if (!(parseFloat(height) > 0)) return;

    // Native rows remain focusable for insertion, but their extra height
    // stays inside the compact header until Gmail collapses them again.
    const style = form.style;
    const properties = [["height", height], ["overflow-x", "clip"], ["overflow-y", "clip"]];
    const previous = properties.map(([property]) => [style.getPropertyValue(property), style.getPropertyPriority(property)]);
    for (const [property, value] of properties) style.setProperty(property, value);
    const deadline = setTimeout(() => releaseHeaderLayout(state), 1500);
    state.restoreLayout = () => {
      clearTimeout(deadline);
      for (const [index, [property, value]] of properties.entries()) {
        if (style.getPropertyValue(property) === value && !style.getPropertyPriority(property)) {
          style.setProperty(property, ...previous[index]);
        }
      }
    };
  }

  function releaseIfCompact(state) {
    if (!inputs(state.form).some(visible) && recipientSummary(state.form)) releaseHeaderLayout(state);
  }

  function release(state) {
    clearTimeout(state.deadline);
    state.observer?.disconnect();
    state.form.removeEventListener("input", state.onInput);
    queued.delete(state);
    active.delete(state.form);
    releaseHeaderLayout(state);
    restoreHeaderFocus(state);
  }

  function finish(state, status) {
    if (status !== "closed" && status !== "stopped") { state.status = status; remember(state); }
    release(state);
  }

  function complete(state) {
    state.status = "complete";
    remember(state);
    clearTimeout(state.deadline);
    restoreHeaderFocus(state);
    if (state.restoreLayout) releaseIfCompact(state);
    else watchForLateIdentity(state);
  }

  function watchForLateIdentity(state) {
    const region = state.form.closest(S.region);
    if (state.identity || !region) return release(state);
    state.form.removeEventListener("input", state.onInput);
    state.observer.disconnect();
    state.observer.observe(region, { attributes: true, attributeFilter: ["data-compose-id"] });
  }

  function expire(state) {
    app.debug.log("bcc-selector-failure");
    finish(state, "failed");
  }

  function captureFocus() {
    const previous = document.activeElement;
    const inputSelection = previous instanceof HTMLInputElement && previous.selectionStart !== null
      ? [previous.selectionStart, previous.selectionEnd, previous.selectionDirection]
      : null;
    const selection = document.getSelection();
    const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    return {
      restore() {
        if (previous?.isConnected && document.activeElement !== previous) {
          previous.focus({ preventScroll: true });
          if (inputSelection && document.activeElement === previous && previous.selectionStart !== null) {
            previous.setSelectionRange(...inputSelection);
          } else if (range?.startContainer.isConnected && range.endContainer.isConnected) {
            selection.removeAllRanges();
            selection.addRange(range);
          }
        }
      }
    };
  }

  function restoreHeaderFocus(state) {
    clearTimeout(state.replyFocusTimer);
    state.replyFocusTimer = null;
    const focus = state.headerFocus;
    state.headerFocus = null;
    const ownedFocus = focusOwner === state;
    if (ownedFocus) focusOwner = null;
    // A reply header activates on focus, with recipient rendering deferred by
    // Gmail. Restore only while focus is still in our addressing form, and only
    // if no real keyboard/pointer interaction has superseded this saved caret.
    const focused = document.activeElement;
    if (focus && (state.form.contains(focused) || focused === document.body)) focus.restore();
    if (ownedFocus) {
      // Drafts can become ready in the same mutation batch. Finish this
      // focus handoff before another draft starts its own.
      for (const pending of active.values()) {
        if (pending !== state && pending.status === "pending") schedule(pending);
      }
    }
  }

  function holdHeaderFocus(state) {
    focusOwner = state;
    const focused = document.activeElement;
    // Gmail may finish its initial editor autofocus after we expand a reply.
    const fromBody = focused?.matches(S.editor) && state.form.closest(S.region)?.contains(focused);
    if (!state.headerFocus || fromBody) state.headerFocus = captureFocus();
    if (fromBody && state.replyFocusTimer == null) {
      // An unresponsive header must not hold the caret for the recipient timeout.
      // Leave the observer alive so late fields can still complete normally.
      state.replyFocusTimer = setTimeout(() => restoreHeaderFocus(state), replyFocusLimitMs);
    }
  }

  function onUserInteraction(event) {
    if (!event.isTrusted) return;
    const form = event.target.closest?.(S.form);
    const state = active.get(form);
    // Return the first keystroke to the editor before the browser inserts text.
    // A pointer action or explicit navigation still hands control to the user.
    if (event.type === "keydown" && state?.replyFocusTimer != null && state === focusOwner &&
        event.key !== "Tab" && event.key !== "Escape") {
      restoreHeaderFocus(state);
      return;
    }
    if (state?.restoreLayout) releaseHeaderLayout(state);
    if (!focusOwner) return;
    focusOwner.headerFocus = null;
    restoreHeaderFocus(focusOwner);
  }

  function confirm(state) {
    if (!bccCommitted(state)) return false;
    state.awaiting = null;
    state.revealed = false;
    state.headerAttempts = 0;
    remember(state);
    return true;
  }

  function step(state) {
    if (!running || !state.form.isConnected) {
      remember(state);
      return finish(state, "closed");
    }
    if (!state.identity) {
      const identity = state.form.closest(S.region)?.getAttribute("data-compose-id");
      const prior = identity && identities.get(identity);
      if (identity) {
        state.identity = identity;
        if (state.status === "complete") remember(state);
        else if (prior) Object.assign(state, prior);
      }
    }
    if (state.status === "complete") {
      if (state.restoreLayout) releaseIfCompact(state);
      else if (state.identity) release(state);
      return;
    }
    if (state.status !== "pending") return finish(state, state.status);
    if (!enabled || addresses !== state.addresses) return finish(state, "cancelled");
    if (performance.now() >= state.expiresAt) return expire(state);

    const continuing = state.continuing;
    state.continuing = false;
    try {
      if (state.awaiting && !confirm(state)) return; // One native commit in flight.
      if (state.cursor === state.addresses.length) return complete(state);
      const recipientInputs = inputs(state.form);
      const fieldsVisible = recipientInputs.some(visible);
      const summary = !fieldsVisible && recipientSummary(state.form);
      // Without known inputs only a native compact header is actionable. Leave
      // other layouts (including unrecognized recipient labels) untouched.
      if (!recipientInputs.length && (!summary || !summary.matches("div") ||
          state.form.querySelector('input[role="combobox"]'))) {
        if (state.revealed || continuing) restoreHeaderFocus(state);
        return;
      }
      const existing = recipientAddresses(state.form, recipientInputs);
      while (state.cursor < state.addresses.length && existing.has(state.addresses[state.cursor].key)) {
        state.cursor++;
      }
      if (state.cursor === state.addresses.length) {
        app.debug.log("bcc-already-present");
        return complete(state);
      }
      if (focusOwner && focusOwner !== state) return;
      const bcc = recipientInputs.filter(input => input.matches(S.bccInput) && visible(input));
      if (bcc.length > 1) return finish(state, "ambiguous");
      if (bcc.length === 1) {
        // Do not overwrite uncommitted user text or hold focus while waiting for it.
        const [input] = bcc;
        if (input.value.trim()) return restoreHeaderFocus(state);
        holdHeaderFocus(state);
        const needsFocus = document.activeElement !== input;
        if (needsFocus) input.focus({ preventScroll: true });
        if (active.get(state.form) !== state || !state.form.contains(input) || document.activeElement !== input) {
          return restoreHeaderFocus(state);
        }
        if (input.value.trim()) return restoreHeaderFocus(state);
        if (needsFocus && recipientAddresses(state.form, inputs(state.form)).has(state.addresses[state.cursor].key)) {
          state.continuing = true;
          schedule(state); // Gmail may have finalized pending To/Cc text on blur.
          return;
        }
        const { address, key } = state.addresses[state.cursor++];
        state.awaiting = key; // Save before Gmail can replace the form or change its recipients.
        remember(state);
        app.debug.log("bcc-insertion-attempted");
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, address);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        for (const type of ["keydown", "keyup"]) {
          if (active.get(state.form) !== state || !state.form.isConnected || !state.form.contains(input)) break;
          input.dispatchEvent(new KeyboardEvent(type, {
            key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
          }));
        }
        if (active.get(state.form) === state) {
          if (!confirm(state)) {
            restoreHeaderFocus(state);
            releaseIfCompact(state);
          } else if (state.cursor === state.addresses.length) {
            complete(state);
          } else {
            // Ready recipients share one focus handoff until we have to yield.
            state.continuing = true;
            schedule(state);
          }
        }
        return true;
      }
      const reveal = fieldsVisible && !state.revealed ? [...state.form.querySelectorAll(S.addBcc)].filter(visible) : [];
      if (reveal.length === 1) {
        holdHeaderFocus(state);
        state.revealed = true;
        // Keep the same return caret through both reveal and commit.
        reveal[0].click();
        schedule(state);
        return;
      }
      // A compact reply may have only a recipient summary until it gets focus.
      // Gmail's editor autofocus can interrupt expansion or collapse the header
      // during a deferred reveal. Allow one recovery in this draft only, never
      // a second Bcc toggle or another submission of an unconfirmed address.
      const inBody = document.activeElement?.matches(S.editor) &&
        state.form.closest(S.region)?.contains(document.activeElement);
      const recover = state.headerAttempts === 1 && inBody && (focusOwner === state || state.revealed);
      // Native expansion can run in the next task and requires continued focus.
      if (summary === document.activeElement && focusOwner === state) return;
      const waitingForRow = state.revealed && !recipientInputs.some(input => input.matches(S.bccInput));
      if (summary && !waitingForRow && (!state.headerAttempts || recover)) {
        holdHeaderFocus(state);
        holdHeaderLayout(state);
        state.headerAttempts++;
        summary.focus({ preventScroll: true });
        if (document.activeElement === summary) summary.click();
        schedule(state);
      } else if (state.revealed || continuing || inBody) {
        restoreHeaderFocus(state);
      }
    } catch {
      app.debug.log("bcc-selector-failure");
      finish(state, "failed");
    }
  }

  function turnBudgetReached() {
    return attemptsThisTurn >= maxAttemptsPerTurn || workThisTurn >= turnBudgetMs;
  }

  function drain() {
    // All drafts share a budget. Observer microtasks cannot bypass a yield.
    turnTimer ??= setTimeout(() => {
      turnTimer = null;
      attemptsThisTurn = workThisTurn = 0;
      scheduleDrain();
    }, 0);
    for (const state of queued) {
      queued.delete(state);
      const started = performance.now();
      if (active.get(state.form) === state && step(state)) attemptsThisTurn++;
      workThisTurn += performance.now() - started;
      if (turnBudgetReached()) {
        if (focusOwner?.continuing) restoreHeaderFocus(focusOwner);
        break;
      }
    }
    drainScheduled = false;
  }

  function scheduleDrain() {
    if (!queued.size || drainScheduled || turnBudgetReached()) return;
    drainScheduled = true;
    const owner = discovery;
    queueMicrotask(() => {
      if (running && discovery === owner) drain();
    });
  }

  function schedule(state) {
    if (active.get(state.form) !== state) return;
    queued.add(state);
    scheduleDrain();
  }

  function discover(form) {
    if (!running || !form?.matches(S.form) || !form.isConnected || seen.has(form) ||
        !form.querySelector(S.composeMarker)) return;
    for (const host of incompleteHosts.keys()) if (host.contains(form)) releaseHost(host);
    const identity = form.closest(S.region)?.getAttribute("data-compose-id");
    for (const previous of active.values()) if (identity && previous.identity === identity && previous.form !== form) {
      if (previous.form.isConnected) return; // Ambiguous identity: never touch another draft.
      remember(previous);
      release(previous);
    }
    const prior = identity && identities.get(identity);
    const state = { form, identity, addresses, cursor: 0, headerAttempts: 0, status: "pending",
      expiresAt: performance.now() + draftTimeout, ...prior };
    remember(state);
    seen.set(form, state);
    watchSpine(form.parentElement);
    // Disabled drafts are remembered too: future means future.
    app.debug.log("compose-detected");
    if (state.status !== "pending") return;
    if (!enabled || !state.addresses.length) { state.status = "disabled"; remember(state); return; }
    active.set(form, state);
    state.onInput = event => { if (event.target.matches(S.recipientInput)) schedule(state); };
    form.addEventListener("input", state.onInput);
    state.observer = new MutationObserver(records => {
      if (records.some(record => !record.target.closest(S.editor))) schedule(state);
    });
    state.observer.observe(form, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["style", "class", "hidden", "aria-label", "data-hovercard-id", "email"] });
    state.deadline = setTimeout(() => expire(state), Math.max(0, state.expiresAt - performance.now()));
    schedule(state);
  }

  function scan(node) {
    if (node.nodeType !== 1 || node.closest(S.editor)) return;
    // Mutations within a known form are handled by its own narrow observer.
    const owner = node.closest(S.form);
    if (owner) { discover(owner); return; }
    for (const marker of node.querySelectorAll(S.composeMarker)) discover(marker.closest(S.form));
  }

  function cleanupDetached() {
    for (const host of incompleteHosts.keys()) if (!host.isConnected) releaseHost(host);
    for (const state of active.values()) if (!state.form.isConnected) {
      remember(state);
      finish(state, "closed");
    }
  }

  function releaseHost(host) {
    const watch = incompleteHosts.get(host);
    if (!watch) return;
    watch.observer.disconnect();
    clearTimeout(watch.deadline);
    incompleteHosts.delete(host);
  }

  function watchIncompleteHost(host) {
    if (!host.matches('[role="dialog"]') || watchedHosts.has(host) || host.querySelector(S.composeForm)) return;
    watchedHosts.add(host);
    const observer = new MutationObserver(() => {
      if (!host.isConnected) return releaseHost(host);
      scan(host);
    });
    incompleteHosts.set(host, { observer, deadline: setTimeout(() => releaseHost(host), 5000) });
    observer.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['name'] });
    // Detect removal without observing unrelated document subtrees.
    for (let parent = host.parentElement; parent; parent = parent.parentElement) observer.observe(parent, { childList: true });
  }

  function watchSpine(node) {
    for (; node; node = node.parentElement) {
      discovery.observe(node, { childList: true, subtree: node === main });
    }
  }

  function observeMain(nextMain) {
    main = nextMain;
    discovery.disconnect();
    // Inline compose discovery is confined to the main Gmail pane. Its ancestor
    // spine is watched SHALLOWLY for SPA replacements. Floating compose windows
    // are discovered on focus; no permanent body-subtree observer is necessary.
    if (main) discovery.observe(main, { childList: true, subtree: true });
    watchSpine(main?.parentElement || document.body);
    for (const state of active.values()) watchSpine(state.form.parentElement);
  }

  function onFocus(event) {
    cleanupDetached();
    if (focusOwner && !focusOwner.form.contains(event.target) &&
        !focusOwner.form.closest(S.region)?.contains(event.target)) {
      focusOwner.headerFocus = null;
      restoreHeaderFocus(focusOwner);
    }
    // Gmail may finish building its shell after document_idle. Recover the main
    // pane on the next focus event without a broad startup observer or polling.
    if (!main?.isConnected) {
      const nextMain = document.querySelector(S.main);
      if (nextMain) observeMain(nextMain);
    }
    const form = event.target.closest(S.form);
    const region = event.target.closest(S.region);
    const host = region?.closest('[role="dialog"]') || region;
    if (form) discover(form);
    else if (host) scan(host); // The form can be a sibling of the focused editor region.
    if (host) watchIncompleteHost(host);
    // Showing the dialog or focusing the body need not mutate the addressing
    // form. Wake only unfinished setup, leaving confirmed recipients alone.
    if (host && event.target.matches(S.editor)) {
      for (const state of active.values()) {
        if (state.status === "pending" && !state.awaiting && host.contains(state.form)) schedule(state);
      }
    }
  }

  function update(next) {
    if (!next || !(Object.hasOwn(next, "autoBccEnabled") || Object.hasOwn(next, "bccAddress"))) return;
    if (Object.hasOwn(next, "autoBccEnabled")) enabled = next.autoBccEnabled;
    if (Object.hasOwn(next, "bccAddress") && next.bccAddress !== savedList) {
      savedList = next.bccAddress;
      addresses = (app.settings.parseBccAddresses(savedList) ?? [])
        .map(address => ({ address, key: address.toLowerCase() }));
    }
    for (const state of active.values()) {
      if (state.status === "pending" && (!enabled || addresses !== state.addresses)) finish(state, "cancelled");
    }
  }

  function start(initial) {
    update(initial);
    if (running) return;
    running = true;
    discovery = new MutationObserver(records => {
      if (records.every(record => record.target.closest(S.editor))) return;
      cleanupDetached();
      let replacement;
      for (const record of records) {
        if (record.target.closest(S.editor)) continue;
        for (const node of record.addedNodes) {
          if (node.nodeType !== 1 || node.closest(S.editor)) continue;
          if (!main?.isConnected) replacement ||= node.matches(S.main) ? node : node.querySelector(S.main);
          scan(node);
        }
      }
      if (replacement) observeMain(replacement);
    });
    observeMain(document.querySelector(S.main));
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("pointerdown", onUserInteraction, true);
    document.addEventListener("keydown", onUserInteraction, true);
    scan(document.body); // One initial scan; subsequent scans use added subtrees.
  }

  function stop() {
    if (!running) return;
    running = false;
    clearTimeout(turnTimer);
    turnTimer = null;
    drainScheduled = false;
    attemptsThisTurn = workThisTurn = 0;
    for (const host of incompleteHosts.keys()) releaseHost(host);
    discovery.disconnect();
    document.removeEventListener("focusin", onFocus, true);
    document.removeEventListener("pointerdown", onUserInteraction, true);
    document.removeEventListener("keydown", onUserInteraction, true);
    for (const state of active.values()) finish(state, "stopped");
  }

  app.autoBcc = Object.freeze({ implemented: true, start, update, stop, normalizeAddress });
})();
