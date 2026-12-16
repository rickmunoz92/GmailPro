/* Real browser DOM, MutationObserver, focus, and keyboard events; no dependencies.
   This synthetic Gmail adapter is deliberately small. Live Gmail testing is still
   required because a fixture cannot establish that Gmail accepts these events. */
(async () => {
  "use strict";
  const app = GmailPro;
  app.messageList.start({ appleMailMessageListEnabled: true });
  const address = "archive@example.com";
  const nextAddress = "next@example.com";
  const list = [address, nextAddress].join(",");
  const result = document.getElementById("results");
  const log = [];
  const settle = () => new Promise(resolve => setTimeout(resolve, 360));
  const bodyOffset = ({ form, editor }) => editor.getBoundingClientRect().top - form.getBoundingClientRect().top;
  function assert(condition, message) { if (!condition) throw new Error(message); }
  function element(tag, attributes = {}) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    return node;
  }
  function compose({ mode = "new", initial = {}, floating = false, delayed = false, deferReveal = false,
    deferCompaction = false, deferExpansion = false, reject = false, focus = true, identity, onExpand, editorInForm = false } = {}) {
    const region = element("section", { role: "region" });
    if (identity) region.setAttribute("data-compose-id", identity);
    const form = element("form");
    const marker = element("input", { name: "composeid", type: "hidden" });
    const editor = element("div", { contenteditable: "true", role: "textbox" });
    editor.textContent = "Synthetic body must remain unchanged";
    const fields = element("div");
    const summary = element("div", { tabindex: "1" });
    const summaryChip = element("span", { "data-hovercard-id": "sender@example.com" });
    summaryChip.textContent = "Sender";
    summary.append(summaryChip);
    let attempts = 0;
    let reveals = 0;
    let expansions = 0;
    const rows = {};
    const boxes = {};
    function addChip(kind, email) {
      const chip = element("div", { role: "option", "data-hovercard-id": email });
      chip.textContent = "Contact display name";
      rows[kind].prepend(chip);
      return chip;
    }
    for (const kind of ["To", "CC", "BCC"]) {
      const list = element("div", { role: "listbox" });
      const input = element("input", { role: "combobox", "aria-label": `${kind} recipients` });
      list.append(input); fields.append(list); rows[kind] = list; boxes[kind] = input;
      for (const email of initial[kind] || []) addChip(kind, email);
      input.addEventListener("keydown", event => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        attempts++;
        if (reject === true || reject === attempts) return;
        const value = input.value;
        const commit = () => { addChip(kind, value); input.value = ""; };
        if (delayed === true || delayed === attempts) setTimeout(commit, 120); else commit();
      });
    }
    rows.CC.hidden = !initial.CC;
    rows.BCC.hidden = !initial.BCC;
    const reveal = element("span", { role: "link", "aria-label": "Add Bcc recipients" });
    reveal.textContent = "Bcc";
    function showBcc() {
      rows.BCC.hidden = false;
      reveal.hidden = true;
    }
    reveal.addEventListener("click", () => {
      reveals++;
      if (deferReveal) {
        reveal.tabIndex = -1;
        reveal.focus();
        return;
      }
      showBcc();
      boxes.BCC.focus();
    });
    fields.append(reveal);
    function expandRecipients() {
      expansions++; fields.hidden = false; summary.hidden = true; boxes.To.focus();
      onExpand?.();
    }
    // Live Gmail's inline header needs focus; .click() alone does nothing.
    // Render in a later task to catch premature focus restoration regressions.
    summary.addEventListener("focus", () => {
      if (deferExpansion) return;
      setTimeout(() => {
        if (!summary.isConnected || document.activeElement !== summary) return;
        expandRecipients();
        // Gmail's delayed initial editor autofocus can land between expansion
        // and BCC reveal. Returning to it after reveal collapses the addressing UI.
        setTimeout(() => {
          if (editor.isConnected && region.contains(document.activeElement)) editor.focus();
        }, 20);
      }, 0);
    });
    const inline = mode !== "new";
    function compactRecipients() {
      fields.hidden = true;
      summary.hidden = false;
    }
    editor.addEventListener("focus", () => {
      if (inline && !rows.BCC.hidden && !deferCompaction) compactRecipients();
    });
    fields.hidden = inline;
    summary.hidden = !inline;
    form.append(marker, fields, summary);
    region.append(form);
    (editorInForm ? form : region).append(editor);
    document.getElementById(floating ? "floating" : "workspace").append(region);
    if (focus) (inline ? editor : boxes.To).focus();
    return { form, region, editor, boxes, fields, rows, addChip, showBcc, compactRecipients, expandRecipients,
      get attempts() { return attempts; }, get reveals() { return reveals; }, get expansions() { return expansions; },
      chips: () => [...rows.BCC.querySelectorAll('[role="option"]')],
      close: () => region.remove() };
  }
  async function test(name, run) {
    try { await run(); log.push(`PASS ${name}`); }
    catch (error) { log.push(`FAIL ${name}: ${error.message}`); }
    result.textContent = log.join("\n");
    document.getElementById("workspace").replaceChildren();
    document.getElementById("floating").replaceChildren();
    await settle();
    app.autoBcc.update({ autoBccEnabled: true, bccAddress: address });
  }
  app.autoBcc.start({ autoBccEnabled: true, bccAddress: address });
  for (const mode of ["new", "reply", "reply all", "forward"]) {
    await test(mode, async () => {
      const draft = compose({ mode, floating: mode === "new" });
      await settle();
      assert(draft.chips().length === 1, "one committed BCC");
      assert(draft.attempts === 1, "one insertion attempt");
      if (mode !== "new") assert(draft.expansions === 1, "one focus-based header activation");
      assert(draft.editor.textContent === "Synthetic body must remain unchanged", "body preserved");
      assert(document.activeElement === (mode === "new" ? draft.boxes.To : draft.editor), "focus restored");
    });
  }
  await test("compact Reply all can mount recipient inputs only after header activation", async () => {
    const draft = compose({ mode: "reply all", floating: true, initial: { To: ["sender@example.com"], CC: ["copy@example.com"] },
      onExpand: () => draft.form.append(draft.fields) });
    draft.fields.remove();
    await settle();
    assert(draft.expansions === 1 && draft.attempts === 1, "activate the summary before waiting for inputs");
    membership(draft, { To: ["sender@example.com"], CC: ["copy@example.com"], BCC: [address] });
    assert(document.activeElement === draft.editor, "return to the message body");
  });
  await test("a reply revealed by its parent resumes when Gmail focuses the editor", async () => {
    const draft = compose({ mode: "reply", focus: false });
    draft.region.hidden = true;
    await settle();
    assert(!draft.attempts, "no hidden insertion");
    draft.region.hidden = false;
    draft.editor.focus();
    await settle();
    assert(draft.attempts === 1 && draft.chips().length === 1, "resume without any form mutation");
    assert(document.activeElement === draft.editor, "body retains focus");
  });
  await test("a Cc match mounted with the reply inputs prevents an automatic copy", async () => {
    const draft = compose({ mode: "reply all", initial: { To: ["sender@example.com"], CC: [address] },
      onExpand: () => draft.form.append(draft.fields) });
    draft.fields.remove();
    await settle();
    assert(draft.expansions === 1 && !draft.attempts && !draft.reveals, "recheck the expanded fields before adding BCC");
    membership(draft, { To: ["sender@example.com"], CC: [address], BCC: [] });
    assert(document.activeElement === draft.editor, "retain editor focus");
  });
  await test("Gmail editor autofocus interrupts the first compact header activation", async () => {
    const draft = compose({ mode: "reply all", floating: true });
    const summary = draft.form.querySelector("[tabindex]");
    let visits = 0;
    summary.addEventListener("focus", () => {
      if (++visits === 1) queueMicrotask(() => draft.editor.focus());
    });
    await settle();
    assert(visits === 2 && draft.attempts === 1 && draft.chips().length === 1, "recover once before committing");
    assert(document.activeElement === draft.editor && draft.fields.hidden, "compact with body focus");
  });
  await test("Gmail re-collapses the header before a deferred BCC row arrives", async () => {
    const draft = compose({ mode: "reply", floating: true, deferReveal: true });
    draft.rows.BCC.remove();
    await settle();
    draft.compactRecipients();
    await settle();
    assert(draft.expansions === 1 && !draft.attempts, "hold recovery until the native row exists");
    draft.fields.append(draft.rows.BCC);
    draft.showBcc();
    await settle();
    assert(draft.reveals === 1 && draft.attempts === 1 && draft.chips().length === 1, "use the revealed row without toggling BCC twice");
    assert(document.activeElement === draft.editor, "retain editor focus");
  });
  await test("Gmail repeatedly interrupts expansion without causing a focus loop", async () => {
    const draft = compose({ mode: "reply", floating: true });
    let visits = 0;
    draft.form.querySelector("[tabindex]").addEventListener("focus", () => {
      if (++visits <= 4) queueMicrotask(() => draft.editor.focus());
    });
    await settle();
    assert(visits === 2 && !draft.attempts && document.activeElement === draft.editor, "at most one recovery");
    const other = compose({ floating: true });
    await settle();
    assert(other.attempts === 1 && document.activeElement === other.boxes.To, "other drafts remain usable");
  });
  await test("an unresponsive reply header releases the caret while late fields remain eligible", async () => {
    const draft = compose({ mode: "reply all", floating: true, deferExpansion: true });
    const header = draft.form.querySelector("[tabindex]");
    const top = bodyOffset(draft), selection = document.getSelection();
    selection.collapse(draft.editor.firstChild, 0);
    await Promise.resolve();
    assert(document.activeElement === header, "header activation pending");
    await new Promise(resolve => setTimeout(resolve, 90));
    assert(document.activeElement === draft.editor && selection.focusOffset === 0 && !draft.attempts,
      "body ready within 100ms even while waiting for recipients");
    draft.editor.firstChild.insertData(0, "Hi ");
    selection.collapse(draft.editor.firstChild, 3);
    header.hidden = true;
    draft.fields.hidden = false;
    await settle();
    assert(draft.attempts === 1 && draft.chips().length === 1, "late native fields still get one BCC");
    assert(document.activeElement === draft.editor && selection.focusOffset === 3 &&
      draft.editor.textContent.startsWith("Hi ") && draft.fields.hidden && bodyOffset(draft) === top,
      "typing, caret and compact body position survive");
  });
  await test("recipient metadata in a quoted body cannot activate a header", async () => {
    const draft = compose({ mode: "reply", editorInForm: true });
    draft.fields.remove();
    const fake = draft.form.querySelector("[tabindex]");
    draft.editor.append(fake);
    let clicked = false;
    fake.onclick = () => { clicked = true; };
    await settle();
    assert(!clicked && !draft.expansions && !draft.attempts && document.activeElement === draft.editor, "ignore quoted controls");
  });
  await test("two ready BCC addresses commit before paint with one focus handoff", async () => {
    app.autoBcc.update({ bccAddress: list });
    const draft = compose({ floating: true });
    const focusChanges = [];
    draft.form.addEventListener("focusin", event => focusChanges.push(event.target));
    await Promise.resolve();
    await Promise.resolve();
    assert(draft.chips().map(chip => chip.dataset.hovercardId).reverse().join(",") === list,
      "two addresses committed in order in the initial microtasks");
    assert(focusChanges.length === 2 && focusChanges[0] === draft.boxes.BCC && focusChanges[1] === draft.boxes.To,
      "one visit to BCC and one return to To");
  });
  for (const floating of [false, true]) await test(`${floating ? "floating Reply all" : "inline Reply"} finishes before an intermediate header paints`, async () => {
    app.autoBcc.update({ bccAddress: list });
    const draft = compose({ mode: floating ? "reply all" : "reply", floating });
    const top = bodyOffset(draft);
    let sampledFrames = 0;
    let intermediateFrames = 0;
    let frame;
    const sample = () => {
      sampledFrames++;
      if (!draft.fields.hidden || bodyOffset(draft) !== top) intermediateFrames++;
      frame = requestAnimationFrame(sample);
    };
    frame = requestAnimationFrame(sample);
    try {
      await settle();
      assert(draft.chips().length === 2, "both BCC addresses committed");
      assert(sampledFrames > 0, "browser rendered frames during setup");
      assert(draft.expansions === 1 && intermediateFrames === 0, "one activation, no expanded or shifted frames");
      assert(draft.fields.hidden && document.activeElement === draft.editor, "compact header and editor focus restored");
    } finally { cancelAnimationFrame(frame); }
  });
  await test("deferred BCC reveal releases the reply caret until the native input is ready", async () => {
    const draft = compose({ mode: "reply all", floating: true, deferReveal: true });
    const editorTop = bodyOffset(draft);
    const selection = document.getSelection();
    selection.collapse(draft.editor.firstChild, 3);
    await settle();
    assert(draft.reveals === 1 && draft.attempts === 0, "waiting for the native BCC row");
    assert(document.activeElement === draft.editor && selection.focusOffset === 3, "body ready for typing");
    assert(bodyOffset(draft) === editorTop, "reply body stays put while waiting");
    selection.collapse(draft.editor.firstChild, 7);
    draft.showBcc();
    await Promise.resolve();
    await Promise.resolve();
    assert(draft.attempts === 1 && draft.chips().length === 1, "resumes on the native row mutation");
    assert(document.activeElement === draft.editor && selection.focusOffset === 7, "latest caret preserved");
  });
  await test("a committed BCC keeps the reply body still while Gmail finishes collapsing", async () => {
    const draft = compose({ mode: "reply all", floating: true, initial: { CC: ["cc@example.com"] }, deferCompaction: true });
    draft.form.style.setProperty("height", "auto", "important");
    const editorTop = bodyOffset(draft);
    await settle();
    assert(draft.chips().length === 1 && !draft.fields.hidden, "Gmail still has expanded rows after commit");
    assert(document.activeElement === draft.editor, "body focus ready before native collapse");
    assert(draft.fields.getBoundingClientRect().height > draft.form.getBoundingClientRect().height &&
      bodyOffset(draft) === editorTop, "extra rows do not move the reply body");

    draft.compactRecipients();
    await Promise.resolve();
    await Promise.resolve();
    assert(bodyOffset(draft) === editorTop, "native collapse does not move the body");
    assert(draft.form.style.height === "auto" && draft.form.style.getPropertyPriority("height") === "important" &&
      draft.form.style.overflowY === "", "original header styles restored");
  });
  await test("a Cc recipient added during a deferred BCC reveal prevents duplicate insertion", async () => {
    const draft = compose({ deferReveal: true, initial: { CC: [] } });
    await settle();
    assert(draft.reveals === 1 && document.activeElement === draft.boxes.To, "To available while waiting");
    draft.addChip("CC", address);
    draft.showBcc();
    await settle();
    assert(draft.attempts === 0 && draft.chips().length === 0, "duplicate rechecked before commit");
  });
  function membership(draft, expected) {
    for (const kind of ["To", "CC", "BCC"]) {
      const actual = [...draft.rows[kind].querySelectorAll('[role="option"]')].map(chip => chip.dataset.hovercardId);
      assert(actual.sort().join(",") === [...expected[kind]].sort().join(","), kind + " has exactly the expected recipients");
    }
    assert(draft.editor.textContent === "Synthetic body must remain unchanged", "draft body preserved");
  }
  // The fixture owns the move, just as Gmail does. Split removal and insertion
  // across tasks so observers can see a transient absence and a rebuilt chip.
  async function transfer(draft, from, to, email, cancel = false) {
    const source = [...draft.rows[from].querySelectorAll('[role="option"]')].find(chip => chip.dataset.hovercardId === email);
    source.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    source.style.opacity = ".4";
    const target = draft.boxes[cancel ? from : to];
    target.focus();
    target.dispatchEvent(new PointerEvent(cancel ? "pointercancel" : "pointerup", { bubbles: true }));
    if (cancel) source.style.opacity = "";
    else {
      source.remove();
      await new Promise(resolve => setTimeout(resolve, 0));
      draft.addChip(to, email);
    }
    await new Promise(resolve => requestAnimationFrame(resolve));
    assert(document.activeElement === target, "recipient focus retained");
  }
  await test("expanded floating Reply all preserves exact membership across repeated and cancelled transfers", async () => {
    const sender = "sender@example.test", copy = "copy@example.test", added = "new@example.test";
    const draft = compose({ mode: "reply all", floating: true, identity: "moving", initial: { To: [sender], CC: [copy] } });
    await settle();
    draft.expandRecipients();
    const to = draft.boxes.To;
    to.value = "new"; to.dispatchEvent(new Event("input", { bubbles: true }));
    const match = element("span", { role: "option" });
    match.onclick = () => { draft.addChip("To", added); to.value = ""; match.remove(); };
    draft.form.append(match); match.click();
    membership(draft, { To: [sender, added], CC: [copy], BCC: [address] });
    await transfer(draft, "To", "CC", added);
    membership(draft, { To: [sender], CC: [copy, added], BCC: [address] });
    await transfer(draft, "To", "CC", sender);
    membership(draft, { To: [], CC: [copy, added, sender], BCC: [address] });
    await transfer(draft, "CC", "To", added);
    await transfer(draft, "To", "CC", added, true);
    membership(draft, { To: [added], CC: [copy, sender], BCC: [address] });
    await transfer(draft, "BCC", "To", address);
    await transfer(draft, "To", "CC", address);
    await transfer(draft, "CC", "BCC", copy);
    membership(draft, { To: [added], CC: [sender, address], BCC: [copy] });
    assert(draft.attempts === 1, "moving the saved BCC never reinserts it");
  });
  await test("a transfer during pending BCC confirmation does not steal focus or duplicate recipients", async () => {
    const sender = "sender@example.test";
    const draft = compose({ floating: true, delayed: true, initial: { To: [sender], CC: [], BCC: [] } });
    await Promise.resolve();
    assert(draft.attempts === 1 && !draft.chips().length, "one native BCC commit in flight");
    await transfer(draft, "To", "CC", sender);
    await settle();
    membership(draft, { To: [], CC: [sender], BCC: [address] });
    assert(draft.attempts === 1 && document.activeElement === draft.boxes.CC, "late confirmation leaves Cc active");
  });
  for (const count of [2, 3]) await test(`${count} simultaneous compose windows`, async () => {
    const drafts = Array.from({ length: count }, () => compose({ floating: true }));
    await settle();
    assert(drafts.every(d => d.chips().length === 1 && d.attempts === 1), "each draft exactly once");
  });
  for (const [name, patch] of [
    ["disabled", { autoBccEnabled: false }], ["missing address", { bccAddress: "" }],
    ["invalid address", { bccAddress: "not-an-address" }]
  ]) await test(name, async () => {
    app.autoBcc.update(patch); const draft = compose(); await settle();
    assert(draft.attempts === 0 && draft.reveals === 0, "leave draft untouched");
  });
  for (const kind of ["To", "CC", "BCC"]) await test(`already in ${kind}, contact chip and case folding`, async () => {
    const draft = compose({ initial: { [kind]: ["Archive@EXAMPLE.com"] } }); await settle();
    assert(draft.attempts === 0 && draft.reveals === 0, "no duplicate");
  });
  await test("uncommitted To address prevents duplication", async () => {
    const draft = compose(); draft.boxes.To.value = address; await settle();
    assert(draft.attempts === 0, "pending recipient recognized");
  });
  await test("manual removal stays removed; reopening is a new composition", async () => {
    const draft = compose(); await settle(); draft.chips()[0].remove(); await settle();
    draft.boxes.To.focus(); draft.form.append(element("span")); await settle();
    assert(draft.attempts === 1 && draft.chips().length === 0, "no re-add");
    draft.close(); const fresh = compose(); await settle(); assert(fresh.chips().length === 1, "new draft inserted");
  });
  for (const removed of [false, true]) await test(`native pop-out replacement preserves ${removed ? "manual removal" : "one BCC"}`, async () => {
    const identity = `transition-${removed}`;
    const old = compose({ identity }); await settle();
    if (removed) old.chips()[0].remove();
    old.close();
    const next = compose({ identity, floating: true, initial: { BCC: removed ? [] : [address] } });
    await settle();
    assert(next.attempts === 0 && next.chips().length === (removed ? 0 : 1), "replacement never reinserts");
    next.region.hidden = true; await settle(); next.region.hidden = false; next.editor.focus(); await settle();
    assert(next.attempts === 0, "minimize/restore never reinserts");
  });
  await test("pop-out before initial insertion initializes only the replacement", async () => {
    const old = compose({ identity: "early-transition" }); old.close();
    const next = compose({ identity: "early-transition", floating: true }); await settle();
    assert(old.attempts === 0 && next.attempts === 1 && next.chips().length === 1, "only replacement inserted");
  });
  await test("late native compose identity preserves removal through replacement", async () => {
    const old = compose(); await settle();
    old.region.setAttribute("data-compose-id", "late-identity");
    old.chips()[0].remove(); old.close();
    const next = compose({ floating:true }); next.region.setAttribute("data-compose-id", "late-identity"); await settle();
    assert(next.attempts === 0 && next.chips().length === 0, "late identity recovers existing decision");
  });
  await test("address change affects future compositions", async () => {
    const old = compose(); await settle(); app.autoBcc.update({ bccAddress: nextAddress });
    const fresh = compose(); await settle();
    assert(old.chips()[0].getAttribute("data-hovercard-id") === address, "old recipient retained");
    assert(fresh.chips()[0].getAttribute("data-hovercard-id") === nextAddress, "future recipient updated");
    assert(old.attempts === 1, "no duplicate in old draft");
  });
  await test("off/on leaves existing and disabled compositions alone", async () => {
    const old = compose(); await settle(); app.autoBcc.update({ autoBccEnabled: false });
    const off = compose(); await settle(); app.autoBcc.update({ autoBccEnabled: true });
    off.boxes.To.focus(); const fresh = compose(); await settle();
    assert(old.attempts === 1 && off.attempts === 0 && fresh.attempts === 1, "only future drafts change");
  });
  await test("disable or address change cancels pending work", async () => {
    const first = compose(); app.autoBcc.update({ autoBccEnabled: false }); await settle();
    app.autoBcc.update({ autoBccEnabled: true }); const second = compose();
    app.autoBcc.update({ bccAddress: nextAddress }); await settle();
    assert(first.attempts === 0 && second.attempts === 0, "stale work cancelled");
  });
  await test("delayed Gmail commit and mutation burst never duplicate", async () => {
    const draft = compose({ delayed: true });
    for (let i = 0; i < 100; i++) draft.form.append(element("span"));
    await settle(); await settle(); assert(draft.chips().length === 1 && draft.attempts === 1, "one asynchronous commit");
  });
  await test("a mixed BCC list skips staged and committed recipient matches", async () => {
    app.autoBcc.update({ bccAddress: "in-to@example.com,in-cc@example.com,in-bcc@example.com," + list + ",Archive@EXAMPLE.COM" });
    const draft = compose({ initial: { To: ["In-to@example.com"], BCC: ["IN-BCC@example.com"], CC: [] } });
    draft.boxes.CC.value = "in-cc@example.com";
    await settle();
    assert(draft.attempts === 2 && draft.chips().length === 3, "only the missing unique addresses are added");
    assert(draft.boxes.CC.value === "in-cc@example.com", "pending user text remains intact");
  });
  await test("delayed inline commit preserves live typing and resumes from the latest caret", async () => {
    app.autoBcc.update({ bccAddress: list });
    const draft = compose({ mode: "reply", delayed: 1 });
    const top = bodyOffset(draft);
    await new Promise(resolve => setTimeout(resolve, 35));
    assert(draft.attempts === 1 && draft.chips().length === 0, "second attempt waits for confirmation");
    assert(document.activeElement === draft.editor && bodyOffset(draft) === top, "editor stays available");
    draft.editor.firstChild.insertData(0, "Typed ");
    document.getSelection().collapse(draft.editor.firstChild, 6);
    await settle();
    assert(draft.attempts === 2 && draft.chips().length === 2, "second address added after delayed confirmation");
    assert(document.activeElement === draft.editor && document.getSelection().focusOffset === 6 &&
      draft.editor.textContent.startsWith("Typed "), "typed text and latest caret retained");
    assert(draft.fields.hidden && bodyOffset(draft) === top, "inline body stays in place");
  });
  await test("pop-out resumes a confirmed partial list without re-adding a removed chip", async () => {
    const third = "third@example.com";
    app.autoBcc.update({ bccAddress: list + "," + third });
    const old = compose({ identity: "multi-popout", delayed: 2 });
    await Promise.resolve();
    assert(old.attempts === 2 && old.chips().length === 1, "second attempt is in flight");
    old.chips()[0].remove();
    old.close();
    const next = compose({ identity: "multi-popout", floating: true, initial: { BCC: [nextAddress] } });
    await settle();
    assert(next.attempts === 1 && next.chips().map(chip => chip.dataset.hovercardId).join(",") ===
      third + "," + nextAddress, "only remaining address added");
  });
  await test("a draft that cannot confirm its second recipient stops at its original deadline", async () => {
    app.autoBcc.update({ bccAddress: list + ",third@example.com" });
    const draft = compose({ reject: 2 });
    await settle();
    assert(draft.attempts === 2 && draft.chips().length === 1, "second attempt is in flight");
    await new Promise(resolve => setTimeout(resolve, 4800));
    draft.addChip("BCC", nextAddress);
    draft.boxes.BCC.value = "";
    await settle();
    assert(draft.attempts === 2, "late chip cannot resume expired work");
    assert(draft.chips().some(chip => chip.dataset.hovercardId === address), "earlier recipient kept");
  });
  await test("long list yields to typing and draft switching, then honours cancellation", async () => {
    const many = Array.from({ length: 290 }, (_, index) => `recipient${index}@example.com`);
    app.autoBcc.update({ bccAddress: many.join(",") });
    const draft = compose({ editorInForm: true });
    const other = compose({ editorInForm: true });
    await Promise.resolve();
    assert(draft.attempts + other.attempts <= 2, "shared budget applies across both drafts");
    await new Promise(resolve => requestAnimationFrame(resolve));
    other.editor.focus();
    other.editor.firstChild.appendData(" Typing");
    document.getSelection().collapse(other.editor.firstChild, 4);
    assert(draft.attempts < many.length && other.attempts < many.length, "a frame rendered before either list drained");
    await new Promise(resolve => setTimeout(resolve, 20));
    assert(document.activeElement === other.editor && document.getSelection().focusOffset === 4 &&
      other.editor.textContent.endsWith(" Typing"), "active draft keeps typed text and caret");
    app.autoBcc.update({ autoBccEnabled: false });
    const attempts = draft.attempts + other.attempts;
    await settle();
    assert(draft.attempts + other.attempts === attempts, "changing settings cancels remaining additions");
  });
  await test("rejected commit is never retried", async () => {
    const draft = compose({ reject: true }); await settle();
    draft.form.append(element("span")); await settle(); assert(draft.attempts === 1, "bounded attempt");
  });
  await test("SPA replaces main pane; reply and forward discovered without focus", async () => {
    const next = element("div", { role: "main", id: "workspace" });
    document.getElementById("workspace").replaceWith(next); await settle();
    const reply = compose({ mode: "reply", focus: false }); const forward = compose({ mode: "forward", focus: false }); await settle(); await settle();
    assert(reply.attempts === 1 && forward.attempts === 1, "replacement pane observed");
  });
  await test("closing before insertion cancels work", async () => {
    const draft = compose(); draft.close(); await settle(); assert(draft.attempts === 0, "no detached mutation");
  });
  await test("start/stop are idempotent and preserve removal decisions", async () => {
    const draft = compose(); await settle(); app.autoBcc.start(); app.autoBcc.start();
    draft.chips()[0].remove(); await settle(); app.autoBcc.stop(); app.autoBcc.stop();
    app.autoBcc.start({ autoBccEnabled: true, bccAddress: address }); await settle();
    assert(draft.attempts === 1 && draft.chips().length === 0, "no reinitialization duplicate");
  });
  await test("existing unfinished BCC text is never overwritten", async () => {
    const draft = compose({ initial: { BCC: [] } });
    draft.boxes.BCC.value = "unfinished-user-input"; await settle();
    assert(draft.attempts === 0 && draft.boxes.BCC.value === "unfinished-user-input", "user input preserved");
    draft.boxes.BCC.value = "";
    draft.boxes.BCC.dispatchEvent(new Event("input", { bubbles: true })); await settle();
    assert(draft.attempts === 1, "insertion resumes on recipient input event");
  });
  await test("unknown recipient labels fail closed", async () => {
    const draft = compose();
    for (const input of Object.values(draft.boxes)) input.setAttribute("aria-label", "Unknown locale");
    await settle(); assert(draft.attempts === 0 && draft.reveals === 0, "no guessed recipient control");
  });
  await test("reply expansion never restores focus into another compose", async () => {
    let other;
    const reply = compose({ mode: "reply", onExpand: () => { other = compose(); } });
    await settle();
    assert(reply.attempts === 1 && other.attempts === 1, "both drafts handled");
    assert(document.activeElement === other.boxes.To, "later compose keeps focus");
  });
  await test("disabling during header expansion cancels and restores focus", async () => {
    const reply = compose({ mode: "reply", onExpand: () => {
      app.autoBcc.update({ autoBccEnabled: false });
    } });
    await settle();
    assert(reply.attempts === 0, "pending insertion cancelled");
    assert(document.activeElement === reply.editor, "original caret restored");
    assert(reply.form.style.height === "", "header styling removed on cancellation");
  });
  await test("late-built Gmail shell recovers on focus", async () => {
    app.autoBcc.stop();
    document.getElementById("workspace").remove();
    const wrapper = element("section");
    document.body.append(wrapper);
    app.autoBcc.start({ autoBccEnabled: true, bccAddress: address });
    const next = element("div", { role: "main", id: "workspace" });
    wrapper.append(next);
    const draft = compose(); await settle();
    assert(draft.attempts === 1, "late pane found without polling");
  });
  app.autoBcc.stop();
  app.messageList.stop();
  const failures = log.filter(line => line.startsWith("FAIL")).length;
  result.dataset.failures = String(failures);
  result.dataset.complete = "true";
  result.textContent += `\n\n${log.length - failures}/${log.length} checks passed.`;
})();
