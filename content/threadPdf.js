(() => {
  "use strict";
  const app = (globalThis.GmailPro ??= {});
  if (app.threadPdf) return;

  const gmail = "https://mail.google.com";
  const maxBytes = 12 * 1024 * 1024;
  const maxTextLength = 750_000;
  const maxPages = 300;
  const printTimeoutMs = 60_000;
  const tooLarge = "This conversation is too large to save as a PDF. Use Print all in Gmail.";
  const printUnavailable = "Gmail’s printable view couldn’t be loaded. Try Print all in Gmail.";
  const winAnsi = /^[\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]+$/u;
  const blockedNodes = "script, style, template, noscript, iframe, object, embed, svg, [hidden]";
  const blockTags = new Set(["ADDRESS", "BLOCKQUOTE", "BR", "DIV", "H1", "H2", "H3", "HR",
    "LI", "P", "PRE", "SECTION", "TABLE", "TR"]);
  class ExportError extends Error {}
  class PrintViewError extends ExportError {}
  let pending, notice, noticeTimer;

  function status(text, busy = false) {
    clearTimeout(noticeTimer);
    if (!text) {
      notice?.remove();
      notice = undefined;
      return;
    }
    if (!notice?.isConnected) {
      notice = document.createElement("div");
      notice.className = "gmail-pro-thread-pdf-notice";
      notice.setAttribute("role", "status");
      document.body.append(notice);
    }
    notice.textContent = text;
    if (!busy) noticeTimer = setTimeout(() => status(), 7000);
  }

  // Parse Gmail's printable HTML inside a detached template. Only text is read
  // from the inert tree. Images, links, and scripts never become live nodes.
  function printableText(root) {
    const parts = [];
    function read(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        parts.push(node.data.replace(/\s+/gu, " "));
        return;
      }
      if (!(node instanceof HTMLElement) || node.matches(blockedNodes) ||
          node.style.display === "none" || node.style.visibility === "hidden") return;
      const block = blockTags.has(node.tagName);
      if (block) parts.push("\n");
      if (node.tagName === "LI") parts.push("• ");
      if (node.tagName === "IMG" && node.alt.trim()) parts.push(" [" + node.alt.trim() + "] ");
      for (const child of node.childNodes) read(child);
      if (block) parts.push("\n");
      if (node.tagName === "TD" || node.tagName === "TH") parts.push(" ");
    }
    read(root);
    return parts.join("").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function normalizeSubject(value) {
    return value.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .replace(/\s+/gu, " ").trim().normalize();
  }

  function parse(html, { subject, minimumMessages }) {
    const template = document.createElement("template");
    template.innerHTML = html;
    const view = template.content;
    const heading = [...view.querySelectorAll("h1")].find(node =>
      !node.closest("table.message") && normalizeSubject(node.textContent) === subject);
    const title = normalizeSubject(view.querySelector("title")?.textContent || "");
    if (!heading && title !== subject && !title.endsWith(" - " + subject)) {
      throw new PrintViewError("Gmail’s printable view didn’t match this conversation. Try Print all in Gmail.");
    }
    const tables = [...view.querySelectorAll("table.message")]
      .filter(table => !table.parentElement?.closest("table.message"));
    const headingCell = heading?.closest("td");
    const countText = headingCell && normalizeSubject(headingCell.textContent).slice(subject.length).trim();
    const declaredCount = Number(/^(\d+) messages?$/i.exec(countText || "")?.[1]) || 0;
    const expected = Math.max(1, minimumMessages, declaredCount);
    if (tables.length < expected) {
      throw new PrintViewError("Gmail provided " + tables.length + " of " + expected + " printable messages. Try Print all in Gmail.");
    }
    const messages = tables.map(table => {
      const [header, ...bodyRows] = table.rows;
      const [sender, ...details] = [...(header?.cells ?? [])].map(printableText).filter(Boolean);
      if (!sender || !bodyRows.length) {
        throw new PrintViewError("Gmail’s printable view was missing message details. Try Print all in Gmail.");
      }
      return { sender, date: details.join(" · "), text: bodyRows.map(printableText).filter(Boolean).join("\n") };
    });
    return { subject, messages };
  }

  async function getPrintView(url, signal) {
    let reader;
    try {
      const response = await fetch(url, {
        credentials: "same-origin", mode: "same-origin", redirect: "error",
        cache: "no-store", referrerPolicy: "no-referrer", signal
      });
      if (response.status === 400 || response.status === 404) throw new PrintViewError(printUnavailable);
      if (!response.ok || !response.headers.get("content-type")?.startsWith("text/html") || !response.body) {
        throw new ExportError(printUnavailable);
      }
      reader = response.body.getReader();
      const decoder = new TextDecoder();
      const fragments = [];
      let size = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) throw new ExportError(tooLarge);
        fragments.push(decoder.decode(value, { stream: true }));
      }
      return fragments.join("") + decoder.decode();
    } catch (error) {
      if (signal.reason?.name === "TimeoutError") {
        throw new ExportError("Gmail took too long to load this thread for printing. Try again.");
      }
      throw error instanceof ExportError ? error : new ExportError(printUnavailable);
    } finally {
      await reader?.cancel().catch(() => {});
    }
  }

  async function loadThread(conversation, signal) {
    const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(printTimeoutMs)]);
    try {
      return parse(await getPrintView(conversation.primary, requestSignal), conversation);
    } catch (error) {
      if (!(error instanceof PrintViewError) || !conversation.alternate || requestSignal.aborted) throw error;
      status("Checking Gmail’s alternate print view…", true);
      return parse(await getPrintView(conversation.alternate, requestSignal), conversation);
    }
  }

  function wrap(line, fits, graphemes) {
    const lines = [];
    let current = "";
    for (const word of line.split(" ")) {
      const combined = current ? current + " " + word : word;
      if (fits(combined)) {
        current = combined;
        continue;
      }
      if (current) lines.push(current);
      current = "";
      if (fits(word)) {
        current = word;
        continue;
      }
      for (const { segment } of graphemes.segment(word)) {
        if (current && !fits(current + segment)) {
          lines.push(current);
          current = "";
        }
        current += segment;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  async function render(jsPDF, { subject, messages }, signal) {
    if (subject.length + messages.reduce((length, { sender, date, text }) =>
      length + sender.length + date.length + text.length, 0) > maxTextLength) {
      throw new ExportError(tooLarge);
    }
    const pdf = new jsPDF({ format: "letter", unit: "pt", compress: true, putOnlyUsedFonts: true });
    pdf.setProperties({ title: subject, creator: "Gmail Pro" });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    const margin = 48;
    const width = pdf.internal.pageSize.getWidth() - 2 * margin;
    const bottom = pdf.internal.pageSize.getHeight() - margin;
    let y = margin;

    async function nextPage() {
      if (pdf.getNumberOfPages() >= maxPages) throw new ExportError(tooLarge);
      pdf.addPage();
      y = margin;
      // Yield without nesting or relying on timers, which Chrome throttles
      // if the user switches tabs while a long PDF is being built.
      await scheduler.postTask(() => {}, { signal });
      signal.throwIfAborted();
    }

    async function textBlock(text, size, bold = false) {
      pdf.setFont("helvetica", bold ? "bold" : "normal");
      pdf.setFontSize(size);
      const font = (bold ? "bold " : "") + size + "px Arial, sans-serif";
      const leading = size * 1.42;
      for (const paragraph of text.split("\n")) {
        if (!paragraph) {
          y += leading / 2;
          continue;
        }
        const needsCanvas = !winAnsi.test(paragraph);
        if (needsCanvas) context.font = font;
        const lines = wrap(paragraph, line => {
          const textWidth = pdf.getTextWidth(line);
          return (needsCanvas ? Math.max(context.measureText(line).width, textWidth) : textWidth) <= width - 2;
        }, graphemes);
        for (const line of lines) {
          if (y + leading > bottom) await nextPage();
          if (winAnsi.test(line)) {
            pdf.text(line, margin, y + size);
          } else {
            // Let Chrome supply glyphs for scripts and emoji outside the PDF's
            // standard font. Draw just these lines at print resolution.
            context.font = font;
            const imageWidth = Math.ceil(context.measureText(line).width) + 2;
            canvas.width = imageWidth * 3;
            canvas.height = Math.ceil(leading) * 3;
            context.scale(3, 3);
            context.font = font;
            context.textAlign = "left";
            context.fillText(line, 1, size);
            pdf.addImage(canvas, "PNG", margin - 1, y, imageWidth, canvas.height / 3, undefined, "FAST");
          }
          y += leading;
        }
      }
    }

    await textBlock(subject, 21, true);
    for (const { sender, date, text } of messages) {
      if (y + 70 > bottom) await nextPage();
      y += 14;
      pdf.setDrawColor(215, 220, 226);
      pdf.line(margin, y, margin + width, y);
      y += 9;
      await textBlock(sender, 11, true);
      if (date) await textBlock(date, 10);
      y += 6;
      await textBlock(text, 11);
    }
    return pdf.output("blob");
  }

  function download(blob, subject) {
    const clean = subject.replace(/[\\/:*?"<>|\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, " ")
      .replace(/\s+/gu, " ").trim().replace(/^\.+|\.+$/g, "").trim();
    const filename = [...clean].slice(0, 60).join("").trim() || "Gmail thread";
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = filename + ".pdf";
    // An unattached link starts the browser download without adding email
    // subjects or PDF URLs to Gmail's DOM.
    try { link.click(); }
    finally { setTimeout(() => URL.revokeObjectURL(href), 15_000); }
  }

  async function exportThread(jsPDF, conversation, operation) {
    const { signal } = operation;
    try {
      const thread = await loadThread(conversation, signal);
      signal.throwIfAborted();
      status("Building PDF from " + thread.messages.length + " " +
        (thread.messages.length === 1 ? "message…" : "messages…"), true);
      const pdf = await render(jsPDF, thread, signal);
      signal.throwIfAborted();
      download(pdf, thread.subject);
      status("PDF download started.");
    } catch (error) {
      if (!signal.aborted) status(error instanceof ExportError
        ? error.message : "Gmail Pro couldn’t build the PDF. Try Print all in Gmail.");
    } finally {
      if (pending === operation) pending = undefined;
    }
  }

  function printSession(list, accountPath) {
    // Gmail's native clipped-message links already contain the account's
    // print session key. Accept a key only when the link and message agree.
    for (const link of list.querySelectorAll('a[href*="view=lg"][href*="ik="]')) {
      if (link.textContent.trim() !== "View entire message") continue;
      let url;
      try { url = new URL(link.href); }
      catch { continue; }
      const messageId = link.closest(app.selectors.threadMessage)?.dataset.messageId?.replace(/^#/, "");
      const key = url.searchParams.get("ik");
      if (url.origin === gmail && url.pathname === accountPath && url.searchParams.get("view") === "lg" &&
          messageId && url.searchParams.get("permmsgid") === messageId && /^[\w-]{6,64}$/.test(key || "")) return key;
    }
    return null;
  }

  function minimumThreadMessages(thread, legacyId) {
    const S = app.selectors;
    const messageIds = new Set([...thread.list.querySelectorAll(S.threadMessage)]
      .map(message => message.dataset.legacyMessageId));
    // A grouped reading pane can mount only a few replies. Use Gmail's own
    // count when its mailbox row matches the opened thread's legacy ID.
    const main = thread.heading.closest(S.main);
    const identity = [...(main?.querySelectorAll(S.pagingIdentity) ?? [])]
      .find(node => node.dataset.legacyThreadId === legacyId && node.closest(S.readingRow));
    const countText = identity?.closest(S.threadRow)
      ?.querySelector(":scope > td.yX > .yW > .bx0")?.textContent.trim();
    const mailboxCount = Number(/^\(?\s*(\d+)\s*\)?$/.exec(countText || "")?.[1]) || 0;
    return Math.max(messageIds.size, mailboxCount);
  }

  function save(thread, printControl, accountPath) {
    const jsPDF = globalThis.jspdf?.jsPDF;
    const threadId = thread.heading.getAttribute("data-thread-perm-id");
    if (!jsPDF || !/^\/mail\/(?:u\/\d+\/)?$/.test(accountPath) ||
        !/^thread-[fa]:[\w-]{1,128}$/.test(threadId || "")) return false;
    if (!printControl) {
      status("Gmail’s Print all is unavailable for this conversation.");
      return true;
    }
    if (pending) return true;
    const primary = new URL(accountPath, gmail);
    primary.search = new URLSearchParams({ view: "pt", search: "all", permthid: threadId });
    const session = printSession(thread.list, accountPath);
    if (session) primary.searchParams.set("ik", session);
    const legacyId = thread.heading.dataset.legacyThreadId;
    let alternate;
    if (/^[\da-f]{8,32}$/i.test(legacyId || "")) {
      alternate = new URL(primary);
      alternate.searchParams.delete("permthid");
      alternate.searchParams.set("ui", "2");
      alternate.searchParams.set("th", legacyId);
    }
    const minimumMessages = minimumThreadMessages(thread, legacyId);
    const subject = normalizeSubject(thread.heading.textContent) || "(no subject)";
    pending = new AbortController();
    status("Loading the printable thread from Gmail…", true);
    void exportThread(jsPDF, { primary, alternate, subject, minimumMessages }, pending);
    return true;
  }

  function stop() {
    pending?.abort();
    pending = undefined;
    status();
  }

  app.threadPdf = Object.freeze({ save, stop });
})();
