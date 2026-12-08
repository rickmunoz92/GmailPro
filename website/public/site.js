'use strict';
const preview = document.getElementById('product-preview');
for (const button of document.querySelectorAll('[data-preview-theme]')) {
  button.addEventListener('click', () => {
    const theme = button.dataset.previewTheme;
    if (!preview || !['light', 'dark'].includes(theme)) return;
    preview.src = '/assets/gmail-pro-' + theme + '.jpg';
    preview.alt = 'Actual Gmail Pro in ' + theme + ' mode, showing fictional labels, a compact inbox and an open launch-checklist conversation.';
    for (const option of document.querySelectorAll('[data-preview-theme]'))
      option.setAttribute('aria-pressed', String(option === button));
  });
}

const featureDialog = document.getElementById('feature-dialog');
if (featureDialog) {
  const title = document.getElementById('feature-dialog-title');
  const summary = document.getElementById('feature-dialog-summary');
  const guide = document.getElementById('feature-guide');
  let activeTrigger;

  for (const trigger of document.querySelectorAll('.feature-more')) {
    trigger.addEventListener('click', () => {
      const card = trigger.closest('.feature-card');
      activeTrigger = trigger;
      title.textContent = card.querySelector('h3').textContent;
      summary.textContent = card.querySelector('p').textContent;
      guide.replaceChildren(card.querySelector('template').content.cloneNode(true));
      featureDialog.showModal();
      featureDialog.scrollTop = 0;
    });
  }

  featureDialog.addEventListener('close', () => activeTrigger?.focus({ preventScroll: true }));
}
