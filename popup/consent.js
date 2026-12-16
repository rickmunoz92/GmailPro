(() => {
  'use strict';
  const app = globalThis.GmailPro, $ = id => document.getElementById(id);
  const form = $('consent-form'), button = $('accept-terms'), status = $('consent-status');
  const decline = $('decline-consent'), review = $('review-consent'), withdraw = $('withdraw-consent');
  const gmail = 'https://mail.google.com/mail/';
  let busy = false, generation = 0;

  // Keep the exact extension URL used by the worker's sender checks. A toolbar
  // popup has no tab of its own and must never replace the user's active tab.
  const currentTab = chrome.tabs.getCurrent().catch(() => undefined);
  currentTab.then(tab => document.body.classList.toggle('tab-view', !!tab));

  function showView(view) {
    document.body.classList.toggle('onboarding', view === 'review');
    form.hidden = view !== 'review';
    review.hidden = view !== 'paused' && view !== 'unavailable';
    review.textContent = view === 'unavailable' ? 'Try again' : 'Review agreement';
    withdraw.hidden = view !== 'accepted';
    $('consent-title').textContent = {
      review: 'How Gmail Pro works', paused: 'Gmail Pro is paused',
      accepted: 'Your agreement', unavailable: 'Agreement unavailable'
    }[view];
  }
  function render(next) {
    const accepted = next?.accepted === true;
    showView(!next ? 'unavailable' : accepted ? 'accepted' : 'review');
    button.disabled = decline.disabled = busy || !next || accepted;
    status.textContent = accepted ? `Agreement saved ${new Date(next.acceptedAt).toLocaleDateString()}.` : '';
    document.dispatchEvent(new CustomEvent('gmail-pro-consent-status', { detail: next }));
  }
  async function refresh() {
    // The worker broadcasts a change before replying to our own save. Only the
    // explicit submit below should navigate, without first displaying settings.
    if (busy) return;
    const current = ++generation;
    try { const next = await app.consent.getStatus(); if (current === generation) render(next); }
    catch {
      if (current !== generation) return;
      render(null);
      status.textContent = 'Could not check your agreement. Please try again.';
    }
  }
  decline.addEventListener('click', () => {
    showView('paused');
    status.textContent = 'You can close this page. To review your choice later, open Gmail Pro from Chrome’s Extensions menu.';
    review.focus();
  });
  review.addEventListener('click', async () => {
    review.disabled = true;
    await refresh();
    review.disabled = false;
    $('consent-title').focus();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || button.disabled || form.hidden) return;
    busy = true; generation++; button.disabled = decline.disabled = true;
    status.textContent = 'Saving your agreement…';
    let next;
    try {
      next = await app.consent.accept();
      if (next?.accepted !== true) throw new Error('Agreement not confirmed');
    } catch {
      busy = false;
      render({ accepted: false });
      status.textContent = 'Could not save your agreement. Please try again.';
      status.scrollIntoView({ block: 'nearest' });
      return;
    }

    status.textContent = 'Agreement saved. Opening Gmail…';
    try {
      if (await currentTab) {
        location.replace(gmail);
        return;
      }
      await chrome.tabs.create({ url: gmail });
      // Some windows keep the toolbar popup open when another tab opens.
      render(next);
    } catch {
      render(next);
      status.textContent = 'Your agreement is saved. Could not open Gmail automatically. ';
      const link = document.createElement('a');
      link.href = gmail; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.textContent = 'Open Gmail';
      status.append(link);
    } finally { busy = false; }
  });
  withdraw.addEventListener('click', async () => {
    if (busy) return;
    busy = true; generation++; withdraw.disabled = true;
    try {
      const next = await app.consent.withdraw();
      render(next);
      status.textContent = globalThis.GmailProBillingConfig?.free ? 'Gmail Pro is paused. Free access requires no payment. Earlier-purchase management and support remain available.' : 'Gmail Pro is paused. Billing continues until you cancel through Manage subscription or Subscription help.';
    } catch { status.textContent = 'Could not pause Gmail Pro. Try again, or disable the extension in Chrome.'; }
    finally { busy = false; withdraw.disabled = false; button.disabled = decline.disabled = form.hidden; }
  });
  const unsubscribe = app.consent.subscribe(refresh);
  window.addEventListener('pagehide', () => { generation++; unsubscribe(); }, { once: true });
  document.querySelectorAll('[data-legal-link]').forEach(link => { link.href = globalThis.GmailProLegal[link.dataset.legalLink]; });
  refresh();
})();
