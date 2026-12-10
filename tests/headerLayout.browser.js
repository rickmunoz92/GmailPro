(async () => {
  'use strict';
  const feature = GmailPro.headerLayout;
  const defaultSettings = GmailPro.settings.defaults;
  const workspace = document.getElementById('workspace'), results = document.getElementById('results');
  const assert = (value, message) => { if (!value) throw Error(message); };
  const rect = node => node.getBoundingClientRect();
  const settle = async () => { for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame); };
  let passes = 0, failures = 0, saved = {}, failSave = false, saveResolve;
  GmailPro.settings = { save: async patch => { if (failSave) throw Error('storage unavailable'); if (saveResolve) await new Promise(resolve => { saveResolve = resolve; }); Object.assign(saved, patch); } };
  function fixture(width = 1400) {
    GmailPro.labelOrder.stop();
    feature.stop(); document.documentElement.className = 'gmail-pro-apple-mail-mode';
    history.replaceState(null, '', '#inbox');
    document.documentElement.dataset.gpTheme = 'dark'; document.documentElement.dataset.gpAccent = 'blue';
    saved = {}; failSave = false; saveResolve = undefined;
    workspace.style.width = `${width}px`;
    workspace.innerHTML = `<div class="w-asV"><header role="banner" id="gb"><button aria-label="Main menu">Menu</button><div class="search-owner"><form role="search"><div gh="sb"><input name="q" aria-label="Search mail"></div><button type="button" aria-label="Advanced search options">Filters</button><table class="gssb_c" style="display:none"><tbody><tr><td role="banner">Synthetic suggestion</td></tr></tbody></table></form></div><button aria-label="Settings">Settings</button></header></div><div class="stage"><nav role="navigation">Mailboxes</nav><main role="main"><div gh="tm"><div gh="mtb"><button>Archive</button><button>Reply</button><button>Third-party action</button></div><div class="Di"><button aria-label="Show more messages">1–50 of 500</button><button>Next</button></div></div><div class="panes"><div class="Nu tf"><div>List</div></div><div class="Nu S3"><div class="ii">Synthetic message <textarea>Draft</textarea></div></div></div></main></div>`;
    const form = workspace.querySelector('form'), input = form.querySelector('input');
    form.addEventListener('submit', e => { e.preventDefault(); form.dataset.submitted = input.value; });
    return { form, input, parent: form.parentElement, shell: workspace.querySelector('.w-asV'), toolbar: workspace.querySelector('[gh=tm]'), actions: workspace.querySelector('[gh=mtb]'), pager: workspace.querySelector('.Di') };
  }
  function searchSortFixture(width = 1400, bareLabel = false) {
    const f = fixture(width);
    history.replaceState(null, '', '#search/in%3Ainbox');
    const owner = document.createElement('div'); owner.className = 'native-search-pager-owner';
    const sort = document.createElement('button'); sort.type = 'button';
    sort.className = 'native-search-order'; sort.tabIndex = 0;
    sort.setAttribute('aria-haspopup', 'true');
    if (!bareLabel) sort.setAttribute('data-idom-class', 'hsirxb');
    sort.innerHTML = '<span class="native-search-order-label"></span><span class="native-search-order-chevron" aria-hidden="true"></span>';
    const buttonLabel = name => bareLabel ? name : 'Showing ' + name.toLowerCase();
    sort.firstElementChild.textContent = buttonLabel('Most relevant');
    const menu = document.createElement('div'); menu.className = 'native-search-order-menu';
    menu.setAttribute('role', 'menu'); menu.hidden = true;
    const choose = name => {
      sort.firstElementChild.textContent = buttonLabel(name);
      menu.hidden = true; sort.setAttribute('aria-expanded', 'false'); sort.focus();
    };
    for (const name of ['Most relevant', 'Most recent']) {
      const item = document.createElement('div'); item.setAttribute('role', 'menuitem');
      item.tabIndex = 0; item.textContent = name;
      item.addEventListener('click', () => choose(name));
      item.addEventListener('keydown', event => { if (event.key === 'Enter') choose(name); });
      menu.append(item);
    }
    let opened = 0;
    const show = () => {
      opened++; menu.hidden = false; sort.setAttribute('aria-expanded', 'true');
      menu.style.left = rect(sort).left + 'px'; menu.style.top = rect(sort).bottom + 'px';
      menu.firstElementChild.focus();
    };
    sort.addEventListener('click', show);
    sort.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') show(); });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape') { menu.hidden = true; sort.setAttribute('aria-expanded', 'false'); sort.focus(); }
    });
    let anchor = sort;
    if (!bareLabel) {
      anchor = document.createElement('div'); anchor.className = 'tB5Jxf-M-X-ql-Jf';
      const buttonOwner = document.createElement('div'), touch = document.createElement('div');
      touch.className = 'bzc-Uw-LV-Zr'; touch.dataset.isTouchWrapper = 'true';
      touch.append(sort); buttonOwner.append(touch);
      const menuOwner = document.createElement('div'); menuOwner.append(menu); anchor.append(buttonOwner, menuOwner);
    } else workspace.append(menu);
    f.pager.style.marginLeft = '0'; owner.append(anchor, f.pager); f.toolbar.append(owner);
    return { ...f, sort, anchor, owner, menu, opened: () => opened };
  }
  function searchClearFixture(f = fixture()) {
    const clear = document.createElement('button');
    clear.type = 'button'; clear.setAttribute('aria-label', 'Clear search');
    clear.innerHTML = '<svg width="24" height="24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    let clears = 0;
    clear.addEventListener('click', event => {
      event.stopPropagation(); // Gmail may stop bubbling after handling its X.
      if (!clear.hasAttribute('data-native-ignore')) { f.input.value = ''; clears++; }
    });
    f.form.append(clear);
    const navigate = (hash, type = 'hashchange') => {
      history.replaceState(null, '', hash); window.dispatchEvent(new Event(type));
    };
    return { ...f, clear, navigate, clears: () => clears };
  }
  function nativeResize() { const stage=workspace.querySelector('.stage'), shell=workspace.querySelector('.w-asV'); if (stage) stage.style.height=`${innerHeight - rect(shell).height}px`; }
  function composeFixture() {
    const f=fixture();
    const nav=workspace.querySelector('nav');
    nav.innerHTML='<div class="aic"><div class="z0"><div gh="cm" role="button" tabindex="0">Compose</div></div></div><div class="mailboxes">Inbox and labels</div>';
    const group=document.createElement('div'); group.className='G-Ni';
    group.innerHTML='<div class="G-as3" role="button" tabindex="0"><span role="checkbox" aria-checked="false">Select</span></div>';
    f.actions.prepend(group);
    return {...f, source:nav.querySelector('[gh=cm]'), composeShell:nav.querySelector('.aic'), mailboxes:nav.querySelector('.mailboxes'), select:group.firstElementChild};
  }
  function refreshFixture() {
    const f = composeFixture(), group = document.createElement('div');
    group.className = 'G-Ni'; group.style.display = 'none';
    group.innerHTML = '<div role="button" act="20" aria-label="Refresh" tabindex="0">Refresh</div>';
    f.actions.append(group);
    return { ...f, refreshGroup: group, refresh: group.firstElementChild };
  }
  function mailboxRow(name, hash = '#label/' + name, depth = 0) {
    const row = document.createElement('div'); row.className = 'aim';
    row.innerHTML = '<div class="TO"><div class="TN"><div class="KCRnif"><svg viewBox="0 0 24 24"><path d="M3 6h12l6 6-6 6H3z"/></svg></div><div class="aio"><span class="nU"><a class="n0" draggable="false"></a></span><div class="bsU">6</div></div></div></div>';
    const line = row.querySelector('.TN'), link = row.querySelector('a');
    line.style.marginLeft = `${depth}px`; link.href = hash; link.textContent = name.split('/').at(-1);
    if (hash.startsWith('#label/')) {
      const menu = document.createElement('div'); menu.dataset.labelName = name; menu.setAttribute('aria-haspopup', 'menu'); line.append(menu);
    }
    return row;
  }
  function mailboxFixture(expanded = false) {
    const f = composeFixture(), nav = workspace.querySelector('nav');
    f.mailboxes.outerHTML = '<div class="V3"><div class="nM"><div class="aic"></div><div class="yJ system"><div class="ajl" aria-labelledby="system-heading"><h2 id="system-heading">Labels</h2><div class="wT"><div class="n3"><div class="byl"><div class="TK"></div></div></div><div class="n6"><span gh="mll" role="button" tabindex="0" aria-label="More labels">More</span></div><div class="extra" style="display:none"><div class="n3"></div></div></div></div></div><div class="aAw"><span class="aAv" role="heading">Labels</span><div class="aAu" role="button" aria-label="Create new label" tabindex="0">+</div></div><div class="yJ labels"><div class="ajl" aria-labelledby="label-heading"><h2 id="label-heading">Labels</h2><div class="wT"><div class="n3"><div gh="cl"><div class="TK"></div></div></div><div class="n6"><span gh="mll" role="button" tabindex="0" aria-label="More labels">More</span></div><div class="extra" style="display:none"><div class="n3"></div></div></div></div></div></div></div>';
    const root = nav.querySelector('.nM'), system = root.querySelector('.system'), labels = root.querySelector('.labels');
    const inbox = mailboxRow('Inbox', '#inbox'); inbox.firstElementChild.classList.add('nZ');
    system.querySelector('.TK').append(inbox, ...['Starred', 'Snoozed', 'Sent', 'Scheduled', 'Drafts', 'Categories'].map(name => mailboxRow(name, '#' + name.toLowerCase())));
    labels.querySelector('.TK').append(...['Mgr', 'Projects', 'Projects/Child', 'Internal'].map(name => mailboxRow(name, '#label/' + name, name.includes('/') ? 12 : 0)));
    const toggles = [system, labels].map(section => section.querySelector('[gh=mll]'));
    for (const [index, section] of [system, labels].entries()) {
      const toggle = toggles[index], extra = section.querySelector('.extra');
      toggle.addEventListener('click', () => {
        const open = extra.style.display === 'none'; extra.style.display = open ? '' : 'none';
        toggle.setAttribute('aria-label', (open ? 'Less' : 'More') + ' labels'); toggle.textContent = open ? 'Less' : 'More';
        if (open && !extra.querySelector('.aim')) {
          if (index) extra.firstElementChild.innerHTML = '<div gh="cl"><div class="TK"></div></div>';
          const list = index ? extra.querySelector('.TK') : extra.firstElementChild;
          for (const name of index ? ['Hidden'] : ['Important', 'All Mail', 'Spam', 'Trash', 'Social', 'Updates', 'Forums', 'Promotions']) list.append(mailboxRow(name, index ? '#label/' + name : '#' + name.toLowerCase()));
          if (!index) for (const name of ['Manage subscriptions', 'Manage labels', 'Create new label']) {
            const action = document.createElement('button'); action.textContent = name; list.append(action);
          }
        }
      });
      if (expanded) toggle.click();
    }
    return {...f, nav, root, system, labels, inbox, toggles, title:root.querySelector('.aAv'), list:labels.querySelector('.TK')};
  }
  function aiMailboxFixture(dashboard = false) {
    const f = mailboxFixture(), ai = document.createElement('div');
    ai.className = 'CL u7KLgd';
    ai.innerHTML = '<div class="KCRnif"><svg class="ai-native-outline" viewBox="0 0 24 24"><path d="M4 11h5l3 4 3-4h5v9H4zM12 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/></svg></div><div class="KCRnif"><svg class="ai-native-filled" viewBox="0 0 24 24"><path d="M4 11h5l3 4 3-4h5v9H4zM12 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/></svg></div><a class="CK" href="?usp=installed_webapp#aiinbox">AI Inbox</a><div class="DkLnYc"></div>';
    f.system.querySelector('.wT > .n3').append(ai);
    const main = workspace.querySelector('main'), normal = [...main.childNodes];
    const showAI = () => {
      history.replaceState(null, '', '#aiinbox'); ai.classList.add('VDSZAf'); f.inbox.firstElementChild.classList.remove('nZ');
      main.replaceChildren(); const dashboard = document.createElement('div'); dashboard.className = 'Siz9fe';
      dashboard.innerHTML = '<div class="k4Xpje"><h2>Synthetic AI Inbox</h2><p>Suggested to-dos and topics stay owned by Gmail.</p><button>Refresh AI Inbox</button></div>';
      main.append(dashboard); window.dispatchEvent(new PopStateEvent('popstate'));
    };
    const showInbox = () => {
      history.replaceState(null, '', '#inbox'); ai.classList.remove('VDSZAf'); f.inbox.firstElementChild.classList.add('nZ');
      main.replaceChildren(...normal); window.dispatchEvent(new PopStateEvent('popstate'));
    };
    if (dashboard) showAI();
    return { ...f, ai, main, showAI, showInbox };
  }
  function integratedMailboxFixture() {
    const f = mailboxFixture();
    const rail = document.createElement('div'); rail.className = 'aeN WR'; rail.setAttribute('role', 'navigation');
    rail.style.cssText = 'width:72px;min-width:72px;max-width:72px;flex:none';
    rail.innerHTML = '<a role="link" aria-label="Mail">Mail</a><a role="link" aria-label="Chat">Chat</a><a role="link" aria-label="Meet">Meet</a>';
    const frame = document.createElement('div'); frame.className = 'aqn'; frame.style.cssText = 'width:256px;flex:none';
    f.nav.removeAttribute('role'); f.nav.className = 'aBO'; f.nav.style.cssText = 'width:256px;box-sizing:border-box';
    f.source.removeAttribute('gh'); f.source.className = 'T-I T-I-KE L3';
    f.composeShell.style.height = '60px';
    f.nav.replaceWith(frame); frame.append(f.nav); frame.before(rail);
    workspace.querySelector('[aria-label="Main menu"]').setAttribute('aria-expanded', 'true');
    return { ...f, rail, frame };
  }
  function addLabelFilters(f) {
    const filters=document.createElement('div');
    filters.className='native-label-filters'; filters.setAttribute('role','toolbar');
    filters.setAttribute('aria-label','search refinement');
    filters.innerHTML='<button type="button">From</button><button type="button">Has attachment</button>';
    const row=document.createElement('div'); row.className='native-mail-action-row';
    // Gmail nests pagination separately from the action group inside this row.
    const pagerOwner=document.createElement('div'); pagerOwner.className='native-pager-owner';
    pagerOwner.append(f.pager); row.append(f.actions,pagerOwner);
    f.toolbar.classList.add('native-label-toolbar'); f.toolbar.prepend(filters,row);
    return {filters,row};
  }
  function captionFixture(hash = '#inbox', name = 'Inbox', total = '500') {
    const f = fixture(); history.replaceState(null, '', hash);
    const selected = document.createElement('div'); selected.className = 'TO nZ';
    const link = document.createElement('a'); link.className = 'n0'; link.href = hash; link.textContent = name;
    selected.append(link); workspace.querySelector('nav').append(selected);
    const range = f.pager.querySelector('[aria-label="Show more messages"]');
    range.setAttribute('role', 'button');
    range.innerHTML = `<span class="ts">1</span>–<span class="ts">50</span> of <span class="ts">${total}</span>`;
    const list = workspace.querySelector('.Nu.tf'); list.style.display = 'flex'; list.style.flexDirection = 'column';
    list.firstElementChild.style.flexShrink = '0';
    return { ...f, range, list, link };
  }
  function spacedListFixture(hash = '#inbox', name = 'Inbox') {
    const f = captionFixture(hash, name);
    // Native Gmail shares spare space between list sections. Include its short
    // content, hidden loading section, and footer so caption placement is real.
    f.list.style.justifyContent = 'space-between';
    f.list.innerHTML = '<div class="ae4" style="height:96px;flex:none">Synthetic conversations</div><div class="zchc9b" style="display:none;margin-top:auto;height:30px">Loading</div><div role="contentinfo" class="l2" style="height:16px;flex:none;margin:16px 0">Synthetic footer</div>';
    return { ...f, content: f.list.querySelector('.ae4'), loading: f.list.querySelector('.zchc9b'), footer: f.list.querySelector('[role="contentinfo"]') };
  }
  function loadingFixture() {
    const f = captionFixture();
    const nav = workspace.querySelector('nav'); nav.replaceChildren();
    const inbox = mailboxRow('Inbox', '#inbox'); inbox.firstElementChild.classList.add('nZ');
    const rows = ['Projects/Alpha', 'Projects/Beta'].map(name => mailboxRow(name));
    nav.append(inbox, ...rows);
    for (const row of [inbox, ...rows]) row.querySelector('a.n0').target='_top';
    const inboxSlot=document.createElement('div'); inboxSlot.className='nL aif'; inboxSlot.style.display='none';
    inbox.querySelector('.TN').append(inboxSlot);
    for (const row of rows) {
      const menu = row.querySelector('[data-label-name]'), slot = document.createElement('div');
      slot.className = 'nL'; slot.style.cssText='display:none;width:20px;height:20px;flex:0 0 20px';
      menu.style.cssText='width:20px;height:20px'; menu.innerHTML='<div class="p6">⋮</div>';
      menu.before(slot); slot.append(menu);
    }
    f.list.innerHTML='<div class="ae4"><table role="grid"><tbody><tr role="row"><td><div role="link"><span data-thread-id="inbox-thread" data-legacy-thread-id="inbox-legacy">Synthetic conversation</span></div></td></tr></tbody></table></div><div class="zchc9b" style="display:none;height:24px">Native loading</div>';
    const identity = () => f.list.querySelector('[data-thread-id]');
    const nativeSelect = row => {
      for (const selected of nav.querySelectorAll('.TO.nZ')) selected.classList.remove('nZ');
      row.firstElementChild.classList.add('nZ');
      history.replaceState(null, '', row.querySelector('a').getAttribute('href'));
      window.dispatchEvent(new Event('hashchange'));
    };
    for (const row of [inbox, ...rows]) row.addEventListener('click', event => {
      if (event.target.closest('.nL')) return;
      event.preventDefault(); if (!row.hasAttribute('data-native-ignore')) nativeSelect(row);
    });
    const click = row => row.querySelector('a').click();
    const commit = (id='loaded-thread') => identity().setAttribute('data-thread-id', id);
    const busy = value => { f.list.querySelector('.zchc9b').style.display=value ? '' : 'none'; };
    return {...f, nav, inbox, alpha:rows[0], beta:rows[1], identity, nativeSelect, click, commit, busy};
  }
  const spinner = () => document.querySelector('.gmail-pro-mailbox-spinner');
  window.addEventListener('resize', nativeResize);
  const start = async (collapsed = false) => { feature.start({appleMailModeEnabled:true, headerCollapsed:collapsed}); await settle(); };
  const control = name => document.querySelector(`[data-gp-header-action="${name}"]`);
  async function idleHeader(frames = 120) {
    let writes = 0, resizes = 0;
    const resized = () => resizes++;
    const observer = new MutationObserver(records => { writes += records.length; });
    observer.observe(workspace, { subtree: true, childList: true, attributes: true,
      attributeFilter: ['data-gp-header-collapsed', 'data-gp-header-toolbar', 'data-gp-compose-relocated', 'style'] });
    window.addEventListener('resize', resized);
    try { for (let i = 0; i < frames; i++) await new Promise(requestAnimationFrame); }
    finally { observer.disconnect(); window.removeEventListener('resize', resized); }
    assert(writes === 0 && resizes === 0, `idle layout stays settled (${writes} mutations, ${resizes} resizes)`);
  }
  const testFilter = new URLSearchParams(location.search).get('case');
  async function test(name, run) {
    if (testFilter && !name.includes(testFilter)) return;
    try { await run(); passes++; results.textContent += `PASS ${name}\n`; }
    catch (error) { failures++; results.textContent += `FAIL ${name}: ${error.message}\n`; }
    finally { feature.stop(); GmailPro.labelOrder.stop(); workspace.querySelectorAll('.ZF-Av').forEach(node=>node.remove()); }
  }
  if (new URLSearchParams(location.search).has('preview')) {
    if (new URLSearchParams(location.search).has('aiinbox')) {
      aiMailboxFixture(new URLSearchParams(location.search).has('dashboard'));
      GmailPro.labelOrder.start({customLabelOrderEnabled:true,customLabelOrder:['label/Mgr','label/Projects','label/Internal']});
    } else if (new URLSearchParams(location.search).has('mailboxes')) mailboxFixture();
    else fixture(Number(new URLSearchParams(location.search).get('width')) || 1400);
    await start(defaultSettings.headerCollapsed); results.hidden=true; return;
  }
  results.textContent = '';
  await test('document cursor updates do not refresh header geometry; layout updates still do', async () => {
    fixture(); await start(); await settle();
    const original = document.body.getAttribute('style'), query = document.querySelectorAll; let refreshes = 0;
    document.querySelectorAll = function(selector) {
      if (selector === GmailPro.selectors.headerBanner) refreshes++;
      return query.call(this,selector);
    };
    try {
      for (let i=0;i<4;i++) { document.body.style.cursor = i % 2 ? '' : 'grabbing'; await settle(); }
      assert(refreshes === 0, 'native drag cursor does not trigger header discovery or geometry reads');
      document.body.style.paddingLeft = '1px'; await settle();
      assert(refreshes > 0, 'real document layout changes still refresh the header');
    } finally {
      delete document.querySelectorAll;
      if (original === null) document.body.removeAttribute('style'); else document.body.setAttribute('style',original);
    }
  });
  await test('native Refresh stays beside Select all with original pointer and keyboard handlers', async () => {
    const f = refreshFixture(), nativeParent = f.refreshGroup.parentElement;
    let calls = 0;
    f.refresh.addEventListener('click', () => calls++);
    f.refresh.addEventListener('keydown', event => { if (event.key === 'Enter') calls++; });
    feature.start({ ...defaultSettings, appleMailModeEnabled: true }); await settle();
    assert(f.select.parentElement.nextElementSibling === f.refreshGroup, 'Refresh immediately follows Select all');
    assert(f.refreshGroup.parentElement === nativeParent, 'native action groups remain siblings');
    assert(f.refreshGroup.nextElementSibling?.classList.contains('gmail-pro-toolbar-compose'), 'Compose follows Refresh');
    assert(f.refresh.checkVisibility(), 'native hidden wrapper is revealed');
    const bounds = rect(f.refresh);
    assert(f.refresh.contains(document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)), 'Refresh receives pointer hits');
    f.refresh.click(); f.refresh.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    assert(calls === 2, 'native handlers retained without duplicate dispatch');
    f.refreshGroup.style.display = 'none'; f.refresh.setAttribute('aria-disabled', 'true'); await settle();
    assert(f.refresh.checkVisibility() && f.refresh.getAttribute('aria-disabled') === 'true', 'Gmail still owns disabled state');
    feature.stop();
    assert(f.refreshGroup.parentElement === nativeParent && !f.refresh.checkVisibility(), 'native position and visibility restored');
    assert(!workspace.querySelector('[data-gp-toolbar-refresh]'), 'presentation marker removed');
  });
  await test('Refresh recovers native toolbar clones and remains idle', async () => {
    const f = refreshFixture(); feature.start({ ...defaultSettings, appleMailModeEnabled: true }); await settle();
    const replacement = f.actions.cloneNode(true); f.actions.replaceWith(replacement); await settle();
    const source = replacement.querySelector('[act="20"]'), group = source.closest('.G-Ni');
    assert(source.checkVisibility() && replacement.querySelector('.G-as3').parentElement.nextElementSibling === group, 'rebuilt toolbar uses one live native Refresh');
    assert(replacement.querySelectorAll('[data-gp-toolbar-refresh]').length === 1, 'single presentation owner');
    let writes = 0; const observer = new MutationObserver(records => writes += records.length);
    observer.observe(workspace, { attributes: true, childList: true, subtree: true }); await settle(); observer.disconnect();
    assert(writes === 0, 'unchanged toolbar is idle');
    source.remove(); await settle();
    assert(!workspace.querySelector('[data-gp-toolbar-refresh]'), 'missing native source releases presentation');
  });
  await test('ambiguous Refresh controls retain native behavior', async () => {
    const f = refreshFixture(); f.actions.append(f.refreshGroup.cloneNode(true));
    feature.start({ ...defaultSettings, appleMailModeEnabled: true }); await settle();
    assert(!workspace.querySelector('[data-gp-toolbar-refresh]'), 'ambiguous sources are not moved or revealed');
  });
  await test('mailbox scroll edge stays seamless beneath the logo in both themes and restores on mode OFF', async () => {
    const f = composeFixture(), nav = workspace.querySelector('nav'), pane = document.createElement('div');
    pane.className = 'V3';
    pane.style.height = '164px'; pane.style.overflowY = 'auto';
    f.mailboxes.style.height = '500px'; pane.append(f.mailboxes); nav.append(pane);
    pane.addEventListener('scroll', () => pane.classList.toggle('adh', pane.scrollTop > 0));
    await start(true);
    for (const theme of ['dark', 'light']) {
      document.documentElement.dataset.gpTheme = theme;
      for (const offset of [0, 80, pane.scrollHeight]) {
        pane.scrollTop = offset; await settle();
        const style = getComputedStyle(pane);
        assert((pane.scrollTop > 0) === pane.classList.contains('adh'), 'native scroll state applied');
        assert(style.borderTopColor === 'rgba(0, 0, 0, 0)' && style.boxShadow === 'none', `${theme} scroll edge has no visible border or shadow`);
        assert(style.borderTopWidth === '1px', 'native border geometry preserved');
      }
    }
    assert(pane.scrollTop > 0 && pane.scrollHeight > pane.clientHeight, 'mailboxes still scroll');
    assert(getComputedStyle(nav).borderInlineEndWidth === '1px' && getComputedStyle(f.toolbar).borderBottomWidth === '1px', 'pane and toolbar dividers retained');
    feature.stop(); document.documentElement.classList.remove('gmail-pro-apple-mail-mode');
    assert(getComputedStyle(pane).borderTopColor === 'rgba(255, 255, 255, 0.2)' && getComputedStyle(pane).boxShadow !== 'none', 'native scroll decoration restores');
  });
  await test('Mailboxes header, label-style Inbox and collapsed More preserve native row ownership', async () => {
    const f = mailboxFixture(), parent = f.inbox.parentElement, rows = [...f.list.children]; await start(true);
    const more = f.root.querySelector('.gmail-pro-mailboxes-more'), mgr = f.list.firstElementChild;
    assert(f.title.textContent === 'Mailboxes' && rect(f.title).top >= rect(f.composeShell).bottom, 'header beneath logo');
    assert(rect(f.inbox).top >= rect(f.title).bottom && Math.abs(rect(f.inbox).bottom - rect(mgr).top) < 1, 'Inbox directly above Mgr');
    assert(getComputedStyle(f.inbox.querySelector('.KCRnif')).display === 'none' && getComputedStyle(f.inbox.querySelector('.TN'), '::before').content !== 'none', 'filled label icon');
    assert(rect(more).top >= rect(f.list).bottom && more.getAttribute('aria-expanded') === 'false', 'single More beneath labels');
    assert(rect(f.system.querySelector('a[href="#starred"]')).height === 0, 'extra links collapsed by default');
    assert(f.inbox.parentElement === parent && rows.every((node, i) => f.list.children[i] === node), 'Gmail owns original parent and label sequence');
    f.inbox.querySelector('.bsU').textContent = '12'; await settle();
    assert(f.inbox.querySelector('.bsU').textContent === '12' && f.inbox.querySelector('.TO').classList.contains('nZ'), 'native count and selection retained');
  });
  await test('AI Inbox defaults below Mailboxes and above Inbox with the original native link', async () => {
    const f = aiMailboxFixture(), parent = f.ai.parentElement, href = f.ai.querySelector('a').href;
    GmailPro.labelOrder.start({customLabelOrderEnabled:true, customLabelOrder:['label/Mgr','label/Internal','label/Projects']});
    await start();
    assert(rect(f.ai).top >= rect(f.title).bottom && rect(f.ai).bottom === rect(f.inbox).top, 'AI Inbox below heading, directly above Inbox');
    assert(f.ai.parentElement === parent && f.ai.querySelector('a').href === href, 'native link, query and parent preserved');
    assert(rect(f.list.children[3]).top < rect(f.list.children[1]).top, 'preexisting label order preserved');
    assert(rect(f.system.querySelector('a[href="#starred"]')).height === 0, 'More remains collapsed');
    for (const theme of ['dark','light']) for (const selected of [false,true]) {
      document.documentElement.dataset.gpTheme = theme; f.ai.classList.toggle('VDSZAf',selected); await settle();
      if (selected) assert(getComputedStyle(f.ai).backgroundColor === getComputedStyle(f.inbox.firstElementChild).backgroundColor, 'AI and Inbox share selected mailbox skin');
      const glyph = f.ai.querySelector(selected ? '.ai-native-filled' : '.ai-native-outline');
      assert(getComputedStyle(glyph).backgroundColor === getComputedStyle(f.ai.querySelector('a')).color && getComputedStyle(glyph).opacity === '1', 'AI tag matches its label at full opacity in both themes and selection states');
      assert(Math.abs(rect(f.ai.querySelector('a')).left-rect(f.inbox.querySelector('a')).left)<1, 'AI label aligns with Inbox despite native hidden icon wrapper');
    }
  });
  await test('AI Inbox reorders by keyboard around Inbox and whole label branches and survives restart', async () => {
    const f = aiMailboxFixture(), original = [...f.list.children];
    GmailPro.labelOrder.start({customLabelOrderEnabled:true,customLabelOrder:['label/Mgr','label/Projects','label/Internal']}); await start();
    assert(GmailPro.labelOrder.edit(), 'organizer opens with flattened native label list'); await settle();
    const handle = () => f.ai.querySelector('.gmail-pro-label-handle');
    for (let i=0;i<3;i++) { handle().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true})); await settle(); }
    assert(rect(f.ai).top === rect(original[2]).bottom && rect(f.ai).bottom === rect(original[3]).top, 'AI can follow a complete parent/child branch');
    assert(original.every((node,i)=>f.list.children[i]===node), 'Gmail flat label sequence never moved');
    assert(saved.customLabelOrder.includes('mailbox/aiinbox') && saved.customLabelOrder.includes('mailbox/inbox'), 'mailbox and label order persist together');
    const order = [...saved.customLabelOrder];
    handle().dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await settle();
    feature.stop(); GmailPro.labelOrder.stop();
    GmailPro.labelOrder.start({customLabelOrderEnabled:true,customLabelOrder:order}); await start();
    assert(rect(f.ai).top === rect(original[2]).bottom, 'saved position reapplies on startup');
    assert(GmailPro.labelOrder.edit(), 'organizer reopens'); await settle(); failSave=true;
    handle().dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true,cancelable:true})); await settle();
    assert(rect(f.ai).top === rect(original[2]).bottom && workspace.querySelector('[role="status"]').textContent.includes('Couldn’t save'), 'failed save keeps previous placement');
  });
  await test('AI Inbox supports cold load and round trip without restoring Gmail header or sidebar', async () => {
    const f = aiMailboxFixture(true); GmailPro.labelOrder.start({customLabelOrderEnabled:false,customLabelOrder:[]}); await start(true);
    assert(rect(f.shell).height === 0 && f.form.hasAttribute('data-gp-toolbar-search'), 'AI cold load honors collapsed header');
    const brand=f.composeShell.querySelector('.gmail-pro-sidebar-brand'), more=f.root.querySelector('.gmail-pro-mailboxes-more');
    assert(brand && f.main.querySelectorAll('.gmail-pro-ai-toolbar').length===1 && rect(f.ai).bottom===rect(f.inbox).top, 'AI chrome and default sidebar apply');
    assert(f.main.querySelectorAll('[gh="mtb"], .Di').length===0, 'AI dashboard needs no simulated message actions or pager');
    const originalDashboard=f.main.querySelector('.Siz9fe');
    window.dispatchEvent(new Event('resize')); await settle();
    assert(f.main.querySelector('.Siz9fe')===originalDashboard && f.composeShell.querySelector('.gmail-pro-sidebar-brand')===brand, 'resize preserves native dashboard and logo');
    control('toggle').click(); await settle(); assert(rect(f.shell).height>0 && saved.headerCollapsed===false, 'AI header can explicitly expand');
    control('toggle').click(); await settle(); assert(rect(f.shell).height===0 && saved.headerCollapsed===true, 'AI header can collapse again');
    f.showInbox(); await settle();
    assert(!workspace.querySelector('.gmail-pro-ai-toolbar') && f.composeShell.querySelector('.gmail-pro-sidebar-brand')===brand && more.isConnected, 'return to Inbox preserves chrome owners');
    f.showAI(); await settle();
    let writes=0; const watch=new MutationObserver(records=>writes+=records.length); watch.observe(workspace,{subtree:true,childList:true,attributes:true,characterData:true});
    await new Promise(resolve=>setTimeout(resolve,3200)); watch.disconnect();
    assert(rect(f.shell).height===0 && f.root.hasAttribute('data-gp-mailboxes') && writes===0, 'AI stays styled beyond old fallback timeout and remains idle');
    feature.stop();
    assert(!workspace.querySelector('.gmail-pro-ai-toolbar') && !f.ai.hasAttribute('data-gp-ai-inbox') && f.title.textContent==='Labels', 'mode OFF restores native AI view and sidebar');
  });
  await test('AI Inbox pointer reordering, native row replacement and cloned dashboard preserve one chrome owner', async () => {
    const f=aiMailboxFixture(true); GmailPro.labelOrder.start({customLabelOrderEnabled:false,customLabelOrder:[]}); await start(true);
    assert(GmailPro.labelOrder.edit(), 'organizer opens'); await settle();
    const handle=f.ai.querySelector('.gmail-pro-label-handle'), source=rect(handle), target=rect(f.list.children[0]);
    handle.setPointerCapture=()=>{}; handle.hasPointerCapture=()=>false;
    for (const [type,x,y] of [['pointerdown',source.left+2,source.top+2],['pointermove',target.left+40,target.bottom-2],['pointerup',target.left+40,target.bottom-2]]) {
      handle.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:6,isPrimary:true,button:0,clientX:x,clientY:y}));
    }
    await settle(); assert(rect(f.ai).top===rect(f.list.children[0]).bottom, 'native AI row can be dragged after a label');
    const row=f.ai.cloneNode(true); f.ai.replaceWith(row); await settle();
    assert(row.querySelectorAll('.gmail-pro-label-handle').length===1 && rect(row).top===rect(f.list.children[0]).bottom, 'replacement row keeps one handle and saved placement');
    const replacement=f.main.cloneNode(true); f.main.replaceWith(replacement); await settle();
    assert(replacement.querySelectorAll('.gmail-pro-ai-toolbar').length===1 && replacement.querySelectorAll('.gmail-pro-toolbar-compose').length===1, 'cloned dashboard gets one live toolbar and Compose');
    feature.stop(); assert(!replacement.querySelector('.gmail-pro-ai-toolbar'), 'mode OFF removes all cloned AI chrome');
  });
  await test('AI Inbox unknown or ambiguous native dashboard stays usable with native chrome', async () => {
    const f=aiMailboxFixture(true); f.main.firstElementChild.className='unknown-dashboard'; await start();
    assert(!f.root.hasAttribute('data-gp-mailboxes') && !workspace.querySelector('.gmail-pro-ai-toolbar') && rect(f.shell).height>0, 'unsupported dashboard fails safely');
  });
  await test('AI Inbox sidebar survives toolbar Compose pressure, search row and recovery', async () => {
    const f = aiMailboxFixture(true);
    GmailPro.labelOrder.start({customLabelOrderEnabled:true,customLabelOrder:['mailbox/aiinbox','mailbox/inbox','label/Mgr','label/Projects','label/Internal']});
    await start(true);
    const more = f.root.querySelector('.gmail-pro-mailboxes-more'), parent = f.ai.parentElement;
    more.click(); await settle();
    f.actions.style.cssText = 'width:auto;gap:8px;flex:none'; f.select.parentElement.style.gap = '8px';
    for (const button of f.actions.querySelectorAll('button')) button.style.cssText = 'width:80px;flex:none;padding:0';
    workspace.style.width = '750px'; f.showInbox(); await settle();
    const check = () => {
      assert(f.root.hasAttribute('data-gp-mailboxes') && f.ai.hasAttribute('data-gp-ai-inbox'), 'sidebar keeps its independent presentation owner');
      assert(f.title.textContent === 'Mailboxes' && rect(f.ai).bottom === rect(f.inbox).top, 'heading, AI icon row and order remain themed');
      assert(f.root.querySelector('.gmail-pro-mailboxes-more') === more && more.getAttribute('aria-expanded') === 'true', 'same More control and disclosure state retained');
      assert(f.ai.parentElement === parent && Object.keys(saved).length === 0, 'native ownership and saved order unchanged');
    };
    assert(!workspace.querySelector('.gmail-pro-toolbar-compose') && rect(f.source).height > 0, 'crowded toolbar leaves native Compose available');
    assert(f.form.hasAttribute('data-gp-toolbar-search'), 'compact header still fits without optional Compose'); check();
    await idleHeader(); check();
    workspace.style.width = '600px'; await settle();
    assert(f.shell.hasAttribute('data-gp-header-search-row') && rect(f.shell.querySelector('header')).height === 0, 'search remains reachable while the native header stays collapsed'); check();
    f.source.replaceWith(f.source.cloneNode(true)); await settle(); check();
    workspace.style.width = '1400px'; await settle();
    assert(workspace.querySelectorAll('.gmail-pro-toolbar-compose').length === 1, 'Compose recovers once space returns'); check();
    feature.stop();
    assert(!f.root.hasAttribute('data-gp-mailboxes') && !f.ai.hasAttribute('data-gp-ai-inbox') && f.title.textContent === 'Labels', 'mode OFF restores native sidebar');
  });
  await test('AI Inbox sidebar applies on a cold load when toolbar Compose cannot fit', async () => {
    const f = aiMailboxFixture();
    GmailPro.labelOrder.start({customLabelOrderEnabled:false,customLabelOrder:[]});
    f.actions.style.cssText = 'width:auto;gap:8px;flex:none'; f.select.parentElement.style.gap = '8px';
    for (const button of f.actions.querySelectorAll('button')) button.style.cssText = 'width:80px;flex:none;padding:0';
    workspace.style.width = '750px'; await start(true);
    assert(!workspace.querySelector('.gmail-pro-toolbar-compose') && rect(f.source).height > 0, 'native Compose remains available');
    assert(f.root.hasAttribute('data-gp-mailboxes') && f.ai.hasAttribute('data-gp-ai-inbox') && rect(f.ai).bottom === rect(f.inbox).top, 'sidebar applies without ever relocating Compose');
  });
  await test('Inbox replaces both native icon wrappers with one aligned label tab and restores native fallback', async () => {
    for (const iconClass of ['KCRnif', 'qj']) {
      const f = mailboxFixture(), line = f.inbox.querySelector('.TN'), icon = line.querySelector('.KCRnif');
      if (iconClass === 'qj') { icon.className = 'qj'; icon.replaceChildren(); }
      const original = f.inbox.innerHTML, link = line.querySelector('a'), mgr = f.list.firstElementChild.querySelector('a');
      let clicks = 0; link.addEventListener('click', event => { event.preventDefault(); clicks++; });
      await start(true);
      for (const theme of ['dark', 'light']) for (const selected of [false, true]) {
        document.documentElement.dataset.gpTheme = theme;
        f.inbox.firstElementChild.classList.toggle('nZ', selected); await settle();
        const tab = getComputedStyle(line, '::before');
        assert(getComputedStyle(icon).display === 'none' && rect(icon).width === 0, `${iconClass}: native icon hidden in ${theme}, selected=${selected}`);
        assert(tab.content === '""' && tab.width === '20px' && tab.height === '20px' && tab.backgroundColor === getComputedStyle(line).color, 'one label tab follows row color');
        assert(Math.abs(rect(link).left - rect(mgr).left) < 1, 'Inbox text aligns with user labels');
        assert(rect(link).width > 0 && line.querySelector('.bsU').textContent === '6', 'native link and unread count retained');
      }
      link.click(); assert(clicks === 1, 'original Inbox click handler retained');
      f.nav.style.width = '72px'; window.dispatchEvent(new Event('resize')); await settle();
      assert(rect(icon).width > 0 && getComputedStyle(line, '::before').content === 'none', 'compact navigation restores native icon');
      f.nav.style.width = '200px'; window.dispatchEvent(new Event('resize')); await settle();
      assert(rect(icon).width === 0 && getComputedStyle(line, '::before').content === '""', 'expanded navigation restores one label tab');
      feature.stop();
      assert(rect(icon).width > 0 && getComputedStyle(line, '::before').content === 'none' && f.inbox.innerHTML === original, 'mode OFF restores original native row');
    }
  });
  await test('one keyboard-accessible More reveals system links, management actions and hidden labels', async () => {
    const f = mailboxFixture(); await start(); const more = f.root.querySelector('.gmail-pro-mailboxes-more');
    more.focus(); more.click(); await settle();
    assert(more.tagName === 'BUTTON' && more.getAttribute('aria-expanded') === 'true' && more.textContent === 'Less', 'native button keyboard semantics');
    for (const link of f.system.querySelectorAll('a')) assert(rect(link).height > 0, `${link.textContent} visible`);
    const starred = f.system.querySelector('a[href="#starred"]');
    assert(rect(starred).top >= rect(more).bottom, 'standard links follow More');
    assert(rect(f.labels.querySelector('.extra a')).top >= rect(more).bottom, 'hidden labels are in More');
    let clicks = 0; const action = f.system.querySelector('.extra button'); action.addEventListener('click', () => clicks++); action.click();
    assert(clicks === 1 && [...f.system.querySelectorAll('.extra button')].every(node => rect(node).height > 0), 'original management actions work');
    more.click(); await settle(); assert(rect(starred).height === 0 && rect(f.labels.querySelector('.extra a')).height === 0, 'Less collapses all extras');
    feature.stop(); assert(f.toggles.every(node => node.getAttribute('aria-label') === 'More labels'), 'extension-owned disclosure restored');
  });
  await test('collapsed system mailboxes measure without native reveal writes and restore through More', async () => {
    const f=mailboxFixture(true);await start();
    const hidden=[...f.system.querySelectorAll('.aim')].filter(node=>node!==f.inbox);
    const targets=hidden.flatMap(node=>[node,node.querySelector('.TO'),node.querySelector('.TN')]);
    const before=targets.map(node=>node.getAttribute('style'));
    let revealWrites=0;
    for(let pass=0;pass<3;pass++)for(const node of targets){
      if(getComputedStyle(node).display==='none'){
        const {display,position,visibility}=node.style;
        node.style.visibility='hidden';node.style.position='absolute';node.style.display='inline';revealWrites+=3;
        void node.offsetWidth;
        node.style.display=display;node.style.position=position;node.style.visibility=visibility;revealWrites+=3;
      } else void node.offsetWidth;
      assert(rect(node).width===0&&rect(node).height===0&&!node.checkVisibility({visibilityProperty:true}),'no hidden hit area or accessible content');
    }
    assert(revealWrites===0 && targets.every((node,i)=>node.getAttribute('style')===before[i]),'native measurement needs no reveal/restore writes');
    const more=f.root.querySelector('.gmail-pro-mailboxes-more');more.click();await settle();
    assert(hidden.every(node=>rect(node).height>0&&node.checkVisibility({visibilityProperty:true})),'More restores native rows');
    more.click();await settle();assert(hidden.every(node=>rect(node).height===0),'Less restores collapsed boxes');
    feature.stop();assert(hidden.every(node=>rect(node).height>0),'OFF restores the initial native expanded state');
  });
  await test('saved label ordering, nested branches and organizer coexist with Inbox', async () => {
    const f = mailboxFixture(), nodes = [...f.list.children];
    GmailPro.labelOrder.start({customLabelOrderEnabled:true, customLabelOrder:['label/Mgr','label/Internal','label/Projects'], sidebarHiddenSublabels:[]});
    await start();
    assert(rect(f.inbox).bottom === rect(nodes[0]).top && rect(nodes[3]).top < rect(nodes[1]).top, 'Inbox and saved label ordering coexist');
    assert(nodes.every((node, i) => f.list.children[i] === node) && rect(nodes[1]).bottom === rect(nodes[2]).top, 'native sequence and nested group retained');
    assert(f.title.parentElement.querySelector('.gmail-pro-label-organize') && f.title.parentElement.querySelector('[aria-label="Create new label"]'), 'heading controls retained');
    assert(GmailPro.labelOrder.edit(), 'organizer opens'); await settle();
    assert(f.root.hasAttribute('data-gp-mailboxes') && f.list.querySelectorAll('.gmail-pro-label-handle').length === 4, 'organizer works in flattened wrappers');
  });
  await test('mode OFF restores headings and disclosures; compact navigation keeps native layout', async () => {
    const f = mailboxFixture(true), parents = [...f.root.children]; await start();
    assert(!f.root.hasAttribute('data-gp-mailboxes-open'), 'defaults collapsed despite native expanded state');
    feature.stop(); assert(f.title.textContent === 'Labels' && !f.root.querySelector('.gmail-pro-mailboxes-more'), 'native headings and controls restored');
    assert(f.toggles.every(node => node.getAttribute('aria-label') === 'Less labels') && parents.every((node,i) => f.root.children[i] === node), 'original expanded state and DOM order restored');
    f.nav.style.width = '72px'; await start(); assert(!f.root.hasAttribute('data-gp-mailboxes'), 'compact layout stays native');
    f.nav.style.width = '200px'; window.dispatchEvent(new Event('resize')); await settle(); assert(f.root.hasAttribute('data-gp-mailboxes'), 'expanded layout recovers');
  });
  await test('sidebar replacement and repeated refresh keep one More and remain idle', async () => {
    const f = mailboxFixture(); await start(); f.root.replaceWith(f.root.cloneNode(true)); await settle();
    const root = f.nav.querySelector('.nM');
    assert(root.hasAttribute('data-gp-mailboxes') && root.querySelectorAll('.gmail-pro-mailboxes-more').length === 1, 'cloned sidebar recovered');
    let writes = 0; const observer = new MutationObserver(records => writes += records.length); observer.observe(root,{childList:true,subtree:true,attributes:true,characterData:true});
    window.dispatchEvent(new Event('resize')); await settle(); observer.disconnect(); assert(writes === 0, 'unchanged sidebar refresh writes nothing');
    feature.stop(); assert(root.querySelector('.aAv').textContent === 'Labels', 'cloned heading restores original wording');
  });
  await test('native Inbox and section rebuilds preserve an open More and original disclosure states', async () => {
    const f = mailboxFixture(); await start(); const more = f.root.querySelector('.gmail-pro-mailboxes-more'); more.focus(); more.click(); await settle();
    f.inbox.replaceWith(f.inbox.cloneNode(true)); await settle();
    assert(f.root.hasAttribute('data-gp-mailboxes-open') && f.root.querySelector('.gmail-pro-mailboxes-more').getAttribute('aria-expanded') === 'true', 'Inbox replacement keeps More open');
    assert(document.activeElement === f.root.querySelector('.gmail-pro-mailboxes-more'), 'keyboard focus follows the replacement toggle');
    const replacement = f.system.cloneNode(true), toggle = replacement.querySelector('[gh=mll]');
    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-label') === 'Less labels';
      toggle.setAttribute('aria-label', (expanded ? 'More' : 'Less') + ' labels');
      replacement.querySelector('.extra').style.display = expanded ? 'none' : '';
    });
    f.system.replaceWith(replacement); await settle();
    assert(f.root.hasAttribute('data-gp-mailboxes-open') && f.root.querySelectorAll('.gmail-pro-mailboxes-more').length === 1, 'section replacement keeps one open toggle');
    feature.stop(); assert([...f.root.querySelectorAll('[gh=mll]')].every(node=>node.getAttribute('aria-label') === 'More labels'), 'initial native disclosure restored even after a rebuilt section');
  });
  await test('unknown sidebar structure leaves native mailbox controls usable', async () => {
    const f = mailboxFixture(); f.system.querySelector('.wT').append(document.createElement('div')); await start();
    assert(!f.root.hasAttribute('data-gp-mailboxes') && f.title.textContent === 'Labels' && rect(f.inbox).height > 0, 'unsupported topology stays native');
  });
  await test('ignored native More actions never retry on header refresh and allow a new user gesture', async () => {
    const f = mailboxFixture(); let attempts = 0;
    f.toggles[0].addEventListener('click', event => { attempts++; event.stopImmediatePropagation(); }, true);
    await start(); const more = f.root.querySelector('.gmail-pro-mailboxes-more'); more.click(); await settle();
    window.dispatchEvent(new Event('resize')); await settle();
    assert(attempts === 1 && rect(f.system.querySelector('a[href="#starred"]')).height > 0, 'one bounded native attempt, primary links usable');
    more.click(); more.click(); await settle(); assert(attempts === 2, 'new explicit opening can retry');
  });
  await test('Compose icon follows selection and frees the native sidebar row', async () => {
    const f=composeFixture(), originalTop=rect(f.mailboxes).top; let clicks=0;
    f.source.addEventListener('click',()=>clicks++);
    await start(true);
    const icon=document.querySelector('.gmail-pro-toolbar-compose');
    assert(f.select.nextElementSibling===icon,'Compose immediately follows Select');
    assert(Math.abs(rect(icon).top+rect(icon).height/2-rect(f.select).top-rect(f.select).height/2)<0.5,'Compose aligned with native checkbox');
    assert(icon.getAttribute('aria-label')==='Compose' && icon.title==='Compose','accessible name and tooltip');
    assert(icon.querySelector('svg') && !icon.textContent,'icon-only presentation');
    assert(rect(f.mailboxes).top<originalTop,'mailboxes move up');
    icon.click(); assert(clicks===1,'one native Compose activation');
    feature.stop(); assert(!icon.isConnected && rect(f.composeShell).height>0,'native sidebar and controls restored');
    assert(f.source.isConnected && !f.composeShell.hasAttribute('data-gp-compose-relocated'),'original button retained');
  });
  await test('Compose recovers after native button and toolbar replacement', async () => {
    const f=composeFixture(); await start();
    const replacement=f.source.cloneNode(true); f.source.replaceWith(replacement); await settle();
    let clicks=0; replacement.addEventListener('click',()=>clicks++);
    document.querySelector('.gmail-pro-toolbar-compose').click(); assert(clicks===1,'replacement receives action');
    f.toolbar.replaceWith(f.toolbar.cloneNode(true)); await settle();
    assert(document.querySelectorAll('.gmail-pro-toolbar-compose').length===1,'one Compose after toolbar replacement');
    window.dispatchEvent(new Event('hashchange')); await settle();
    assert(document.querySelectorAll('.gmail-pro-toolbar-compose').length===1,'one Compose after navigation');
  });
  await test('sidebar wordmark is centered, accent-aware, opens settings, and cleans up', async () => {
    const f=composeFixture(); await start(true);
    const brand=document.querySelector('.gmail-pro-sidebar-brand');
    assert(brand.textContent==='Gmail Pro' && brand.getAttribute('aria-label')==='Open Gmail Pro settings','named wordmark');
    assert(getComputedStyle(brand).fontSize==='21px' && rect(f.composeShell).height===44,'compact popup-sized branding');
    assert(Math.abs(rect(brand).left+rect(brand).width/2-rect(f.composeShell).left-rect(f.composeShell).width/2)<0.5,'centered in sidebar');
    const before=getComputedStyle(brand.querySelector('span')).color;
    document.documentElement.dataset.gpAccent='purple';
    assert(getComputedStyle(brand.querySelector('span')).color!==before,'Pro follows accent');
    const original=globalThis.chrome; let request;
    globalThis.chrome={runtime:{sendMessage:async message=>{request=message;return {ok:true};}}};
    try { brand.click(); await settle(); assert(request?.type==='gmail-pro-open-settings' && !brand.disabled,'settings bridge activated'); }
    finally { globalThis.chrome=original; }
    feature.stop(); assert(!brand.isConnected && getComputedStyle(f.source.parentElement).display!=='none','branding removed and native Compose restored');
  });
  await test('missing selection or unsafe sidebar restores native Compose', async () => {
    const f=composeFixture(); await start(); f.select.remove(); await settle();
    assert(!document.querySelector('.gmail-pro-toolbar-compose') && rect(f.composeShell).height>0,'missing selection restores Compose');
    const replacement=document.createElement('div'); replacement.className='G-as3'; replacement.setAttribute('role','button'); replacement.innerHTML='<span role="checkbox">Select</span>'; f.actions.prepend(replacement);
    f.source.after(document.createElement('button')); await settle();
    assert(!document.querySelector('.gmail-pro-toolbar-compose') && rect(f.composeShell).height>0,'mixed sidebar content never hidden');
  });
  await test('Compose survives compact search and restores when toolbar space is unsafe', async () => {
    const f=composeFixture(); workspace.style.width='1000px'; await start(true);
    assert(document.querySelector('.gmail-pro-toolbar-compose') && !control('search').hidden,'Compose and compact search coexist');
    control('search').click(); await settle(); control('close').click(); await settle();
    assert(document.activeElement===control('search'),'compact focus returns correctly');
    f.actions.style.width='1100px'; await settle();
    assert(!document.querySelector('.gmail-pro-toolbar-compose') && rect(f.composeShell).height>0,'native Compose restored when space is unsafe');
    let mutations=0; const observer=new MutationObserver(records=>{mutations+=records.length;});
    observer.observe(f.actions,{childList:true,subtree:true}); await settle(); observer.disconnect();
    assert(mutations===0,'unsafe layout does not repeatedly add/remove Compose');
  });
  await test('Phish Alert bitmap is neutral in both themes and restores on mode OFF', async () => {
    const f=fixture(), host=document.createElement('div'); host.className='inboxsdk__button'; host.dataset.tooltip='Phish Alert';
    host.innerHTML='<img class="inboxsdk__button_iconImg" alt="Phish Alert">'; f.actions.append(host);
    const img=host.firstElementChild;
    await start(); assert(getComputedStyle(img).filter.includes('grayscale(1)'),'dark neutral tint');
    document.documentElement.dataset.gpTheme='light'; assert(getComputedStyle(img).filter.includes('invert(0.4)'),'light neutral tint');
    document.documentElement.classList.remove('gmail-pro-apple-mail-mode'); assert(getComputedStyle(img).filter==='none','native branding restored');
  });
  await test('native form stays in its parent and fits between actions and pager', async () => {
    const f=fixture(); await start();
    assert(f.form.parentElement===f.parent,'same parent');
    assert(rect(f.form).left>=rect(f.actions).right,'search after actions');
    assert(rect(f.form).right<rect(f.pager).left,'search before pager');
    assert(rect(f.form).height===36,'compact 36px field');
    assert(rect(f.form).top>=rect(f.toolbar).top,'within toolbar');
    assert(control('toggle').getAttribute('aria-expanded')==='true','expanded by default');
    const r=rect(f.input); assert(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===f.input,'native input receives hits');
    assert(Math.abs(r.top+r.height/2-rect(f.form).top-18)<0.5,'plain startup input centered');
  });
  await test('native padded icons and absolutely positioned text stay vertically centered', async () => {
    const f=fixture();
    f.form.querySelector('[gh=sb]').innerHTML='<table class="native-search-table"><tbody><tr><td><table><tbody><tr><td class="gsib_a"><div><input name="q" aria-label="Search mail"><input aria-hidden="true" class="ghost"></div></td></tr></tbody></table></td></tr></tbody></table>';
    f.form.querySelector('button').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18"/></svg>';
    await start(true);
    const input=f.form.querySelector('input'), icon=f.form.querySelector('svg');
    assert(rect(icon).left>=rect(f.form).left && rect(icon).right<=rect(f.form).right,'icon stays inside field');
    const centered=()=>{ const center=rect(f.form).top+18; for (const node of [input,icon]) assert(Math.abs(rect(node).top+rect(node).height/2-center)<0.5,'contents centered in search row'); };
    centered();
    f.form.querySelector('.gssb_c').style.display='table'; await settle(); centered();
    feature.stop(); assert(getComputedStyle(icon).paddingTop==='8px','native icon padding restored');
    assert(getComputedStyle(input.parentElement).height==='0px','native input wrapper restored');
  });
  await test('cramped toolbar fits one compact search button without resetting the header', async () => {
    const f = fixture(830); await start(true);
    assert(rect(f.shell).height === 0 && f.form.hasAttribute('data-gp-toolbar-search'), 'header stays collapsed at the former fit/reject boundary');
    assert(!control('search').hidden, 'one compact search button fits');
    assert(rect(control('search')).left >= rect(f.actions).right + 8, 'search clears native actions');
    assert(rect(control('search')).right + 8 <= rect(f.pager).left, 'search clears native pagination');
    await idleHeader();
  });
  await test('cramped toolbar hides only the arrow and restores it when widened', async () => {
    const f = fixture(); await start(true); const controls = control('toggle').parentElement;
    control('toggle').focus(); workspace.style.width = '800px'; await settle();
    assert(rect(f.shell).height === 0 && control('toggle').hidden, 'crowding hides the arrow without expanding Gmail');
    assert(control('toggle').parentElement === controls && controls.isConnected, 'persistent header controls survive');
    assert(getComputedStyle(f.toolbar).paddingRight === '0px', 'hidden arrow releases its space');
    assert(document.activeElement === control('search'), 'hidden arrow hands focus to visible search');
    assert(Object.keys(saved).length === 0, 'resize does not save a preference');
    await idleHeader();
    workspace.style.width = '1400px'; await settle();
    assert(!control('toggle').hidden && rect(f.shell).height === 0, 'widening restores the arrow and saved collapsed state');
    await idleHeader();
  });
  await test('cramped pinned native control hides the arrow without restoring the layout', async () => {
    const f = fixture(), split = document.createElement('button');
    split.style.cssText = 'position:absolute;right:0;width:32px;height:32px'; split.textContent = 'Split pane';
    f.toolbar.append(split); await start(true);
    assert(rect(f.shell).height === 0 && control('toggle').hidden, 'native right-edge action only hides the arrow');
    assert(getComputedStyle(f.toolbar).paddingRight === '0px', 'native padding is retained');
    assert(document.elementFromPoint(rect(split).left + 16, rect(split).top + 16) === split, 'native action retains its hit target');
    await idleHeader();
  });
  await test('native layout reactions do not restart cramped padding probes or fallback', async () => {
    for (const width of [800, 700]) {
      const f = fixture(width); let revision = 0;
      // Native chrome can react to toolbar style changes by updating its own
      // layout styles. Those notifications must not perpetuate our fit probes.
      const native = new MutationObserver(() => {
        f.actions.style.setProperty('--native-layout-revision', String(++revision));
      });
      native.observe(f.toolbar, {attributes:true, attributeFilter:['style']});
      try { await start(true); await idleHeader(); }
      finally { native.disconnect(); }
    }
  });
  await test('search sorting stays native and idle during an unfit fallback, then recovers', async () => {
    const f = searchSortFixture(700); let revision = 0;
    const native = new MutationObserver(() => f.actions.style.setProperty('--native-layout-revision', String(++revision)));
    native.observe(f.toolbar, {attributes:true, attributeFilter:['style']});
    try {
      await start(true);
      assert(f.shell.hasAttribute('data-gp-header-search-row') && f.form.getAttribute('data-gp-toolbar-search') === 'field', 'search gets its own row without showing the native banner');
      assert(!document.documentElement.hasAttribute('data-gp-search-sort-active'), 'sort remains native when search cannot fit in the toolbar');
      await idleHeader();
      workspace.style.width = '1400px'; await settle();
      assert(f.form.hasAttribute('data-gp-toolbar-search') && rect(f.shell).height === 0 && f.sort.hasAttribute('data-gp-search-sort'), 'widening restores search, sorting and saved collapse');
      await idleHeader();
    } finally { native.disconnect(); }
  });
  await test('failed layout recovers when native sort becomes recognizable without a resize', async () => {
    const f = searchSortFixture(840);
    f.sort.firstElementChild.textContent = 'Unsupported order'; await start(true);
    assert(f.shell.hasAttribute('data-gp-header-search-row') && !f.sort.hasAttribute('data-gp-search-sort'), 'unknown wide native sort leaves the toolbar unchanged');
    f.sort.firstElementChild.textContent = 'Showing most relevant'; await settle();
    assert(f.form.getAttribute('data-gp-toolbar-search') === 'field' && rect(f.shell.querySelector('header')).height === 0 &&
      f.sort.hasAttribute('data-gp-search-sort'), 'recognized native sort returns beside the visible field');
    await idleHeader();
  });
  await test('search width stays fixed across selection actions and uses compact fallback', async () => {
    const f=fixture(); await start();
    assert(rect(f.form).width===360,'fixed field width');
    f.actions.style.width='600px'; await settle();
    assert(control('search').hidden && rect(f.form).width===360,'more actions do not shrink field');
    f.actions.style.width='620px'; await settle();
    assert(!control('search').hidden,'right-edge arrow reservation compacts search before actions overlap');
    f.actions.style.width='760px'; await settle();
    assert(!control('search').hidden,'crowded toolbar uses icon');
    control('search').click(); await settle();
    assert(rect(f.form).width===360,'compact overlay retains width when it fits');
    f.actions.style.width='360px'; await settle();
    assert(control('search').hidden && rect(f.form).width===360,'cleared selection restores same width');
  });
  await test('collapse reclaims pane height and retains search accessibility', async () => {
    const f=fixture(); await start(); const before=rect(workspace.querySelector('.Nu')).height, original=rect(f.shell).height;
    control('toggle').click(); await settle();
    assert(saved.headerCollapsed===true,'saved collapse');
    assert(rect(f.shell).height===0,'no reserved header space');
    assert(rect(workspace.querySelector('.Nu')).height>=before+original-1,'pane gains header height');
    assert(getComputedStyle(f.form).visibility==='visible','search visible');
    assert(getComputedStyle(workspace.querySelector('[aria-label=Settings]')).visibility==='hidden','header controls hidden');
    assert(!f.form.closest('[aria-hidden=true],[inert]'),'no inaccessible ancestor');
    control('toggle').click(); await settle(); assert(rect(f.shell).height===original,'height restored');
  });
  await test('Gemini remains available in the expanded header', async () => {
    const f = fixture(), header = f.shell.querySelector('header');
    const gemini = document.createElement('button');
    gemini.setAttribute('aria-label', 'Ask Gemini');
    gemini.textContent = 'Gemini';
    header.append(gemini);
    await start();
    const box = rect(gemini);
    assert(box.width > 0 && gemini.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)), 'native Gemini button receives pointer input');
    control('toggle').click(); await settle();
    assert(getComputedStyle(gemini).visibility === 'hidden', 'Gemini follows the collapsed header');
    control('toggle').click(); await settle();
    assert(getComputedStyle(gemini).visibility === 'visible', 'Gemini returns when the header expands');
  });
  function headerToolsFixture({ withGemini = true } = {}) {
    const f = fixture(), banner = f.shell.querySelector('header');
    const group = document.createElement('div');
    group.className = 'bGJ';
    group.innerHTML = '<div class="FI"><a role="button" tabindex="0" aria-label="Settings" aria-haspopup="true" aria-expanded="false"><svg width="24" height="24"></svg></a></div>';
    const settingsOwner = group.firstElementChild, settings = settingsOwner.firstElementChild;
    const geminiOwner = document.createElement('div');
    geminiOwner.className = 'Zmxtcf';
    geminiOwner.innerHTML = '<span><button aria-label="Ask Gemini"><span aria-hidden="true">Color logo</span></button></span>';
    const gemini = geminiOwner.querySelector('button');
    if (withGemini) group.append(geminiOwner);
    banner.querySelector('[aria-label="Settings"]').replaceWith(group);
    return { ...f, group, settingsOwner, settings, geminiOwner, gemini };
  }
  await test('toolbar header tools use native hit targets and theme colors in both header states', async () => {
    const f = headerToolsFixture();
    const split = document.createElement('button');
    split.textContent = 'Split pane';
    split.style.cssText = 'width:32px;height:32px;flex:none';
    f.toolbar.append(split);
    let settingsClicks = 0, geminiClicks = 0, splitClicks = 0;
    f.settings.addEventListener('click', () => settingsClicks++);
    f.gemini.addEventListener('click', () => geminiClicks++);
    split.addEventListener('click', () => splitClicks++);
    await start(true);
    const colors = [];
    const accent = document.createElement('span');
    accent.hidden = true;
    accent.style.color = 'var(--gp-accent-ui)';
    f.shell.append(accent);
    assert(f.shell.querySelectorAll('[aria-label="Settings"], [aria-label="Ask Gemini"]').length === 2, 'one native button per action');
    for (const theme of ['dark', 'light']) {
      document.documentElement.dataset.gpTheme = theme;
      for (const collapsed of [true, false]) {
        await settle();
        assert((rect(f.shell).height === 0) === collapsed, 'native header follows its preference');
        const gear = rect(f.settings), gemini = rect(f.gemini), arrow = rect(control('toggle'));
        assert(gear.y === arrow.y && gemini.y === arrow.y, 'native buttons align with the arrow');
        assert(gear.right + 8 === gemini.left && gemini.right + 8 === arrow.left, 'order is Settings, Gemini, arrow');
        assert(rect(f.pager).right + 8 <= gear.left && rect(split).right + 8 <= gear.left, 'tools clear paging and split controls');
        assert(rect(f.form).right + 8 <= rect(f.pager).left, 'toolbar search clears paging');
        for (const node of [f.settings, f.gemini, split]) {
          const box = rect(node);
          const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          assert(node.contains(hit), `${node.getAttribute('aria-label') || node.textContent} owns its hit target (hit ${hit?.tagName}.${hit?.className})`);
          hit.click();
        }
        const glyph = getComputedStyle(f.gemini, '::after');
        assert(glyph.maskImage !== 'none' && getComputedStyle(f.settings, '::after').maskImage !== 'none', 'both toolbar glyphs have a paint source');
        const iconColor = glyph.backgroundColor;
        assert(iconColor === getComputedStyle(f.settings, '::after').backgroundColor, 'Gemini and Settings share the monochrome foreground');
        assert(getComputedStyle(control('toggle').querySelector('svg')).stroke === getComputedStyle(accent).color, 'chevron uses the selected accent');
        assert(f.settings.parentElement === f.settingsOwner && f.gemini.parentElement.parentElement === f.geminiOwner, 'native ancestry stays intact');
        colors.push(iconColor);
        control('toggle').click();
      }
    }
    assert(new Set(colors).size === 2, 'foreground updates with the theme');
    const chevron = control('toggle').querySelector('svg'), blue = getComputedStyle(chevron).stroke;
    document.documentElement.dataset.gpAccent = 'purple';
    assert(getComputedStyle(chevron).stroke === getComputedStyle(accent).color && getComputedStyle(chevron).stroke !== blue, 'chevron updates with a new accent');
    assert(settingsClicks === 4 && geminiClicks === 4 && splitClicks === 4, 'original handlers receive one click per gesture');
  });
  await test('toolbar header tools adapt to unavailable Gemini and rebuilt native controls', async () => {
    const f = headerToolsFixture({ withGemini: false });
    await start(true);
    assert(f.toolbar.style.getPropertyValue('--gp-header-toolbar-reserve') === '88px', 'only Settings and arrow reserve space');
    assert(rect(f.settings).right + 8 === rect(control('toggle')).left, 'no blank Gemini slot');
    f.group.append(f.geminiOwner); await settle();
    assert(rect(f.gemini).right + 8 === rect(control('toggle')).left, 'late native Gemini is adopted');
    const clone = f.geminiOwner.cloneNode(true);
    f.geminiOwner.replaceWith(clone);
    const toolbar = f.toolbar.cloneNode(true);
    f.toolbar.replaceWith(toolbar);
    await settle();
    assert(!f.geminiOwner.hasAttribute('data-gp-header-tool') && !f.geminiOwner.style.getPropertyValue('--gp-header-tool-left'), 'detached native tool is restored');
    assert(getComputedStyle(clone.querySelector('button'), '::after').maskImage !== 'none', 'rebuilt native control has its icon');
    assert(!f.toolbar.hasAttribute('data-gp-header-toolbar') && toolbar.style.getPropertyValue('--gp-header-toolbar-reserve') === '128px', 'reservation follows the replacement toolbar');
    feature.stop();
    assert(!f.group.querySelector('[data-gp-header-tool]'), 'mode OFF restores native controls');
    assert(rect(f.shell).height > 0 && !toolbar.hasAttribute('data-gp-header-toolbar'), 'mode OFF releases header geometry');
  });
  await test('toolbar header tools yield space and preserve the saved collapse preference', async () => {
    const f = headerToolsFixture();
    const split = document.createElement('button');
    split.textContent = 'Split pane';
    split.style.cssText = 'width:32px;height:32px;flex:none';
    f.toolbar.append(split);
    await start(true);
    assert(f.group.querySelectorAll('[data-gp-header-tool]').length === 2, 'Settings and Gemini fit in a wide toolbar');
    f.gemini.focus();
    workspace.style.width = '920px';
    split.style.cssText = 'position:absolute;right:0;width:32px;height:32px';
    await settle();
    assert(control('toggle').hidden && rect(f.shell).height === 0, 'crowding hides the arrow without showing the full header');
    assert(!f.group.querySelector('[data-gp-header-tool]') && getComputedStyle(f.gemini).visibility === 'hidden', 'optional actions do not revive the header');
    assert(!control('search').hidden && document.activeElement === control('search'), 'search remains reachable and receives focus from a hidden action');
    assert(Object.keys(saved).length === 0, 'resizing does not write a preference');

    workspace.style.width = '1400px';
    split.style.right = '56px';
    await settle();
    assert(!f.group.querySelector('[data-gp-header-tool]') && !control('toggle').hidden, 'arrow returns before the group can fit');
    control('toggle').click(); await settle();
    assert(getComputedStyle(f.settings).visibility === 'visible' && getComputedStyle(f.gemini).visibility === 'visible', 'arrow exposes native actions in the full header');
    workspace.style.width = '920px';
    split.style.right = '0'; await settle();
    assert(control('toggle').hidden && rect(f.shell).height > 0 && saved.headerCollapsed === false, 'crowding also honors explicit expansion');
    workspace.style.width = '1400px';
    split.style.cssText = 'width:32px;height:32px;flex:none'; await settle();
    assert(rect(f.shell).height > 0 && f.group.querySelectorAll('[data-gp-header-tool]').length === 2, 'toolbar tools return without collapsing the header');
    control('toggle').click(); await settle();
    assert(rect(f.shell).height === 0 && saved.headerCollapsed === true, 'the restored arrow can collapse the header again');
    await idleHeader(12);
  });
  await test('full Settings keeps the toolbar after the mailbox transition expires', async () => {
    const f = headerToolsFixture(), mail = f.toolbar.closest('main');
    const page = document.createElement('div');
    page.style.cssText = 'flex:1;min-width:0';
    page.innerHTML = `<div class="aeH"><div class="f2">
      <div class="qZ" style="height:48px;box-sizing:border-box;display:flex;align-items:center">
        <div class="du"><h2 class="dt">Settings</h2></div>
      </div>
      <div class="fY" role="tablist"><button role="tab">General</button><button role="tab">Advanced</button></div>
      </div></div><div class="AO"><div class="Tm"><main class="v9" role="main"><input aria-label="Fixture setting"></main></div></div>`;
    const title = page.querySelector('.qZ'), tabs = page.querySelector('[role="tablist"]');
    await start(true);
    location.hash = '#settings/general';
    mail.replaceWith(page);
    await settle();
    await new Promise(resolve => setTimeout(resolve, 3200));
    const check = () => {
      assert(rect(f.shell).height === 0 && title.hasAttribute('data-gp-header-toolbar'), 'Settings owns a persistent collapsed header');
      assert(rect(f.gemini).bottom < rect(tabs).top && rect(f.gemini).right + 8 === rect(control('toggle')).left, 'Gemini and the arrow fit in the title row above the tabs');
      assert(f.form.hasAttribute('data-gp-toolbar-search'), 'Gmail search stays accessible');
    };
    check();
    location.hash = '#settings/advanced'; await settle(); check();
    feature.stop(); await start(true); check();
    location.hash = '#inbox'; page.replaceWith(mail); await settle();
    assert(rect(f.shell).height === 0 && f.toolbar.hasAttribute('data-gp-header-toolbar') && !title.hasAttribute('data-gp-header-toolbar'), 'Inbox reclaims its layout and releases the Settings title');
    assert(Object.keys(saved).length === 0, 'navigation never saves a header preference');
  });
  await test('docked Gemini fits beside the reading pane and clears the Workspace toggle', async () => {
    fixture();
    const layout = document.createElement('div');
    layout.className = 'bkL';
    layout.style.cssText = 'display:flex;width:900px';
    layout.innerHTML = `<div class="bkK" style="flex:1;min-width:0"><main role="main">
      <div gh="tl" class="Nm" style="display:flex">
        <div class="Nu tf" style="min-width:360px;flex:1 0 0">List</div><div class="Nt" style="width:5px"></div>
        <div class="Nu S3" style="min-width:344px;flex:3 0 0">Reading</div>
      </div></main></div><div class="nH"><div class="aUx" style="display:flex">
        <div class="GYfbG" style="width:260px;margin-inline:16px">
          <div class="MxSLJe" aria-label="Gemini"><div class="aHij0b-aLs" style="height:200px;background:white">
            <div class="zVSmpd"><div role="combobox" aria-label="Ask Gemini" style="color:var(--gm3-sys-color-on-surface)">Prompt</div></div>
          </div></div>
        </div><div class="bAw" style="width:16px"><div class="brC-dA-I-Jw">
          <div class="brC-dA-I" role="button" aria-label="Show side panel">Rail</div>
        </div></div>
      </div></div>`;
    workspace.replaceChildren(layout);
    const panel = layout.querySelector('.aHij0b-aLs'), rail = layout.querySelector('.bAw');
    const mail = layout.querySelector('.bkK'), reading = layout.querySelector('.Nu.S3');
    const prompt = panel.querySelector('[role="combobox"]');
    const carrier = panel.closest('.aUx').parentElement;
    assert(rect(panel).left === rect(mail).right && rect(panel).right <= rect(rail).left, 'Gemini meets the mail pane and stays clear of the rail');
    assert(rect(rail).width === 32 && rect(reading).right <= rect(mail).right, 'rail hit width is reserved and reading does not clip');
    assert(getComputedStyle(panel).backgroundColor === 'rgb(35, 41, 43)' && getComputedStyle(prompt).color === 'rgb(222, 224, 226)', 'Gemini uses dark surface and text tokens');
    assert(getComputedStyle(carrier).backgroundColor === getComputedStyle(panel).backgroundColor, 'the dock and its bottom inset share a surface');
    document.documentElement.dataset.gpTheme = 'light';
    assert(getComputedStyle(panel).backgroundColor === 'rgb(255, 255, 255)' && getComputedStyle(panel).colorScheme === 'normal', 'light mode keeps the native light palette');
    panel.closest('.GYfbG').classList.add('j1GQLc');
    assert(rect(rail).width === 16 && getComputedStyle(reading).minWidth === '344px', 'closed dock releases its layout even while Gmail keeps its markup mounted');
    panel.closest('.GYfbG').classList.remove('j1GQLc');
    document.documentElement.classList.remove('gmail-pro-apple-mail-mode');
    assert(rect(rail).width === 16 && getComputedStyle(reading).minWidth === '344px', 'mode OFF restores native geometry');
  });
  await test('right split fills Gmail viewport despite a cached main height', async () => {
    const f=fixture(), main=f.toolbar.closest('main'), viewport=document.createElement('div');
    viewport.className='Tm'; viewport.style.cssText='flex:1;height:calc(100vh - 16px)';
    main.before(viewport); viewport.append(main); main.style.height='calc(100vh - 80px)';
    main.querySelector('.panes').classList.add('Nr','Nm');
    await start(true); assert(Math.abs(rect(main).bottom-rect(viewport).bottom)<1,'main fills measured viewport');
    feature.stop(); assert(main.style.height==='calc(-80px + 100vh)' || main.style.height==='calc(100vh - 80px)','native height preserved');
    assert(!main.hasAttribute('data-gp-header-main'),'override removed');
  });
  await test('saved collapse is applied at startup', async () => { const f=fixture(); await start(true); assert(rect(f.shell).height===0,'saved choice'); assert(Object.keys(saved).length===0,'no startup write'); });
  await test('default startup collapses the header and an explicit expanded choice survives restart', async () => {
    const f = fixture(); feature.start({...defaultSettings, appleMailModeEnabled:true}); await settle();
    assert(rect(f.shell).height === 0 && control('toggle').getAttribute('aria-expanded') === 'false', 'collapsed default reaches the native shell');
    assert(control('toggle').getAttribute('aria-label') === 'Expand Gmail header' && Object.keys(saved).length === 0, 'accessible expand action without startup writes');
    control('toggle').click(); await settle();
    assert(saved.headerCollapsed === false && rect(f.shell).height > 0, 'manual expansion saves');
    feature.stop(); feature.start({...defaultSettings, ...saved, appleMailModeEnabled:true}); await settle();
    assert(rect(f.shell).height > 0 && control('toggle').getAttribute('aria-expanded') === 'true', 'saved expanded choice survives restart');
  });
  await test('header arrow stays at the far right without covering paging or split controls', async () => {
    for (const width of [1400, 1000]) {
      const f = fixture(width), split = document.createElement('button');
      split.textContent = 'Split pane'; split.style.cssText = 'width:32px;height:32px;flex:none';
      f.toolbar.style.paddingRight = '16px'; f.toolbar.append(split);
      let clicks = 0; split.addEventListener('click', () => clicks++);
      await start(true);
      const check = () => {
        const arrow = rect(control('toggle')), bar = rect(f.toolbar);
        assert(Math.abs(arrow.right - (bar.right - 8)) < .5, 'arrow aligns to the right edge');
        assert(rect(f.pager).right + 8 <= arrow.left && rect(split).right + 8 <= arrow.left, 'native paging and split controls clear the arrow');
        assert(control('toggle').contains(document.elementFromPoint(arrow.left + 16, arrow.top + 16)), 'arrow owns its hit target');
        assert(Math.abs(arrow.top + 16 - bar.top - bar.height / 2) < 1, 'arrow centered on native action row');
      };
      for (const theme of ['light', 'dark']) {
        document.documentElement.dataset.gpTheme = theme; await settle(); check();
        control('toggle').click(); await settle(); check();
      }
      if (width === 1000) {
        control('search').click(); await settle(); check();
        assert(rect(f.form).right + 8 <= rect(f.pager).left, 'compact search clears native pager');
        control('close').click(); await settle(); check();
      }
      split.click(); assert(clicks === 1, 'native split handler remains attached');
      const replacement = f.toolbar.cloneNode(true); f.toolbar.replaceWith(replacement); await settle();
      assert(!f.toolbar.hasAttribute('data-gp-header-toolbar') && !f.toolbar.style.getPropertyValue('--gp-header-toolbar-padding-right'), 'detached toolbar reservation released');
      assert(getComputedStyle(replacement).paddingRight === '48px', 'cloned toolbar keeps exactly one reserved slot');
      assert(Math.abs(rect(control('toggle')).right - rect(replacement).right + 8) < .5, 'arrow follows rebuilt toolbar');
      feature.stop();
      assert(!replacement.hasAttribute('data-gp-header-toolbar') && getComputedStyle(replacement).paddingRight === '16px', 'mode OFF restores native padding');
    }
  });
  await test('a pinned right-edge native action hides the arrow and later releases it', async () => {
    const f = fixture(), split = document.createElement('button');
    split.textContent = 'Split pane'; split.style.cssText = 'position:absolute;right:0;width:32px;height:32px';
    f.toolbar.append(split); await start(true);
    assert(control('toggle').hidden && rect(f.shell).height === 0, 'right-edge action only hides the arrow');
    assert(getComputedStyle(f.toolbar).paddingRight === '0px', 'hidden arrow releases reserved spacing');
    split.style.cssText = 'width:32px;height:32px;flex:none'; await settle();
    assert(control('toggle') && rect(f.shell).height === 0 && rect(split).right + 8 <= rect(control('toggle')).left, 'native row recovers when a trailing slot fits');
  });
  await test('responsive sweep preserves preferences and settles at every layout boundary', async () => {
    for (const collapsed of [true, false]) {
      const f = fixture(1920); await start(collapsed);
      const check = async width => {
        workspace.style.width = `${width}px`; await settle();
        const active = f.form.hasAttribute('data-gp-toolbar-search');
        assert(Object.keys(saved).length === 0, `${width}px: resizing never changes saved preferences`);
        if (!active) {
          assert(rect(f.shell).height > 0 && !f.toolbar.hasAttribute('data-gp-header-toolbar'), `${width}px: native fallback releases owned layout`);
          return 'native';
        }
        if (f.shell.hasAttribute('data-gp-header-search-row')) {
          assert(collapsed && rect(f.shell.querySelector('header')).height === 0, `${width}px: the search row keeps the banner collapsed`);
          assert(rect(f.form).left >= 0 && rect(f.form).right <= document.documentElement.clientWidth, `${width}px: search fits in its own row`);
          return 'search-row';
        }
        assert((rect(f.shell).height === 0) === collapsed, `${width}px: saved header state retained`);
        const search = control('search').hidden ? (control('close').hidden ? f.form : control('close')) : control('search');
        assert(rect(search).left >= 0 && rect(search).right <= document.documentElement.clientWidth, `${width}px: search stays reachable`);
        assert(rect(search).right + 8 <= rect(f.pager).left, `${width}px: search clears pagination`);
        if (!control('toggle').hidden) assert(rect(f.pager).right + 8 <= rect(control('toggle')).left, `${width}px: arrow clears pagination`);
        else assert(getComputedStyle(f.toolbar).paddingRight === '0px', `${width}px: no hidden-arrow reservation`);
        return (control('search').hidden ? 'field' : 'compact') + (control('toggle').hidden ? '-hidden' : '-arrow');
      };
      const widths = Array.from({length: 41}, (_, i) => 320 + i * 40);
      widths.push(1300);
      widths.sort((a, b) => a - b);
      const edges = new Set();
      let before;
      for (const width of [...widths, ...widths.slice().reverse()]) {
        const state = await check(width);
        if (before && state !== before.state) {
          for (let w = Math.min(before.width, width); w <= Math.max(before.width, width); w++) edges.add(w);
        }
        before = {width, state};
      }
      const boundaryWidths = [];
      before = undefined;
      for (const width of [...edges].sort((a, b) => a - b)) {
        const state = await check(width);
        if (before && state !== before.state) boundaryWidths.push(before.width, width);
        before = {width, state};
      }
      for (const width of new Set(boundaryWidths)) { await check(width); await idleHeader(); }
      feature.stop();
      assert(!f.form.hasAttribute('data-gp-toolbar-search') && !f.toolbar.style.getPropertyValue('--gp-header-toolbar-reserve'), 'mode OFF releases both arrow modes');
    }
  });
  await test('cramped Compose accounts for native flex spacing and never retries while idle', async () => {
    const f = composeFixture();
    f.actions.style.cssText = 'width:auto;gap:8px;flex:none';
    f.select.parentElement.style.gap = '8px';
    for (const button of f.actions.querySelectorAll('button')) button.style.cssText = 'width:80px;flex:none;padding:0';
    workspace.style.width = '833px'; await start(true);
    assert(rect(f.shell).height === 0 && f.form.hasAttribute('data-gp-toolbar-search'), 'search/header survive optional Compose fitting');
    await idleHeader();
    for (const width of [800, 790, 850, 1300, 833]) {
      workspace.style.width = `${width}px`; await settle();
      assert(rect(f.shell).height === 0 && f.form.hasAttribute('data-gp-toolbar-search'), `${width}px: optional Compose does not reset the header`);
      await idleHeader();
    }
  });
  await test('cramped search sorting keeps the query and chevron in the top bars', async () => {
    const f = searchSortFixture(840), banner = f.shell.querySelector('header');
    f.input.value = 'subject:synthetic';
    await start(true);
    assert(f.shell.hasAttribute('data-gp-header-search-row') && rect(banner).height === 0 &&
      !control('toggle').hidden, 'the collapsed header keeps the query in its slim top row and the chevron in the toolbar');
    for (const theme of ['light', 'dark']) {
      document.documentElement.dataset.gpTheme = theme; await settle();
      f.input.focus();
      assert(document.activeElement === f.input && rect(f.form).left >= 0 && control('search').hidden, 'native input is directly focusable beside the sort control');
      assert(rect(f.form).right + 8 <= rect(f.sort).left && rect(f.form).bottom <= rect(f.toolbar).top, 'search row clears native sorting and mail actions');
      f.sort.click(); await settle();
      f.menu.querySelector('[role="menuitem"]').click(); await settle();
      assert(f.opened() > 0, 'original native sorting handler works');
      f.input.focus(); await settle();
      f.input.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true})); await settle();
      assert(f.input.value === 'subject:synthetic' && document.activeElement === f.input &&
        f.form.getAttribute('data-gp-toolbar-search') === 'field', 'Escape leaves the query in the original input');
    }
    control('toggle').click(); await settle();
    assert(rect(banner).height > 0 && !control('toggle').hidden && !f.form.hasAttribute('data-gp-toolbar-search') &&
      f.input.value === 'subject:synthetic' && saved.headerCollapsed === false, 'the expanded header shows Gmail’s own field and still offers collapse');
    control('toggle').click(); await settle();
    assert(f.shell.hasAttribute('data-gp-header-search-row') && saved.headerCollapsed === true, 'collapse returns to the slim search row');
    await idleHeader();
    const old = f.toolbar, replacement = old.cloneNode(true); old.replaceWith(replacement); await settle();
    assert(!control('toggle').hidden && rect(banner).height === 0 && !old.hasAttribute('data-gp-header-toolbar'), 'replacement keeps the chevron and releases old ownership');
    workspace.style.width = '1400px'; await settle();
    assert(!f.shell.hasAttribute('data-gp-header-search-row') && !control('toggle').hidden, 'widening returns the query to the replacement toolbar');
  });
  await test('narrow icon opens and closes without losing query', async () => {
    const f=fixture(1000); await start(true); f.input.value='subject:synthetic';
    assert(!control('search').hidden,'search icon shown'); assert(rect(f.form).right<0,'field concealed');
    control('search').click(); await settle();
    assert(document.activeElement===f.input && rect(f.form).left>=0,'native input focused onscreen');
    control('close').click(); await settle();
    assert(f.input.value==='subject:synthetic','query preserved'); assert(document.activeElement===control('search'),'focus returned');
  });
  await test('native programmatic search focus opens compact field', async () => {
    const f=fixture(1000); await start(true); f.input.focus(); await settle();
    assert(rect(f.form).left>=0 && !control('close').hidden,'native focus reveals search');
  });
  await test('Escape closes compact search after Gmail popups are dismissed', async () => {
    const f=fixture(1000); await start(); control('search').click(); await settle();
    const suggestions=f.form.querySelector('.gssb_c'); suggestions.style.display='table';
    f.input.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})); await settle();
    assert(rect(f.form).left>=0,'native popup gets Escape first');
    suggestions.style.display='none'; f.input.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})); await settle();
    assert(document.activeElement===control('search'),'closed field returns focus');
  });
  await test('suggestions keep native size and are not clipped', async () => {
    const f=fixture(); await start(true); const table=f.form.querySelector('.gssb_c'); table.style.display='table'; await settle();
    assert(rect(table).height>0 && getComputedStyle(table).visibility==='visible','suggestions visible under collapsed header');
    assert(rect(f.form).height>36,'form grows with native suggestions');
  });
  await test('advanced filter panel interaction does not close compact search', async () => {
    const f=fixture(1000); await start(true); control('search').click(); await settle();
    const panel=document.createElement('div'); panel.className='ZF-Av'; panel.innerHTML='<div class="ZF-zT"><input aria-label="From"></div>'; workspace.append(panel);
    panel.querySelector('input').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await settle();
    assert(!control('close').hidden,'search stays open with filters');
    assert(Math.abs(rect(panel).left-rect(f.form).left)<1,'native panel follows relocated field');
    feature.stop(); assert(!panel.hasAttribute('data-gp-search-panel'),'native popup positioning restored');
  });
  await test('native submit listener receives unchanged query', async () => { const f=fixture(); await start(); f.input.value='in:inbox synthetic'; f.form.requestSubmit(); assert(f.form.dataset.submitted==='in:inbox synthetic','native submit preserved'); });
  await test('native search X clears results and returns to the previous Inbox or nested label', async () => {
    for (const mailbox of ['#inbox', '#label/Projects/Alpha%20%26%20Beta']) {
      const f = searchClearFixture();
      const selected = document.createElement('div'); selected.className = 'TO nZ';
      const link = document.createElement('a'); link.className = 'n0'; link.href = mailbox; link.textContent = 'Synthetic mailbox';
      selected.append(link); workspace.querySelector('nav').append(selected);
      f.navigate(mailbox); await start();
      f.navigate('#search/first'); await settle();
      f.navigate('#search/second', 'popstate'); await settle(); f.input.value = 'second';
      f.clear.querySelector('path').dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true, button:0})); await settle();
      assert(location.hash === mailbox && f.input.value === '', 'X restores the unfiltered mailbox without a reload');
      assert(f.clears() === 1, 'Gmail clears the query once, including clicks on the icon');
    }
  });
  await test('clearing search keeps Compose in the toolbar through a crowded Inbox rebuild', async () => {
    const f = searchClearFixture(composeFixture());
    workspace.style.width = '1280px';
    f.navigate('#search/synthetic'); f.input.value = 'synthetic';
    await start(true);
    const brand = f.composeShell.querySelector('.gmail-pro-sidebar-brand');
    const compose = f.toolbar.querySelector('.gmail-pro-toolbar-compose'), form = f.form;
    assert(brand && compose, 'search starts with Compose relocated');
    let clicks = 0;
    f.source.addEventListener('click', () => clicks++);
    const sameSidebar = () => assert(f.composeShell.querySelector('.gmail-pro-sidebar-brand') === brand &&
      !f.source.checkVisibility() && rect(f.composeShell).height === 44, 'no frame exposes the sidebar Compose row');
    const watchFrames = async (count = 5) => {
      for (let i = 0; i < count; i++) { await new Promise(requestAnimationFrame); sameSidebar(); }
    };
    const replacement = f.toolbar.cloneNode(true), actions = replacement.querySelector('[gh="mtb"]');
    const select = actions.querySelector('.G-as3'), selectGroup = select.parentElement;
    const nativeActions = document.createElement('div'), replies = document.createElement('div');
    actions.style.width = 'max-content'; nativeActions.style.width = '680px';
    replies.className = 'gmail-pro-message-actions';
    replies.style.cssText = 'width:140px;box-sizing:border-box;flex:none';
    const reply = document.createElement('button'); reply.textContent = 'Reply';
    replies.append(reply);
    actions.replaceChildren(selectGroup, nativeActions, replies);
    select.hidden = true;

    // The old search view can survive the route change before the positive-size
    // destination toolbar appears without Select and then gains that anchor.
    f.clear.click(); await watchFrames();
    assert(location.hash === '#inbox' && !f.input.value, 'native clear completes before the replacement');
    f.toolbar.replaceWith(replacement);
    await watchFrames(12);
    assert(rect(replacement).height > 0 && !replacement.querySelector('.gmail-pro-toolbar-compose'), 'positive but unfinished toolbar is allowed to settle');
    select.hidden = false;
    await watchFrames();
    assert(select.nextElementSibling === compose && compose.checkVisibility(), 'the existing button moves to the ready mailbox toolbar');
    assert(replacement.hasAttribute('data-gp-message-actions-overflow') && !reply.checkVisibility(), 'duplicate reply shortcuts yield space to Compose');
    assert(f.form === form && f.form.parentElement === f.parent && Object.keys(saved).length === 0, 'native search ownership and header preference are retained');
    compose.click(); assert(clicks === 1, 'the retained shortcut invokes the native Compose handler once');
    await idleHeader(12);
  });
  await test('clearing search releases the Compose handoff on timeout or newer navigation', async () => {
    for (const superseded of [false, true]) {
      const f = searchClearFixture(composeFixture());
      f.navigate('#search/synthetic'); f.input.value = 'synthetic';
      await start(true);
      const brand = f.composeShell.querySelector('.gmail-pro-sidebar-brand'), nativeTimeout = window.setTimeout;
      let expire, deadlines = 0;
      window.setTimeout = (fn, ms, ...args) => ms === 3000 ? (expire = fn, deadlines++, -998) : nativeTimeout(fn, ms, ...args);
      try {
        f.clear.click(); await settle();
        f.select.hidden = true; await settle();
        assert(deadlines === 1 && brand.isConnected && !f.source.checkVisibility(), 'even an in-place rebuild holds the wordmark with one deadline');
        if (superseded) f.navigate('#sent');
        else expire();
        await settle();
        assert(!brand.isConnected && f.source.checkVisibility() && !document.querySelector('.gmail-pro-toolbar-compose'), 'native Compose returns when the handoff ends without a valid anchor');
        if (superseded) {
          expire(); await settle();
          assert(location.hash === '#sent' && f.source.checkVisibility(), 'the superseded deadline cannot move Gmail or hide Compose');
        }
        f.select.hidden = false; await settle();
        assert(document.querySelectorAll('.gmail-pro-toolbar-compose').length === 1 && !f.source.checkVisibility(), 'later native readiness recovers one toolbar Compose');
      } finally { window.setTimeout = nativeTimeout; }
    }
  });
  await test('native search X falls back to Inbox for a directly opened search and respects mode OFF', async () => {
    const f = searchClearFixture(); f.navigate('#search/direct'); await start(); f.input.value = 'direct';
    f.clear.click(); await settle(); assert(location.hash === '#inbox' && !f.input.value, 'direct search returns to Inbox');
    feature.stop(); f.navigate('#search/native'); f.input.value = 'native'; f.clear.click(); await settle();
    assert(location.hash === '#search/native' && !f.input.value, 'mode OFF leaves native clear behavior intact');
  });
  await test('native search X leaves draft queries, other controls and newer navigation alone', async () => {
    const f = searchClearFixture(); await start(); f.input.value = 'draft'; f.clear.click(); await settle();
    assert(location.hash === '#inbox' && !f.input.value, 'clearing an unsubmitted query stays in the mailbox');
    f.navigate('#search/active'); await settle(); f.input.value = '';
    f.input.dispatchEvent(new Event('input', {bubbles:true})); await settle();
    assert(location.hash === '#search/active', 'ordinary editing never clears the active route');
    f.form.querySelector('[aria-label="Advanced search options"]').click(); await settle();
    const other = f.clear.cloneNode(true); workspace.querySelector('.ii').append(other); other.click(); await settle();
    assert(location.hash === '#search/active', 'advanced search and email lookalikes cannot clear results');
    f.input.value = 'active'; f.clear.setAttribute('data-native-ignore', ''); f.clear.click(); await settle();
    assert(location.hash === '#search/active' && f.input.value === 'active', 'a failed native clear never navigates');
    f.clear.removeAttribute('data-native-ignore'); f.clear.click(); f.navigate('#sent'); await settle();
    assert(location.hash === '#sent', 'a newer navigation wins over a queued clear');
    f.navigate('#search/stopped'); f.input.value = 'stopped'; f.clear.click(); feature.stop(); await settle();
    assert(location.hash === '#search/stopped', 'stopping the feature cancels a queued clear');
  });
  await test('native search X cannot reuse another account mailbox', async () => {
    const f = searchClearFixture(), path = location.pathname;
    f.navigate('#sent'); await start();
    try {
      history.replaceState(null, '', '/tests/other-account#search/private'); window.dispatchEvent(new Event('popstate')); await settle();
      f.input.value = 'private'; f.clear.click(); await settle();
      assert(location.hash === '#inbox', 'account changes reset the return mailbox');
    } finally { history.replaceState(null, '', path + '#inbox'); }
  });
  await test('toolbar replacement reattaches without duplicate controls', async () => {
    const f=fixture(); await start(true); f.toolbar.replaceWith(f.toolbar.cloneNode(true)); await settle();
    assert(document.querySelectorAll('.gmail-pro-header-controls').length===1,'one controls group'); assert(rect(f.form).top<50,'search in replacement toolbar');
  });
  await test('native search form replacement is rediscovered', async () => {
    const f=fixture(); await start(); const replacement=f.form.cloneNode(true); replacement.removeAttribute('data-gp-toolbar-search'); replacement.removeAttribute('style'); f.form.replaceWith(replacement); await settle();
    assert(replacement.hasAttribute('data-gp-toolbar-search'),'new native form positioned'); assert(!f.form.hasAttribute('data-gp-toolbar-search'),'old form restored');
  });
  await test('resizing and action changes choose icon then restore full field', async () => {
    const f=fixture(); await start(); f.actions.style.width='760px'; await settle(); assert(!control('search').hidden,'larger native action group triggers icon');
    f.actions.style.width='360px'; await settle(); assert(control('search').hidden,'field returns automatically');
    workspace.style.width='1000px'; await settle(); assert(!control('search').hidden,'resize triggers icon');
  });
  await test('missing or ambiguous toolbar restores native header and search', async () => {
    const f=fixture(); await start(true); const clone=f.toolbar.cloneNode(true); f.toolbar.after(clone); await settle();
    assert(rect(f.shell).height>0 && !f.form.hasAttribute('data-gp-toolbar-search'),'native fallback');
    assert(!f.toolbar.hasAttribute('data-gp-header-toolbar') && !clone.hasAttribute('data-gp-header-toolbar'), 'fallback releases reservations on native toolbar clones');
    clone.remove(); await settle(); assert(rect(f.shell).height===0,'saved collapse resumes when unambiguous');
  });
  await test('search submission keeps header, sidebar and native search stable while the toolbar is hidden', async () => {
    const f=mailboxFixture(); f.input.value='from:synthetic'; await start(true);
    const brand=f.composeShell.querySelector('.gmail-pro-sidebar-brand'), more=f.root.querySelector('.gmail-pro-mailboxes-more');
    const position=rect(f.form); f.input.focus();
    f.toolbar.style.display='none'; history.replaceState(null,'','#search/from%3Asynthetic');
    window.dispatchEvent(new Event('hashchange')); await settle();
    assert(rect(f.shell).height===0 && f.form.getAttribute('data-gp-toolbar-search')==='field','no flash of native header/search');
    assert(rect(f.form).left===position.left && rect(f.form).top===position.top,'search position unchanged during loading');
    assert(brand.isConnected && more.isConnected && f.root.hasAttribute('data-gp-mailboxes'),'sidebar never resets');
    assert(document.activeElement===f.input && f.input.value==='from:synthetic' && f.form.parentElement===f.parent,'native query, focus and ownership retained');
    f.toolbar.style.display=''; await settle();
    assert(rect(f.shell).height===0 && brand.isConnected && more.isConnected,'toolbar recovery retains existing presentation');
  });
  await test('detached toolbar replacement reuses header, sidebar and Compose controls without a layout reset', async () => {
    const f=mailboxFixture(); await start(true);
    const brand=f.composeShell.querySelector('.gmail-pro-sidebar-brand'), more=f.root.querySelector('.gmail-pro-mailboxes-more');
    const compose=document.querySelector('.gmail-pro-toolbar-compose'), controls=document.querySelector('.gmail-pro-header-controls');
    more.click(); await settle(); const replacement=f.toolbar.cloneNode(true), parent=f.toolbar.parentElement;
    let resizes=0; const onResize=()=>resizes++; window.addEventListener('resize',onResize);
    try {
      f.toolbar.remove(); await settle();
      assert(rect(f.shell).height===0 && brand.isConnected && more.isConnected,'detached toolbar does not restore native chrome');
      parent.prepend(replacement); await settle();
      assert(document.querySelector('.gmail-pro-header-controls')===controls && document.querySelector('.gmail-pro-sidebar-brand')===brand,'existing header and brand retained');
      assert(f.root.querySelector('.gmail-pro-mailboxes-more')===more && more.getAttribute('aria-expanded')==='true','sidebar disclosure retained');
      assert(replacement.querySelector('.gmail-pro-toolbar-compose')===compose && document.querySelectorAll('.gmail-pro-toolbar-compose').length===1,'live Compose button replaces listenerless clone');
      assert(resizes===0,'toolbar replacement never expands and recollapses native geometry');
      let clicks=0; f.source.addEventListener('click',()=>clicks++); compose.click(); assert(clicks===1,'original native Compose handler still reached');
    } finally { window.removeEventListener('resize',onResize); }
  });
  await test('temporary missing native actions and pager preserve the current search layout', async () => {
    const f=composeFixture(); await start(true); const position=rect(f.form);
    for (const node of [f.actions,f.pager]) {
      node.style.display='none'; await settle();
      assert(rect(f.shell).height===0 && f.form.hasAttribute('data-gp-toolbar-search'),'partial native toolbar does not reset search');
      assert(rect(f.form).left===position.left && rect(f.form).top===position.top,'last validated position retained');
      node.style.display=''; await settle();
    }
  });
  await test('temporary zero-height action row recovers without exposing native search', async () => {
    const f=fixture(), {row}=addLabelFilters(f); await start(true); const position=rect(f.form);
    row.style.height='0px'; await settle();
    assert(rect(f.shell).height===0 && f.form.hasAttribute('data-gp-toolbar-search'),'transient geometry retains the field');
    row.style.height=''; await settle();
    assert(rect(f.form).left===position.left && rect(f.form).top===position.top && rect(f.shell).height===0,'validated geometry resumes');
  });
  await test('expanded header keeps its toolbar search position during a partial native toolbar update', async () => {
    const f=fixture(); await start(); const position=rect(f.form), height=rect(f.shell).height;
    f.pager.style.display='none'; await settle();
    assert(rect(f.shell).height===height && rect(f.form).left===position.left && rect(f.form).top===position.top,'expanded header search never moves to its old position');
    f.pager.style.display=''; await settle(); assert(f.form.hasAttribute('data-gp-toolbar-search'),'expanded header recovers');
  });
  await test('compact search stays open and focused through an unrelated toolbar replacement', async () => {
    const f=fixture(1000); await start(true); control('search').click(); await settle();
    const position=rect(f.form), replacement=f.toolbar.cloneNode(true); f.toolbar.replaceWith(replacement); await settle();
    assert(f.form.getAttribute('data-gp-toolbar-search')==='field' && document.activeElement===f.input,'toolbar rebuild preserves open compact field');
    assert(rect(f.form).left===position.left && rect(f.form).top===position.top,'compact field remains aligned');
  });
  await test('unrecoverable toolbar loss has one bounded fallback and later native replacement recovers', async () => {
    const f=composeFixture(); await start(true); const nativeTimeout=window.setTimeout; let expire, timers=0;
    window.setTimeout=(fn,ms,...args)=>ms===3000 ? (expire=fn,timers++,-998) : nativeTimeout(fn,ms,...args);
    try {
      f.toolbar.style.display='none'; await settle();
      assert(rect(f.shell).height===0 && expire && timers===1,'one bounded grace period');
      f.shell.classList.add('synthetic-change'); await settle(); assert(timers===1,'mutations never extend the deadline');
      expire(); await settle();
      assert(rect(f.shell).height>0 && !f.form.hasAttribute('data-gp-toolbar-search') && !document.querySelector('.gmail-pro-sidebar-brand'),'persistent failure restores usable native chrome');
      f.toolbar.style.display=''; await settle(); assert(rect(f.shell).height===0 && f.form.hasAttribute('data-gp-toolbar-search'),'shallow watches recover after expiry');
    } finally { window.setTimeout=nativeTimeout; }
  });
  await test('mode OFF during a toolbar transition releases presentation and ignores a late timeout', async () => {
    const f=composeFixture(); await start(true); const nativeTimeout=window.setTimeout; let expire;
    window.setTimeout=(fn,ms,...args)=>ms===3000 ? (expire=fn,-998) : nativeTimeout(fn,ms,...args);
    try {
      f.toolbar.style.display='none'; await settle(); assert(expire,'transition started');
      feature.stop(); expire(); f.toolbar.style.display=''; await settle();
      assert(rect(f.shell).height>0 && !f.form.hasAttribute('data-gp-toolbar-search') && !document.querySelector('.gmail-pro-header-controls'),'late callback cannot restore disabled UI');
    } finally { window.setTimeout=nativeTimeout; }
  });
  await test('rapid consecutive searches reject a timeout from the earlier recovered transition', async () => {
    const f=fixture(); await start(true); const nativeTimeout=window.setTimeout, expires=[];
    window.setTimeout=(fn,ms,...args)=>ms===3000 ? (expires.push(fn),-998) : nativeTimeout(fn,ms,...args);
    try {
      f.pager.style.display='none'; await settle(); f.pager.style.display=''; await settle();
      f.pager.style.display='none'; await settle(); assert(expires.length===2,'each distinct transition has its own deadline');
      expires[0](); await settle(); assert(rect(f.shell).height===0 && f.form.hasAttribute('data-gp-toolbar-search'),'old deadline cannot reset a newer search');
      f.pager.style.display=''; await settle(); expires[1](); await settle();
      assert(rect(f.shell).height===0 && f.form.hasAttribute('data-gp-toolbar-search'),'recovered search ignores its cancelled deadline');
    } finally { window.setTimeout=nativeTimeout; }
  });
  await test('sidebar sections may rebuild during search loading without interrupting header recovery', async () => {
    const f=mailboxFixture(); await start(true); const inner=f.labels.querySelector(':scope > .ajl'), replacement=inner.cloneNode(true);
    f.toolbar.style.display='none'; await settle(); inner.remove(); await settle();
    assert(rect(f.shell).height===0 && f.form.hasAttribute('data-gp-toolbar-search'),'partial sidebar preserves current search');
    f.labels.append(replacement); f.toolbar.style.display=''; await settle();
    assert(rect(f.shell).height===0 && f.root.hasAttribute('data-gp-mailboxes') && f.root.querySelectorAll('.gmail-pro-mailboxes-more').length===1,'new section is discovered without duplicate controls');
  });
  await test('native search owner replacement during loading restores detached owners and positions the new form', async () => {
    const f=fixture(); await start(true); f.toolbar.style.display='none'; await settle();
    const replacement=f.form.cloneNode(true); f.form.replaceWith(replacement); await settle();
    assert(!f.form.hasAttribute('data-gp-toolbar-search') && rect(f.shell).height>0,'changed native owner falls back immediately');
    f.toolbar.style.display=''; await settle();
    assert(replacement.hasAttribute('data-gp-toolbar-search') && rect(f.shell).height===0,'replacement form recovers independently');
  });
  await test('ambiguous native action and pager owners still restore usable Gmail immediately', async () => {
    for (const key of ['actions','pager']) {
      const f=fixture(); await start(true); f[key].after(f[key].cloneNode(true)); await settle();
      assert(rect(f.shell).height>0 && !f.form.hasAttribute('data-gp-toolbar-search'),'ambiguous '+key+' never retains stale geometry');
    }
  });
  await test('live search removes the entire mail view without resetting the persistent header and sidebar', async () => {
    const f=mailboxFixture(); f.input.value='in:inbox'; await start(true);
    // Background-tab animation frames can take longer than the production
    // deadline. Its expiry is tested separately; freeze it for staged recovery.
    const nativeTimeout=window.setTimeout;
    window.setTimeout=(fn,ms,...args)=>ms===3000 ? -998 : nativeTimeout(fn,ms,...args);
    try {
      const main=f.toolbar.closest('[role=main]'), parent=main.parentElement, replacement=main.cloneNode(true);
      const brand=f.composeShell.querySelector('.gmail-pro-sidebar-brand'), more=f.root.querySelector('.gmail-pro-mailboxes-more');
      const compose=document.querySelector('.gmail-pro-toolbar-compose'), controls=document.querySelector('.gmail-pro-header-controls'), position=rect(f.form);
      f.input.focus(); main.remove(); history.replaceState(null,'','#search/in%3Ainbox');
      window.dispatchEvent(new Event('hashchange')); await settle();
      assert(!workspace.querySelector('[role=main]') && rect(f.shell).height===0,'missing mail view never expands the native header');
      assert(f.form.getAttribute('data-gp-toolbar-search')==='field' && rect(f.form).left===position.left && rect(f.form).top===position.top,'persistent search stays at its validated position');
      assert(brand.isConnected && more.isConnected && document.activeElement===f.input,'brand, sidebar and input focus retained');
      replacement.querySelector('[gh=mtb]').style.display='none'; parent.append(replacement); await settle();
      assert(rect(f.shell).height===0 && brand.isConnected,'new mail view waits for its native actions without restoring old chrome');
      replacement.querySelector('[gh=mtb]').style.display=''; await settle();
      assert(document.querySelector('.gmail-pro-header-controls')===controls && document.querySelector('.gmail-pro-sidebar-brand')===brand,'new mail view adopts existing persistent controls');
      assert(replacement.querySelector('.gmail-pro-toolbar-compose')===compose,'live Compose retained through mail view replacement');
      assert(more.isConnected,'sidebar retained through mail view replacement');
      assert(f.input.value==='in:inbox' && f.form.parentElement===f.parent,'native query and ownership unchanged');
    } finally { window.setTimeout=nativeTimeout; }
  });
  await test('hidden native mail view stays seamless until the same view becomes visible', async () => {
    const f=mailboxFixture(); await start(true); const main=f.toolbar.closest('[role=main]'), position=rect(f.form);
    main.style.display='none'; await settle();
    assert(rect(f.shell).height===0 && f.form.getAttribute('data-gp-toolbar-search')==='field','hidden mail view keeps persistent search layout');
    assert(rect(f.form).left===position.left && document.querySelector('.gmail-pro-sidebar-brand'),'header/search/sidebar remain in place');
    main.style.display=''; await settle(); assert(rect(f.shell).height===0 && f.form.hasAttribute('data-gp-toolbar-search'),'same mail view resumes');
  });
  await test('complete mail view replacement preserves compact search focus and sidebar disclosure', async () => {
    const f=mailboxFixture(); workspace.style.width='1000px'; await start(true);
    const more=f.root.querySelector('.gmail-pro-mailboxes-more'); more.click(); await settle(); control('search').click(); await settle();
    const main=f.toolbar.closest('[role=main]'), replacement=main.cloneNode(true), position=rect(f.form), brand=document.querySelector('.gmail-pro-sidebar-brand');
    main.replaceWith(replacement); await settle();
    assert(f.form.getAttribute('data-gp-toolbar-search')==='field' && document.activeElement===f.input,'compact search survives native mail view ownership change');
    assert(rect(f.form).left===position.left && document.querySelector('.gmail-pro-sidebar-brand')===brand,'persistent header and brand never reset');
    assert(f.root.querySelector('.gmail-pro-mailboxes-more')===more && more.getAttribute('aria-expanded')==='true','open mailbox disclosure retained');
  });
  await test('changed account path during absent mail view restores the native header immediately', async () => {
    const f=fixture(); await start(true); const original=location.href; f.toolbar.closest('[role=main]').remove();
    try {
      history.replaceState(null,'','/tests/headerLayout-other-account.html#inbox'); window.dispatchEvent(new Event('popstate')); await settle();
      assert(rect(f.shell).height>0 && !f.form.hasAttribute('data-gp-toolbar-search'),'search layout never crosses account context');
    } finally { history.replaceState(null,'',original); }
  });
  await test('a partially rebuilt mail view recovers promptly even after the loading deadline expires', async () => {
    const f=fixture(); await start(true); const main=f.toolbar.closest('[role=main]'), parent=main.parentElement, replacement=main.cloneNode(true);
    const nativeTimeout=window.setTimeout; let expire;
    window.setTimeout=(fn,ms,...args)=>ms===3000 ? (expire=fn,-998) : nativeTimeout(fn,ms,...args);
    try {
      main.remove(); await settle(); replacement.querySelector('[gh=mtb]').style.display='none'; parent.append(replacement); await settle();
      assert(expire && rect(f.shell).height===0,'staged mail view retains the current layout');
      expire(); await settle(); assert(rect(f.shell).height>0 && !f.form.hasAttribute('data-gp-toolbar-search'),'deadline restores usable native layout');
      replacement.querySelector('[gh=mtb]').style.display=''; await settle();
      assert(rect(f.shell).height===0 && f.form.hasAttribute('data-gp-toolbar-search'),'new toolbar readiness is still observed after native fallback');
    } finally { window.setTimeout=nativeTimeout; }
  });
  await test('search sorting stays beside the search field with the header arrow beyond native paging', async () => {
    const f = searchSortFixture(); await start(true); const position = rect(f.form), sortParent = f.sort.parentElement;
    assert(f.sort.getAttribute('data-gp-search-sort') === 'relevant' && rect(f.sort).width === 32, 'fixed-size relevance icon');
    const slot = document.querySelector('.gmail-pro-search-sort-slot'), glyph = slot.firstElementChild;
    assert(document.querySelectorAll('.gmail-pro-search-sort-icon').length === 1 && slot.parentElement.className === 'gmail-pro-header-controls', 'one persistent header icon');
    assert(Math.abs(position.right + 8 - rect(f.sort).left) < .5 && rect(f.sort).right + 8 <= rect(f.pager).left, 'sort stays beside search before native paging');
    assert(rect(f.pager).right + 8 <= rect(control('toggle')).left && Math.abs(rect(control('toggle')).right - rect(f.toolbar).right + 8) < .5, 'header arrow follows paging at the far right');
    const target = rect(f.sort);
    assert(getComputedStyle(f.sort).opacity === '0' && f.sort.contains(document.elementFromPoint(target.x + 16, target.y + 16)), 'transparent native button receives pointer hits above decorative icon');
    assert(Math.abs(rect(slot).left - target.left) < .5, 'visible icon and native hit target coincide');
    assert(f.sort.getAttribute('aria-label') === 'Most relevant' && f.sort.title === 'Search order: Most relevant', 'icon has accessible name and current-order tooltip');
    for (const theme of ['light', 'dark']) {
      document.documentElement.dataset.gpTheme = theme; await settle();
      assert(rect(f.sort).width === 32 && f.sort.parentElement === sortParent, 'native fixed slot survives ' + theme + ' theme');
    }
    f.sort.click(); assert(!f.menu.hidden && f.opened() === 1, 'original native menu handler opens its readable choices');
    assert(rect(f.menu).left === rect(f.sort).left, 'native menu remains anchored to its actual trigger');
    f.menu.lastElementChild.click(); await settle();
    assert(f.sort.getAttribute('data-gp-search-sort') === 'recent' && f.sort.getAttribute('aria-label') === 'Most recent', 'icon follows native order selection');
    assert(rect(f.form).left === position.left && rect(f.sort).width === 32, 'changing order never shifts or squishes search');
    f.sort.click(); f.menu.firstElementChild.click(); await settle();
    assert(f.sort.getAttribute('data-gp-search-sort') === 'relevant' && slot.firstElementChild === glyph && document.querySelectorAll('.gmail-pro-search-sort-icon').length === 1, 'switching back retains the same persistent icon');
  });
  await test('search sorting supports the older bare order label without changing its native menu', async () => {
    const f = searchSortFixture(1400, true); await start(true);
    assert(f.sort.getAttribute('data-gp-search-sort') === 'relevant' && rect(f.sort).width === 32, 'older native label receives the same fixed icon');
    f.sort.click(); f.menu.lastElementChild.click(); await settle();
    assert(f.sort.getAttribute('data-gp-search-sort') === 'recent' && f.sort.firstElementChild.textContent === 'Most recent', 'older native choice and label remain native');
  });
  await test('search sorting preserves native keyboard menu activation, dismissal and query ownership', async () => {
    const f = searchSortFixture(); f.input.value = 'in:inbox'; await start(true);
    f.sort.focus(); f.sort.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true}));
    assert(!f.menu.hidden && document.activeElement === f.menu.firstElementChild, 'native keyboard activation and focus retained');
    f.menu.lastElementChild.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})); await settle();
    assert(f.sort.getAttribute('data-gp-search-sort') === 'recent' && document.activeElement === f.sort, 'native keyboard selection returns focus');
    f.sort.dispatchEvent(new KeyboardEvent('keydown', {key:' ', bubbles:true}));
    f.menu.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await settle();
    assert(f.menu.hidden && document.activeElement === f.sort && f.opened() === 2, 'Escape stays native');
    assert(f.input.value === 'in:inbox' && f.form.parentElement === f.parent && location.hash === '#search/in%3Ainbox', 'extension never changes search query or native route');
  });
  await test('search sorting and the visible query stay accessible when selection actions grow', async () => {
    const f = searchSortFixture(1140);
    f.input.value = 'in:inbox';
    await start(true);
    assert(!f.shell.hasAttribute('data-gp-header-search-row') && f.form.getAttribute('data-gp-toolbar-search') === 'field' &&
      rect(f.form).width >= 220 && rect(f.form).width < 360, 'a shorter editable field fits the toolbar');
    assert(rect(f.form).right + 8 <= rect(f.sort).left && rect(f.sort).width === 32, 'inline field clears the sort icon');
    f.input.focus();
    f.actions.style.width = '560px'; await settle();
    assert(f.shell.hasAttribute('data-gp-header-search-row') && f.form.getAttribute('data-gp-toolbar-search') === 'field' &&
      rect(f.form).right + 8 <= rect(f.sort).left && document.activeElement === f.input, 'more native actions move search and sort together without losing focus');
    f.sort.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true})); f.sort.click(); await settle();
    assert(control('close').hidden && !f.menu.hidden, 'native sort opens without a dismissible search overlay');
    f.menu.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true})); await settle();
    assert(f.menu.hidden && f.input.value === 'in:inbox' && f.form.getAttribute('data-gp-toolbar-search') === 'field' &&
      document.activeElement === f.sort, 'native menu Escape preserves the visible query and sort focus');
  });
  await test('search sorting restores replaced native controls and never duplicates icons', async () => {
    const f = searchSortFixture(); await start(true); const glyph = document.querySelector('.gmail-pro-search-sort-icon'), replacement = f.toolbar.cloneNode(true), old = f.sort;
    f.toolbar.replaceWith(replacement); await settle();
    const sort = replacement.querySelector('.native-search-order');
    assert(!old.hasAttribute('data-gp-search-sort') && !old.querySelector('.gmail-pro-search-sort-icon') && !old.hasAttribute('aria-label'), 'detached native owner restored');
    assert(sort.getAttribute('data-gp-search-sort') === 'relevant' && document.querySelector('.gmail-pro-search-sort-icon') === glyph && !sort.querySelector('.gmail-pro-search-sort-icon'), 'replacement keeps persistent icon outside native owner');
    assert(rect(f.form).right + 8 <= rect(sort).left, 'replacement layout reserves sorting');
    sort.firstElementChild.textContent = 'Showing most recent'; sort.setAttribute('aria-label', 'Native most recent'); await settle();
    assert(sort.getAttribute('data-gp-search-sort') === 'recent' && sort.getAttribute('aria-label') === 'Native most recent', 'native accessible-name changes remain authoritative');
  });
  await test('search sorting mode OFF restores native text, geometry and labels without removing native changes', async () => {
    const f = searchSortFixture(); const markup = f.sort.innerHTML, width = rect(f.sort).width;
    f.sort.setAttribute('aria-label', 'Native order'); f.sort.title = 'Native tooltip'; await start(true);
    f.sort.setAttribute('aria-label', 'Updated native order'); feature.stop(); await settle();
    assert(f.sort.innerHTML === markup && rect(f.sort).width === width && !f.sort.hasAttribute('data-gp-search-sort'), 'native markup and original dimensions restored');
    assert(f.sort.getAttribute('aria-label') === 'Updated native order' && f.sort.title === 'Native tooltip', 'native accessibility and tooltip preserved');
    assert(!document.documentElement.hasAttribute('data-gp-search-sort-active') && !f.anchor.hasAttribute('data-gp-search-sort-anchor') && getComputedStyle(f.sort).opacity === '1' && !document.querySelector('.gmail-pro-search-sort-slot'), 'mode OFF clears fixed slot and makes native control readable');
    f.sort.click(); assert(!f.menu.hidden && f.opened() === 1, 'native menu still works after mode OFF');
  });
  await test('unsupported or ambiguous right-side sorting stays native while search still reserves its space', async () => {
    const f = searchSortFixture(); f.sort.firstElementChild.textContent = 'Unsupported order'; await start(true);
    assert(!f.sort.hasAttribute('data-gp-search-sort') && !f.sort.querySelector('.gmail-pro-search-sort-icon'), 'unrecognized control remains native');
    assert(rect(f.form).right + 8 <= rect(f.sort).left, 'unrecognized native right control cannot be covered');
    f.sort.firstElementChild.textContent = 'Most relevant'; const clone = f.sort.cloneNode(true); f.sort.after(clone); await settle();
    assert(!f.sort.hasAttribute('data-gp-search-sort') && !clone.hasAttribute('data-gp-search-sort'), 'ambiguous native owners remain unchanged');
    assert(rect(f.form).right + 8 <= rect(f.sort).left, 'ambiguous controls keep their native reserved space');
  });
  await test('search sorting stays static while a whole mail view is absent and its replacement actions are not ready', async () => {
    const f = searchSortFixture(); await start(true);
    const main = f.toolbar.closest('[role=main]'), parent = main.parentElement, replacement = main.cloneNode(true);
    const native = replacement.querySelector('.native-search-order'), owner = replacement.querySelector('.tB5Jxf-M-X-ql-Jf');
    native.removeAttribute('data-gp-search-sort'); native.removeAttribute('aria-label'); native.removeAttribute('title'); owner.removeAttribute('data-gp-search-sort-anchor');
    native.firstElementChild.textContent = 'Showing most recent'; replacement.querySelector('[gh=mtb]').style.display = 'none';
    const glyph = document.querySelector('.gmail-pro-search-sort-icon'), field = rect(f.form), toggle = rect(control('toggle')), target = rect(f.sort);
    const nativeTimeout = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => ms === 3000 ? -998 : nativeTimeout(fn, ms, ...args);
    try {
      main.remove(); await settle();
      assert(glyph.isConnected && document.querySelector('.gmail-pro-search-sort-icon') === glyph && getComputedStyle(glyph.parentElement).opacity === '1', 'same visible icon survives missing view');
      assert(rect(f.form).left === field.left && rect(control('toggle')).left === toggle.left, 'missing view keeps field and arrow fixed');
      parent.append(replacement);
      assert(getComputedStyle(native).opacity === '0' && rect(native).width === 32 && Math.abs(rect(native).left - target.left) < .5, 'unmarked native replacement cannot paint its text before discovery');
      await settle();
      assert(!native.hasAttribute('data-gp-search-sort') && rect(f.form).left === field.left && rect(control('toggle')).left === toggle.left, 'partial toolbar keeps the static header');
      replacement.querySelector('[gh=mtb]').style.display = ''; await settle();
      assert(native.dataset.gpSearchSort === 'recent' && document.querySelector('.gmail-pro-search-sort-icon') === glyph, 'ready replacement updates only icon shape');
      assert(rect(f.form).left === field.left && rect(control('toggle')).left === toggle.left && Math.abs(rect(native).left - target.left) < .5, 'completed replacement does not shift header');
    } finally { window.setTimeout = nativeTimeout; }
  });
  await test('search sorting suppresses native text synchronously when Gmail rebuilds button markup and markers', async () => {
    const f = searchSortFixture(); await start(true);
    const glyph = document.querySelector('.gmail-pro-search-sort-icon'), field = rect(f.form), target = rect(f.sort), toggle = rect(control('toggle'));
    f.sort.removeAttribute('data-gp-search-sort'); f.anchor.removeAttribute('data-gp-search-sort-anchor');
    f.sort.innerHTML = '<span>Showing most recent</span><span class="native-search-order-chevron"></span>';
    assert(getComputedStyle(f.sort).opacity === '0' && rect(f.sort).width === 32 && rect(f.sort).left === target.left, 'known native hook suppresses text before observer delivery');
    await settle();
    assert(f.sort.dataset.gpSearchSort === 'recent' && document.querySelector('.gmail-pro-search-sort-icon') === glyph && document.querySelectorAll('.gmail-pro-search-sort-icon').length === 1, 'rebuilt markup reuses one persistent icon');
    assert(rect(f.form).left === field.left && rect(control('toggle')).left === toggle.left, 'native text updates never shift neighboring controls');
  });
  await test('search sorting keeps its fixed header slot while only the native selector is temporarily removed', async () => {
    const f = searchSortFixture(); await start(true);
    const glyph = document.querySelector('.gmail-pro-search-sort-icon'), field = rect(f.form), toggle = rect(control('toggle')), replacement = f.anchor.cloneNode(true);
    f.anchor.remove(); await settle();
    assert(glyph.isConnected && !glyph.parentElement.hidden && rect(f.form).left === field.left && rect(control('toggle')).left === toggle.left, 'temporarily missing selector leaves header unchanged');
    const native = replacement.querySelector('.native-search-order');
    native.removeAttribute('data-gp-search-sort'); replacement.removeAttribute('data-gp-search-sort-anchor'); native.firstElementChild.textContent = 'Showing most recent';
    f.owner.prepend(replacement);
    assert(getComputedStyle(native).opacity === '0' && rect(native).width === 32, 'replacement selector is compact before discovery');
    await settle();
    assert(native.dataset.gpSearchSort === 'recent' && document.querySelector('.gmail-pro-search-sort-icon') === glyph && rect(f.form).left === field.left && rect(control('toggle')).left === toggle.left, 'selector returns without resetting header');
    history.replaceState(null, '', '#inbox'); window.dispatchEvent(new Event('hashchange')); await settle();
    assert(!document.documentElement.hasAttribute('data-gp-search-sort-active') && glyph.parentElement.hidden && getComputedStyle(native).opacity === '1', 'leaving search restores native selector and releases its slot');
  });
  await test('crowding beyond compact search keeps the Gmail banner collapsed', async () => {
    const f = headerToolsFixture();
    await start(true);
    const banner = f.shell.querySelector('header');
    f.input.value = 'subject:synthetic'; f.input.focus();
    workspace.style.width = '700px'; await settle();
    assert(f.shell.hasAttribute('data-gp-header-search-row') && rect(banner).height === 0, 'search moves to its own row with the Gmail banner hidden');
    assert(!f.toolbar.hasAttribute('data-gp-header-toolbar') && !f.group.querySelector('[data-gp-header-tool]'), 'native toolbar keeps its space and hidden header tools release their placement');
    assert(rect(f.form).bottom <= rect(f.shell).bottom && document.activeElement === f.input, 'the same focused search field fits above the toolbar');
    f.form.requestSubmit();
    assert(f.form.dataset.submitted === 'subject:synthetic', 'native Search submits through its original form');
    await idleHeader(12);

    workspace.style.width = '1000px'; await settle();
    assert(!f.shell.hasAttribute('data-gp-header-search-row') && rect(f.shell).height === 0, 'widening returns search to the toolbar');
    assert(f.form.getAttribute('data-gp-toolbar-search') === 'field' && document.activeElement === f.input, 'widening keeps the focused search open');
    assert(Object.keys(saved).length === 0, 'responsive layout never saves a header preference');

    workspace.style.width = '700px'; await settle();
    feature.stop();
    assert(!f.shell.hasAttribute('data-gp-header-search-row') && !f.form.hasAttribute('data-gp-toolbar-search') && rect(banner).height > 0, 'mode OFF restores native header and search');
  });
  await test('route changes close compact overlay and retain saved collapse', async () => {
    const f=fixture(1000); await start(true); control('search').click(); await settle(); control('toggle').focus(); window.dispatchEvent(new Event('hashchange')); await settle();
    assert(control('close').hidden && rect(f.shell).height===0,'navigation resets temporary overlay');
  });
  await test('mail views hide redundant filter chips and reclaim space while retaining advanced search', async () => {
    for (const collapsed of [false,true]) {
      const f=composeFixture(), {filters,row}=addLabelFilters(f); await start(collapsed);
      assert(rect(filters).height===0 && getComputedStyle(filters).display==='none','redundant filter row hidden');
      assert(rect(f.toolbar).height===49,'single toolbar row reclaims filter space');
      assert(f.form.getAttribute('data-gp-toolbar-search')==='field','inline field remains available');
      assert(rect(f.form).width===360 && Math.abs(rect(f.form).top+18-rect(row).top-rect(row).height/2)<0.5,'search centered on mail actions');
      assert((rect(f.shell).height===0)===collapsed,'saved header preference respected');
      assert(f.form.parentElement===f.parent,'native search ownership unchanged');
      assert(document.querySelectorAll('.gmail-pro-toolbar-compose').length===1 && document.querySelector('.gmail-pro-sidebar-brand'),'Compose and branding retained');
      const advanced=f.form.querySelector('[aria-label="Advanced search options"]');
      let clicks=0; advanced.addEventListener('click',()=>clicks++);
      const target=rect(advanced);
      assert(document.elementFromPoint(target.x+target.width/2,target.y+target.height/2)===advanced,'native advanced search receives hits');
      advanced.click(); assert(clicks===1,'native advanced-search handler retained');
      feature.stop(); document.documentElement.classList.remove('gmail-pro-apple-mail-mode');
      assert(!f.form.hasAttribute('data-gp-toolbar-search') && rect(f.shell).height>0 && rect(filters).height===32 && rect(f.toolbar).height===101,'mode OFF restores native filters and toolbar height');
    }
  });
  await test('Inbox, mailboxes, and replacement action rows retain one consistent header', async () => {
    const f=composeFixture(); f.input.value='label:synthetic'; await start(true);
    const label=addLabelFilters(f); await settle();
    assert(f.form.hasAttribute('data-gp-toolbar-search') && rect(f.shell).height===0,'filter insertion discovered without route event');
    assert(rect(label.filters).height===0 && rect(f.toolbar).height===49,'late filter row hidden without leaving a gap');
    label.row.replaceWith(label.row.cloneNode(true)); window.dispatchEvent(new Event('hashchange')); await settle();
    assert(f.form.hasAttribute('data-gp-toolbar-search') && document.querySelectorAll('.gmail-pro-toolbar-compose').length===1,'replacement row recovered without duplicate Compose');
    const row=f.toolbar.querySelector('.native-mail-action-row');
    f.toolbar.append(...row.children); row.remove(); label.filters.remove(); f.toolbar.classList.remove('native-label-toolbar');
    window.dispatchEvent(new Event('popstate')); await settle();
    assert(f.form.hasAttribute('data-gp-toolbar-search') && rect(f.shell).height===0,'returning to Inbox retains collapse');
    assert(document.querySelectorAll('.gmail-pro-header-controls').length===1 && document.querySelectorAll('.gmail-pro-toolbar-compose').length===1,'one header and Compose after round trip');
    assert(f.input.value==='label:synthetic' && f.form.parentElement===f.parent,'query and native ownership retained');
  });
  await test('compact search stays aligned when hidden mailbox filters change height', async () => {
    const f=fixture(1000), {filters,row}=addLabelFilters(f); f.input.value='synthetic'; await start(true);
    assert(control('search') && !control('search').hidden,'compact search available on labels');
    control('search').click(); await settle();
    assert(document.activeElement===f.input && f.form.getAttribute('data-gp-toolbar-search')==='field','original search focused');
    const top=rect(f.form).top;
    filters.style.height='64px'; f.toolbar.style.height='133px'; await settle();
    assert(rect(filters).height===0 && rect(f.toolbar).height===49 && rect(f.form).top===top,'hidden filter changes reserve no extra space');
    assert(Math.abs(rect(f.form).top+18-rect(row).top-rect(row).height/2)<0.5,'search stays centered on action row');
    window.dispatchEvent(new Event('hashchange')); await settle();
    assert(control('close').hidden && rect(f.shell).height===0 && f.input.value==='synthetic','navigation closes overlay and retains query/preference');
  });
  await test('an oversized mail-action row still restores usable native layout', async () => {
    const f=fixture(), {row}=addLabelFilters(f); row.style.height='100px'; f.toolbar.style.height='181px';
    await start(true); assert(!f.form.hasAttribute('data-gp-toolbar-search') && rect(f.shell).height>0,'unsupported action row falls back safely');
  });
  await test('failed preference write restores previous layout and offers retry', async () => {
    const f=fixture(); await start(); failSave=true; control('toggle').click(); await settle();
    assert(rect(f.shell).height>0,'reverted failed save'); assert(document.querySelector('[role=status]').textContent.includes('try again'),'visible error');
    failSave=false; control('toggle').click(); await settle(); assert(rect(f.shell).height===0 && saved.headerCollapsed,'retry succeeds');
  });
  await test('disable during pending write cannot reactivate the layout', async () => {
    const f=fixture(); await start(); saveResolve=true; control('toggle').click(); await settle(); feature.stop(); saveResolve(); await settle();
    assert(!f.form.hasAttribute('data-gp-toolbar-search') && !document.querySelector('.gmail-pro-header-controls'),'late write cannot restore UI');
  });
  await test('OFF restores styles and later navigation stays inert', async () => {
    const f=fixture(); const parent=f.form.parentElement; await start(true); feature.update({appleMailModeEnabled:false}); await settle();
    assert(f.form.parentElement===parent && !f.form.hasAttribute('data-gp-toolbar-search'),'native form restored');
    assert(!f.form.style.getPropertyValue('--gp-search-left'),'position removed'); assert(rect(f.shell).height>0,'header restored');
    window.dispatchEvent(new Event('hashchange')); f.actions.style.width='620px'; await settle();
    assert(!document.querySelector('.gmail-pro-header-controls'),'listeners and observers stopped');
  });
  await test('repeated start does not duplicate controls', async () => { fixture(); await start(); await start(); assert(document.querySelectorAll('.gmail-pro-header-controls').length===1,'one controller'); });
  await test('late initial shell is discovered without navigation', async () => {
    fixture(); const markup=workspace.innerHTML; workspace.replaceChildren(); await start();
    assert(!document.querySelector('.gmail-pro-header-controls'),'no UI before shell');
    workspace.innerHTML=markup; await settle(); assert(control('toggle'),'late shell discovered');
  });
  await test('idle and received-message mutations cause no header writes', async () => {
    const f=fixture(); await start(true); let writes=0;
    const observer=new MutationObserver(records=>{writes+=records.length;});
    observer.observe(f.form,{attributes:true}); observer.observe(control('toggle').parentElement,{attributes:true,subtree:true});
    const body=workspace.querySelector('.ii');
    for (let i=0;i<100;i++) body.append(document.createTextNode('synthetic'));
    await settle(); observer.disconnect(); assert(writes===0,'no work from message mutations or idle frames');
  });
  const caption = () => document.querySelector('.gmail-pro-mailbox-caption');
  await test('search correction stays fully visible below the caption without duplicating reserved space', async () => {
    for (const theme of ['dark', 'light']) for (const collapsed of [false, true]) {
      feature.stop();
      const f = spacedListFixture('#search/synthetic', 'Search results');
      document.documentElement.dataset.gpTheme = theme;
      const correction = document.createElement('div'); correction.className = 'native-correction';
      correction.innerHTML = '<div class="Wz"><div>Did you mean: <span class="Wy" role="link" qsugg="synthetic example" tabindex="0"><b><i>synthetic example</i></b></span></div></div>';
      // Gmail inserts an empty sibling between the toolbar and correction.
      f.toolbar.after(document.createElement('div'), correction);
      const suggestion = correction.querySelector('[qsugg]'), banner = correction.firstElementChild;
      const nativePadding = getComputedStyle(correction).paddingTop;
      let clicks = 0; suggestion.addEventListener('click', () => clicks++);
      await start(collapsed);
      const check = () => {
        const link = rect(suggestion), heading = rect(caption());
        assert(link.top >= heading.bottom, 'entire correction clears the pinned caption');
        for (const y of [link.top + 1, link.bottom - 1]) assert(suggestion.contains(document.elementFromPoint(link.left + 2, y)), 'caption cannot intercept the suggestion');
        assert(Math.abs(rect(f.content).top - rect(f.list).top) < 1, 'no duplicate caption gap inside the list');
        assert(Math.abs(rect(correction).height - rect(banner).height - 22) < 1, 'caption space is reserved once, before the banner');
      };
      check();
      suggestion.focus(); suggestion.click(); assert(document.activeElement === suggestion && clicks === 1, 'native focus and click handler retained');
      const firstRow = rect(f.content).top;
      correction.remove(); await settle();
      assert(Math.abs(rect(f.content).top - rect(caption()).bottom) < 1, 'removing correction restores normal list spacing');
      f.toolbar.nextElementSibling.after(correction); await settle(); check();
      assert(rect(f.content).top === firstRow, 'reinsertion does not accumulate spacing');
      for (const hidden of ['wrapper', 'banner', 'inline']) {
        if (hidden === 'inline') correction.style.display = 'none';
        else (hidden === 'wrapper' ? correction : banner).hidden = true;
        await settle();
        assert(Math.abs(rect(f.content).top - rect(caption()).bottom) < 1, 'hidden correction restores caption space in the list');
        correction.style.display = ''; correction.hidden = false; banner.hidden = false; await settle(); check();
      }
      f.content.style.height = '1500px'; f.list.scrollTop = 80; await settle();
      assert(rect(suggestion).top >= rect(caption()).bottom && f.list.scrollTop === 80, 'scrolling retains the visible suggestion and native scroll position');
      feature.stop();
      assert(!caption() && getComputedStyle(correction).paddingTop === nativePadding, 'mode OFF restores native geometry');
    }
  });
  await test('mailbox caption uses the native total and occupies only 22px in the list', async () => {
    const f = captionFixture(), paneTop = rect(workspace.querySelector('.Nu.S3')).top;
    await start(true);
    assert(caption().textContent === 'Inbox • 500 threads', 'total rather than 50 visible threads');
    assert(!f.list.contains(caption()) && f.list.hasAttribute('data-gp-mailbox-caption') && rect(caption()).height === 22, 'slim caption outside native scroll surface');
    assert(Math.abs(rect(caption()).top - rect(f.toolbar).bottom) < 1, 'directly below toolbar border');
    assert(rect(workspace.querySelector('.Nu.S3')).top < paneTop && rect(workspace.querySelector('.Nu.S3')).top === rect(f.list).top, 'reading pane receives no caption gap');
    assert(getComputedStyle(caption()).fontSize === '11px', 'small text');
    const top = rect(caption()).top; f.list.scrollTop = 80; await settle();
    assert(rect(caption()).top === top, 'caption remains pinned during native list scrolling');
    feature.stop(); assert(!caption(), 'OFF removes caption');
  });
  await test('short mailbox and label lists stay directly beneath the caption after native layout changes', async () => {
    for (const [hash, name] of [['#inbox','Inbox'],['#sent','Sent'],['#starred','Starred'],['#snoozed','Snoozed'],['#label/Projects%2FFlowserve','Flowserve'],['#search/synthetic','Search results']]) {
      for (const collapsed of [false, true]) {
        feature.stop(); const f = spacedListFixture(hash, name); await start(collapsed);
        const check = () => {
          assert(Math.abs(rect(f.content).top - rect(caption()).bottom) < 1, name + ': conversations immediately follow caption');
          assert(Math.abs(rect(f.footer).bottom + 16 - rect(f.list).bottom) < 1, name + ': short-list footer remains at bottom');
        };
        check();
        for (const height of [48, 288]) {
          f.content.style.height = height + 'px'; window.dispatchEvent(new Event('resize')); await settle(); check();
        }
        f.loading.style.display = 'flex'; await settle(); check();
        f.loading.style.display = 'none'; f.content.replaceWith(f.content.cloneNode(true));
        f.content = f.list.querySelector('.ae4'); window.dispatchEvent(new Event('hashchange')); await settle(); check();
        feature.stop(); assert(!caption(), 'caption removed on OFF');
        assert(Math.abs(rect(f.content).top - rect(f.list).top) < 1 && getComputedStyle(f.content).marginBottom === '0px', 'native spacing restored');
      }
    }
  });
  await test('long lists keep native scrolling with no gap before threads', async () => {
    const f = spacedListFixture(); f.content.style.height = '1500px'; await start(true);
    assert(Math.abs(rect(f.content).top - rect(caption()).bottom) < 1, 'overflowing list immediately follows caption');
    const scrollHeight = f.list.scrollHeight, top = rect(caption()).top;
    f.list.scrollTop = 100; await settle();
    assert(f.list.scrollTop === 100 && f.list.scrollHeight === scrollHeight && rect(caption()).top === top, 'native scrolling and fixed caption retained');
  });
  await test('caption belongs to the toolbar outside the native scroll surface', async () => {
    const f = spacedListFixture('#label/Projects%2FFlowserve', 'Flowserve');
    f.content.style.height = '1500px'; await start(true);
    assert(!f.list.contains(caption()) && caption().parentElement === f.toolbar, 'caption outside scrolling pane, within toolbar');
    assert(getComputedStyle(caption()).position === 'absolute', 'toolbar-anchored header');
    const before = rect(caption()).toJSON();
    assert(document.elementFromPoint(before.left + before.width / 2, before.top + before.height / 2) === caption(), 'caption shields scrolled rows from header clicks');
    let writes = 0; const observer = new MutationObserver(records => { writes += records.length; });
    observer.observe(caption(), { attributes: true, characterData: true, childList: true, subtree: true });
    for (const offset of [1, 12, 150, 600, 10000, 0]) {
      f.list.scrollTop = offset; await settle();
      assert(rect(caption()).top === before.top && rect(caption()).left === before.left && rect(caption()).width === before.width, 'fixed bounds throughout native scrolling');
      assert(document.elementFromPoint(before.left + before.width / 2, before.top + before.height / 2) === caption(), 'scrolled content cannot cover the caption');
    }
    observer.disconnect(); assert(writes === 0, 'scrolling never rewrites caption');
    f.list.style.flex = 'none'; f.list.style.width = '320px'; await settle();
    assert(Math.abs(rect(caption()).width - rect(f.list).width) < 1, 'caption follows native splitter width');
    f.list.scrollTop = 100;
    feature.update({ headerCollapsed: false }); await settle();
    assert(Math.abs(rect(caption()).top - rect(f.toolbar).bottom) < 1 && f.list.scrollTop === 100, 'header expansion moves caption without resetting scroll');
    feature.stop(); assert(!caption() && !f.list.hasAttribute('data-gp-mailbox-caption'), 'OFF cleans up caption and reserved space');
  });
  await test('caption is locked to its toolbar through rapid scroll-pane movement', async () => {
    const f = spacedListFixture('#label/Projects%2FFlowserve', 'Flowserve');
    f.content.style.height = '1500px'; await start(true);
    assert(caption().parentElement === f.toolbar, 'caption is part of the toolbar itself');
    const anchor = rect(f.toolbar).bottom;
    let writes = 0; const observer = new MutationObserver(records => { writes += records.length; });
    observer.observe(caption(), { attributes: true });
    for (const shift of [12, -8, 25, -15, 0]) {
      f.list.style.transform = `translateY(${shift}px)`;
      f.list.scrollTop = shift > 0 ? 600 : 0; await settle();
      assert(rect(caption()).top === anchor && rect(f.toolbar).bottom === anchor, 'caption follows toolbar, never transient pane coordinates');
    }
    observer.disconnect(); assert(writes === 0, 'pane movement cannot rewrite caption positioning');
    assert(!caption().style.getPropertyValue('--gp-caption-top') && !caption().style.getPropertyValue('--gp-caption-left'), 'no independent screen positioning');
    f.toolbar.replaceWith(f.toolbar.cloneNode(true)); await settle();
    const replacement = workspace.querySelector('[gh=tm]');
    assert(caption().parentElement === replacement && Math.abs(rect(caption()).top - rect(replacement).bottom) < 1, 'native toolbar replacement retains its own caption');
    assert(document.querySelectorAll('.gmail-pro-mailbox-caption').length === 1, 'no duplicate captions');
  });
  await test('nested labels show a decoded final name, including literal markup characters', async () => {
    const f = captionFixture('#label/Projects%2FCustomers%2FFlowserve', 'Projects/Customers/Flowserve', '231');
    f.link.href = '#label/Projects/Customers/Flowserve'; await start();
    assert(caption().textContent === 'Flowserve • 231 threads', 'last label component');
    feature.stop(); captionFixture('#label/Projects%2F%3Cb%3E%20%26%20Co', '<b> & Co', '1,250'); await start();
    assert(caption().textContent === '<b> & Co • 1,250 threads' && !caption().querySelector('b'), 'safe text and formatted total');
  });
  await test('caption follows all native mailboxes and search results', async () => {
    for (const [route, name] of [['sent','Sent'],['starred','Starred'],['snoozed','Snoozed'],['drafts','Drafts'],['all','All Mail'],['important','Important'],['spam','Spam'],['trash','Trash'],['scheduled','Scheduled']]) {
      feature.stop(); captionFixture('#' + route, name); await start(); assert(caption().textContent === name + ' • 500 threads', name);
    }
    feature.stop(); const f = captionFixture('#search/subject%3Asynthetic', ''); f.link.parentElement.remove(); await start();
    assert(caption().textContent === 'Search results • 500 threads', 'search title');
  });
  await test('caption persists through floating draft URL changes for Reply, Reply All and Forward', async () => {
    for (const [hash, name] of [['#inbox','Inbox'],['#sent','Sent'],['#label/Projects%2FFlowserve/p2','Flowserve'],['#search/subject%3Asynthetic/p2','Search results']]) {
      for (const action of ['Reply', 'Reply All', 'Forward']) {
        const f = captionFixture(hash, name); f.link.href = hash.replace(/\/p[1-9]\d*$/, ''); await start(true);
        const original = caption(), bounds = rect(original).toJSON(), expected = name + ' • 500 threads';
        const draft = document.createElement('div'); draft.setAttribute('role', 'dialog');
        draft.innerHTML = `<form><input name="composeid" value="synthetic"><textarea aria-label="${action} draft"></textarea></form>`;
        workspace.append(draft); await settle();
        for (const suffix of ['?compose=new-draft', '?compose=saved-draft', '?compose=saved-draft,second-draft', '']) {
          history.replaceState(null, '', hash + suffix); window.dispatchEvent(new Event('hashchange')); await settle();
          assert(caption() === original && caption().textContent === expected, action + ': native draft state keeps the mailbox name and total');
          assert(rect(caption()).top === bounds.top && rect(caption()).width === bounds.width && f.list.hasAttribute('data-gp-mailbox-caption'), action + ': caption position and reserved space persist');
        }
        draft.remove(); feature.stop();
        assert(!caption() && !f.list.hasAttribute('data-gp-mailbox-caption'), 'mode OFF still cleans up');
      }
    }
  });
  await test('draft parameters preserve encoded question marks in label names and search identity', async () => {
    const label = '#label/Projects%2FQuestions%3Fcompose%3Dliteral';
    captionFixture(label, 'Questions?compose=literal', '231');
    history.replaceState(null, '', label + '?compose=synthetic'); await start();
    assert(caption()?.textContent === 'Questions?compose=literal • 231 threads', 'only the actual URL parameter is removed');
    feature.stop();
    const search = '#search/subject%3Aquestions%3Fcompose%3Dliteral'; captionFixture(search, 'Search results');
    history.replaceState(null, '', search + '?compose=synthetic'); await start();
    history.replaceState(null, '', search + '?compose=saved'); window.dispatchEvent(new Event('hashchange')); await settle();
    assert(caption()?.textContent === 'Search results • 500 threads', 'draft identity changes never invalidate an unchanged search count');
  });
  await test('native totals update and mailbox navigation stays conservative while a draft is open', async () => {
    const f = captionFixture(); history.replaceState(null, '', '#inbox?compose=synthetic'); await start();
    assert(caption()?.textContent === 'Inbox • 500 threads', 'startup with an open draft retains the total');
    f.range.querySelectorAll('.ts')[2].firstChild.data = '501'; await settle();
    assert(caption()?.textContent === 'Inbox • 501 threads', 'live native total remains the source of truth');
    const label = '#label/Projects%2FFlowserve'; f.link.href = label; f.link.textContent = 'Flowserve';
    history.replaceState(null, '', label + '?compose=synthetic'); window.dispatchEvent(new Event('hashchange')); await settle();
    assert(caption()?.textContent === 'Flowserve', 'a different mailbox never inherits the previous total');
    f.range.querySelectorAll('.ts')[2].firstChild.data = '231'; await settle();
    assert(caption()?.textContent === 'Flowserve • 231 threads', 'the new native count completes navigation');
  });
  await test('native count edits update singular, approximate and unavailable totals', async () => {
    const f = captionFixture(); await start();
    f.range.innerHTML = '<span class="ts">1</span>–<span class="ts">1</span> of <span class="ts">1</span>'; await settle();
    assert(caption().textContent === 'Inbox • 1 thread', 'singular');
    f.range.querySelectorAll('.ts')[2].firstChild.data = '2,013'; await settle();
    assert(caption().textContent === 'Inbox • 2,013 threads', 'in-place native text mutation');
    f.range.innerHTML = '<span class="ts">1</span>–<span class="ts">50</span> of about <span class="ts">2,013</span>'; await settle();
    assert(caption().textContent === 'Inbox • about 2,013 threads', 'approximation preserved');
    f.range.innerHTML = '<span class="ts">1</span>–<span class="ts">50</span> of <span class="ts">many</span>'; await settle();
    assert(caption().textContent === 'Inbox', 'unknown total is never invented');
  });
  await test('navigation withholds an old count until native pagination updates, including equal totals', async () => {
    const f = captionFixture(); await start();
    history.replaceState(null, '', '#label/Projects%2FFlowserve'); f.link.href = location.hash; f.link.textContent = 'Flowserve';
    window.dispatchEvent(new Event('hashchange')); await settle();
    assert(caption().textContent === 'Flowserve', 'new name does not use Inbox total');
    f.range.querySelectorAll('.ts')[2].firstChild.data = '500'; await settle();
    assert(caption().textContent === 'Flowserve • 500 threads', 'equal native count still completes transition');
    history.replaceState(null, '', location.hash + '/p2'); window.dispatchEvent(new Event('hashchange')); await settle();
    assert(caption().textContent === 'Flowserve • 500 threads', 'pagination retains mailbox identity');
  });
  await test('explicit native empty state shows zero and missing structure stays conservative', async () => {
    const f = captionFixture('#snoozed', 'Snoozed'); f.range.remove();
    f.list.innerHTML = '<div class="ae4"><table role="grid"><tbody></tbody></table><table><tbody><tr><td class="TC" style="height:28px">No snoozed conversations</td></tr></tbody></table></div>';
    await start(); assert(caption().textContent === 'Snoozed • 0 threads', 'confirmed empty');
    f.list.querySelector('.TC').remove(); window.dispatchEvent(new Event('hashchange')); await settle();
    assert(caption().textContent === 'Snoozed', 'missing native count is not zero');
  });
  await test('caption recovers from replaced and cloned list roots without duplicates', async () => {
    const f = captionFixture(); await start();
    f.list.replaceWith(f.list.cloneNode(true)); await settle();
    assert(document.querySelectorAll('.gmail-pro-mailbox-caption').length === 1 && caption().textContent === 'Inbox • 500 threads', 'one caption in replacement list');
    assert(!f.list.hasAttribute('data-gp-mailbox-caption') && workspace.querySelector('.Nu.tf').hasAttribute('data-gp-mailbox-caption'), 'reserved space follows replacement owner');
    caption().remove(); await settle(); assert(caption()?.isConnected, 'native removal recovered');
    await start(); assert(document.querySelectorAll('.gmail-pro-mailbox-caption').length === 1, 'repeated start');
  });
  await test('caption is legible in both themes, truncates long labels, and remains idle', async () => {
    const f = captionFixture('#label/Projects%2F' + 'Long'.repeat(60), 'Long'.repeat(60)); await start();
    assert(getComputedStyle(caption()).textOverflow === 'ellipsis' && rect(caption()).width <= rect(f.list).width, 'bounded long title');
    assert(caption().title === caption().textContent, 'complete title available');
    const dark = getComputedStyle(caption()).color;
    document.documentElement.dataset.gpTheme = 'light'; assert(getComputedStyle(caption()).color !== dark, 'theme-aware neutral color');
    let writes = 0; const observer = new MutationObserver(records => { writes += records.length; });
    observer.observe(caption(), { childList: true, characterData: true, attributes: true, subtree: true });
    for (let i=0; i<100; i++) workspace.querySelector('.ii').append(document.createTextNode('synthetic'));
    window.dispatchEvent(new Event('resize')); await settle(); observer.disconnect();
    assert(writes === 0, 'no caption writes from unchanged counts or message contents');
  });
  await test('mailbox spinner appears before native click handling and restores the original dots on load', async () => {
    const f=loadingFixture(); await start(); const menu=f.alpha.querySelector('[data-label-name]'), dot=menu.firstElementChild;
    const original=menu.innerHTML, nativeThread=f.identity(); let immediate=false, menus=0;
    f.alpha.addEventListener('click', () => { immediate=!!spinner(); }); menu.addEventListener('click',()=>menus++);
    f.click(f.alpha);
    assert(immediate && spinner()?.getAttribute('role')==='status', 'synchronous accessible feedback');
    assert(f.identity()===nativeThread && nativeThread.getAttribute('data-thread-id')==='inbox-thread', 'current messages retained while Gmail loads');
    assert(getComputedStyle(dot).visibility==='hidden' && getComputedStyle(spinner(),'::before').borderTopWidth==='2px', 'ring replaces native dots');
    assert(rect(menu).width===20 && rect(menu).height===20, 'native menu geometry unchanged');
    await settle(); assert(spinner(), 'route/selection changes alone never indicate loaded');
    f.commit(); await settle();
    assert(!spinner() && menu.innerHTML===original && !menu.hasAttribute('data-gp-mailbox-loading') && !menu.parentElement.hasAttribute('data-gp-mailbox-loading'), 'original nodes/attributes restored');
    dot.click(); assert(menus===1 && menu.firstElementChild===dot, 'native menu handlers remain intact');
  });
  await test('native Inbox uses its existing empty indicator slot and restores it after loading', async () => {
    const f=loadingFixture(); await start(); f.click(f.alpha); f.commit('alpha-ready'); await settle();
    const slot=f.inbox.querySelector('.nL'), original=slot.outerHTML;
    f.click(f.inbox); assert(slot.contains(spinner()), 'Inbox immediately owns feedback');
    const box=spinner().getBoundingClientRect(); assert(box.width===20 && box.height===20, 'empty native slot provides a stable ring area');
    await settle(); assert(spinner(), 'Inbox route alone still waits for content');
    f.commit('inbox-ready'); await settle(); assert(!spinner() && slot.outerHTML===original, 'native empty slot fully restored');
  });
  await test('staged mailbox rows wait for native identity metadata before clearing the spinner', async () => {
    const f=loadingFixture(); await start(); f.click(f.alpha); await settle();
    const table=f.list.querySelector('table'); table.replaceWith(table.cloneNode(true));
    const identity=f.identity(); identity.removeAttribute('data-thread-id'); await settle();
    assert(spinner(), 'incomplete replacement does not signal completion');
    identity.setAttribute('data-thread-id','alpha-ready'); await settle(); assert(!spinner(), 'late native metadata completes load');
  });
  await test('native loading keeps the spinner until completion even when rows and counts update early', async () => {
    const f=loadingFixture(); await start(); f.click(f.alpha); f.busy(true); await settle();
    f.commit(); f.range.querySelectorAll('.ts')[2].textContent='12'; await settle();
    assert(spinner(), 'still busy during progressive loading');
    f.busy(false); await settle(); assert(!spinner(), 'native loading completion clears');
    f.click(f.beta); f.busy(true); f.busy(false); await settle();
    assert(!spinner(), 'cached loading cycle within one mutation batch clears too');
  });
  await test('rapid mailbox clicks move one spinner and ignore completion from the earlier destination', async () => {
    const f=loadingFixture(); await start(); f.click(f.alpha); f.busy(true); await settle();
    f.click(f.beta); assert(document.querySelectorAll('.gmail-pro-mailbox-spinner').length===1 && f.beta.contains(spinner()) && !f.alpha.querySelector('[data-gp-mailbox-loading]'), 'latest destination owns one spinner');
    f.commit('late-alpha'); await settle(); assert(f.beta.contains(spinner()), 'earlier rows cannot clear a still-loading destination');
    f.commit('beta-ready'); f.busy(false); await settle(); assert(!spinner(), 'latest load completes');
  });
  await test('same-count and empty mailboxes clear loading using native completion evidence', async () => {
    const f=loadingFixture(); await start(); f.click(f.alpha); await settle();
    f.range.querySelectorAll('.ts')[2].firstChild.data='500'; await settle();
    assert(!spinner(), 'equal native count commit completes an identical cached list');
    f.click(f.beta); await settle(); f.range.remove();
    f.list.querySelector('.ae4').innerHTML='<table role="grid"><tbody></tbody></table><table><tbody><tr><td class="TC">No conversations</td></tr></tbody></table>';
    await settle(); assert(!spinner(), 'confirmed native empty state completes');
  });
  await test('mailbox spinner rebinds native sidebar/menu replacements and releases detached owners', async () => {
    const f=loadingFixture(); await start(); f.click(f.alpha); await settle();
    const oldSlot=f.alpha.querySelector('.nL'), clone=f.alpha.cloneNode(true); f.alpha.replaceWith(clone);
    await settle(); assert(clone.contains(spinner()) && document.querySelectorAll('.gmail-pro-mailbox-spinner').length===1, 'cloned sidebar rebinds without duplicates');
    assert(!oldSlot.hasAttribute('data-gp-mailbox-loading') && !oldSlot.querySelector('.gmail-pro-mailbox-spinner'), 'detached slot released');
    f.commit(); await settle(); assert(!spinner() && !clone.querySelector('[data-gp-mailbox-loading]'), 'clone completion releases inherited marks');
  });
  await test('menu, expansion, modified clicks, current mailbox and mode OFF retain native behavior', async () => {
    const f=loadingFixture(); await start();
    for (const modifiers of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true}]) {
      f.alpha.querySelector('a').dispatchEvent(new MouseEvent('click',{bubbles:true,button:0,...modifiers}));
      assert(!spinner(), 'modified click ignored'); history.replaceState(null,'','#inbox');
    }
    f.alpha.querySelector('[data-label-name]').click(); assert(!spinner(), 'menu click ignored');
    const expand=document.createElement('a'); expand.href='#label/Projects'; expand.setAttribute('aria-label','Expand label: Projects'); f.alpha.querySelector('.TN').prepend(expand);
    expand.click(); assert(!spinner(), 'expansion link ignored'); history.replaceState(null,'','#inbox');
    f.click(f.inbox); assert(!spinner(), 'current mailbox ignored');
    feature.stop(); f.click(f.alpha); assert(!spinner(), 'mode OFF ignored');
  });
  await test('navigation away, disabled mode, ignored clicks and expired loads release loading state', async () => {
    const f=loadingFixture(); await start(); f.click(f.alpha); await settle();
    history.replaceState(null,'','#sent'); window.dispatchEvent(new PopStateEvent('popstate')); assert(!spinner(), 'Back/other navigation cancels immediately');
    history.replaceState(null,'','#inbox'); f.click(f.alpha); feature.stop();
    assert(!spinner() && !f.nav.querySelector('[data-gp-mailbox-loading]'), 'OFF releases all owned presentation');
    history.replaceState(null,'','#inbox'); await start(); f.alpha.setAttribute('data-native-ignore','');
    const nativeTimeout=window.setTimeout; let expire;
    window.setTimeout=(fn,ms,...args)=>ms===15000 ? (expire=fn,-999) : nativeTimeout(fn,ms,...args);
    try { f.click(f.alpha); assert(spinner() && expire, 'ignored native navigation is bounded'); expire(); assert(!spinner(), 'timeout restores dots'); }
    finally { window.setTimeout=nativeTimeout; }
  });
  await test('pending mailbox spinner stays idle through unrelated row state and owned marker changes', async () => {
    const f=loadingFixture(); await start(); f.click(f.alpha); await settle();
    let writes=0; const observer=new MutationObserver(records=>{writes+=records.length;});
    observer.observe(spinner().parentElement,{childList:true,attributes:true,subtree:true});
    f.identity().closest('tr').classList.add('zE','aps'); f.identity().setAttribute('data-gp-message-row','');
    await settle(); observer.disconnect(); assert(writes===0 && spinner(), 'no polling, repeated spinner writes, or false completion');
  });
  await test('classic mailbox navigation may use WR without being mistaken for the integrated app rail', async () => {
    const f=mailboxFixture();f.nav.classList.add('aeN','WR');f.nav.style.boxSizing='content-box';
    workspace.querySelector('[aria-label="Main menu"]').setAttribute('aria-expanded','true');
    await start();
    assert(f.nav.matches(GmailPro.selectors.mailboxNavigation)&&!f.nav.matches(GmailPro.selectors.appRail),'mailbox/app identity comes from native structure');
    assert(f.composeShell.querySelectorAll('.gmail-pro-sidebar-brand').length===1&&f.root.hasAttribute('data-gp-mailboxes'),'brand and consolidated Mailboxes remain active');
    assert(rect(f.nav).width===216&&getComputedStyle(f.nav).backgroundColor==='rgb(28, 32, 33)','legacy mailbox receives the theme and design width');
    assert(getComputedStyle(f.inbox.querySelector('a')).color==='rgb(0, 174, 255)','selected mailbox retains its accent');
  });
  await test('integrated Chat/Meet rail stays native while the separate mailbox owner receives Gmail Pro chrome', async () => {
    const f = integratedMailboxFixture(); await start();
    assert(rect(f.rail).width === 72, 'the app rail never receives the mailbox width');
    assert(rect(f.frame).width === 216 && rect(f.nav).width === 216, 'the actual mailbox frame and owner follow the 216px design');
    assert(getComputedStyle(f.nav).backgroundColor === 'rgb(28, 32, 33)', 'mailboxes use the dark sidebar palette');
    assert(f.composeShell.querySelectorAll('.gmail-pro-sidebar-brand').length === 1 && !f.rail.querySelector('.gmail-pro-sidebar-brand'), 'brand belongs to the mailbox column');
    assert(f.root.hasAttribute('data-gp-mailboxes') && f.title.textContent === 'Mailboxes', 'native mailbox sections consolidate');
    assert(workspace.querySelectorAll('.gmail-pro-toolbar-compose').length === 1, 'the native modern Compose control is bridged once');
    feature.stop(); document.documentElement.className = '';
    assert(rect(f.rail).width === 72 && rect(f.frame).width === 256 && rect(f.nav).width === 256, 'OFF restores native widths');
    assert(!f.nav.querySelector('.gmail-pro-sidebar-brand') && f.title.textContent === 'Labels' && !f.source.hasAttribute('gh'), 'OFF restores native markup without adding legacy attributes');
  });
  await test('integrated mailbox replacement and collapse rebind once without changing the app rail', async () => {
    const f = integratedMailboxFixture(); await start();
    const replacement = f.nav.cloneNode(true); f.nav.replaceWith(replacement); await settle();
    assert(replacement.querySelectorAll('.gmail-pro-sidebar-brand').length === 1 && workspace.querySelectorAll('.gmail-pro-toolbar-compose').length === 1, 'replacement adopts one brand and one toolbar control');
    assert(rect(f.rail).width === 72 && replacement.querySelector('.nM').hasAttribute('data-gp-mailboxes'), 'replacement keeps the owners separate');
    workspace.querySelector('[aria-label="Main menu"]').setAttribute('aria-expanded', 'false');
    f.frame.style.width = '56px'; replacement.style.width = '56px'; window.dispatchEvent(new Event('resize')); await settle();
    assert(rect(f.rail).width === 72 && rect(f.frame).width === 56 && rect(replacement).width === 56, 'collapsed mailboxes retain native sizing');
    assert(replacement.querySelector('.gmail-pro-sidebar-brand').hasAttribute('data-compact'), 'the existing compact wordmark is reused');
  });
  window.removeEventListener('resize',nativeResize);
  results.textContent += `\n${passes} passed; ${failures} failed.\n`;
  results.dataset.done='true'; results.dataset.failures=String(failures);
})();
