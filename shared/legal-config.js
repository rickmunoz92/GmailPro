(() => {
  'use strict';
  // Material revisions need new versions, archived pages, and fresh acceptance.
  const legal = Object.freeze({
    termsVersion: '2026-12-08.1', privacyVersion: '2026-11-30.1',
    termsURL: 'https://gmail-pro.netlify.app/legal/terms-2026-12-08-1',
    privacyURL: 'https://gmail-pro.netlify.app/legal/privacy-2026-11-30-1'
  });
  if (typeof module === 'object' && module.exports) module.exports = legal;
  else globalThis.GmailProLegal = legal;
})();
