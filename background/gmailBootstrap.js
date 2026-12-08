(() => {
  "use strict";

  const mailbox = /^https:\/\/mail\.google\.com\/mail\/(?:u\/\d+\/)?(?:[?#]|$)/;
  const gmailScripts = chrome.runtime.getManifest().content_scripts.find(group =>
    group.run_at === "document_idle" && group.matches.includes("https://mail.google.com/*"));

  async function activate(tab) {
    if (!Number.isInteger(tab.id) || tab.discarded || tab.status !== "complete" || !mailbox.test(tab.url || "")) return;
    const [probe] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        initialized: globalThis.GmailPro?.contentInitialized === true,
        isMailbox: location.origin === "https://mail.google.com" && /^\/mail\/(?:u\/\d+\/)?$/.test(location.pathname)
      })
    });
    if (!probe?.documentId || !probe.result?.isMailbox || probe.result.initialized) return;
    // Pin both operations to the checked document in case the tab navigates.
    const target = { tabId: tab.id, documentIds: [probe.documentId] };
    await chrome.scripting.insertCSS({ target, files: gmailScripts.css });
    await chrome.scripting.executeScript({ target, files: gmailScripts.js });
  }

  async function activateOpenMailboxes() {
    if (!gmailScripts) return;
    const tabs = await chrome.tabs.query({ url: "https://mail.google.com/mail/*" });
    // Idle Gmail tabs already receive the declarative scripts on their next load.
    // Work in small batches to avoid a burst of startup work across Chrome windows.
    for (let index = 0; index < tabs.length; index += 4) {
      await Promise.allSettled(tabs.slice(index, index + 4).map(activate));
    }
  }

  globalThis.GmailProBootstrap = Object.freeze({ activateOpenMailboxes });
})();
