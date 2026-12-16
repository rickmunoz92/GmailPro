(async () => {
  "use strict";
  const app = GmailPro, workspace = document.getElementById("workspace"), result = document.getElementById("results"), reports = [];
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const settle = () => new Promise(resolve => setTimeout(resolve, 80));
  const css = node => getComputedStyle(node);
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const showingNative = (summary, text) => summary.textContent===text && summary.checkVisibility() &&
    !summary.closest('.gE').querySelector('.gmail-pro-recipient-status');

  const button = key => workspace.querySelector(`[data-gp-message-action="${key}"]`);
  const settings = {appleMailModeEnabled:true,appearanceTheme:"dark",accentColor:"blue"};
  const start = () => { app.appearance.start(settings); app.readingPane.start(settings); };
  const clicks = [];
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const mockClipboard = writeText => Object.defineProperty(navigator, 'clipboard', {configurable:true,value:{writeText}});
  const bodyHTML = '<p>Simple message text <a href="#link">link</a></p><table style="width:1400px;background:#122333;color:white"><tbody><tr><td>Wide table</td></tr></tbody></table><img width="50" height="30" alt="Image" src="../icons/icon32.png"><blockquote>Quoted history</blockquote><p style="font:16px Georgia;color:#573595">Signature</p>';
  function fixture(id = "one", {hook=true, all=true, reaction=true, body=bodyHTML} = {}) {
    const main = document.createElement("div"); main.setAttribute("role", "main");
    main.innerHTML = `<div gh="tm"><div gh="mtb"><div class="G-tF"><div><button aria-label="Archive">Archive</button></div><div class="labels"><button aria-label="Labels">Labels</button>${hook ? '<button data-tooltip="Phish Alert">Hook</button>' : ''}</div><div class="more"><div role="button" aria-label="More email options" tabindex="0">More</div></div></div></div></div><div class="iY"><div class="V8djrc"><div class="ha"><h2 data-thread-perm-id="${id}" data-legacy-thread-id="legacy-${id}">Synthetic subject</h2><span role="status">External sender warning</span></div></div><div class="aHU"><div><div data-container-id="0:msg:kopisummary" role="button">Summarize this email</div></div><div role="list"><div role="listitem" aria-expanded="true" tabindex="-1" jsaction="message:.CLIENT"><div><div data-message-id="message-${id}" data-legacy-message-id="legacy-message-${id}" class="adn"><div class="aju"><div class="aCi"><span><img class="ajn ajo" width="40" height="40" alt="Avatar" src="../icons/icon32.png"></span></div></div><div class="gs"><div class="gE"><h3 class="gD">Synthetic sender</h3><span class="g3">10:00 AM</span><div class="ajw">To: Synthetic recipient <button aria-label="Show details">Details</button></div></div><div><div class="ii"><div class="a3s">${body}</div></div></div><div role="region" aria-label="Attachments">Attachment download</div></div></div></div></div></div></div><div class="btDi4d"><div class="amr"><div class="nr"><div class="amn">${all ? '<span class="ams bkI" role="link" tabindex="0">Reply all</span>' : ''}<span class="ams bkH" role="link" tabindex="0">Reply</span><span class="ams bkG" role="link" tabindex="0">Forward</span><button ${reaction ? 'aria-label="Add reaction"' : 'aria-label="Reactions unavailable" disabled'}>Emoji</button></div></div></div></div><div class="aE0"></div></div>`;
    workspace.append(main);
    const shell = main.querySelector('.iY'), footer = main.querySelector('.amn');
    for (const [key, selector] of [['replyAll','.bkI'],['reply','.bkH'],['forward','.bkG'],['reaction','button']]) footer.querySelector(selector)?.addEventListener('click', event => clicks.push({id,key,shift:event.shiftKey}));
    return {main,shell,footer,body:main.querySelector('.a3s'),toolbar:main.querySelector('[gh=mtb]')};
  }
  function recipients(f, kinds = ['To','CC','BCC']) {
    const header=f.main.querySelector('.gE .ajw'), summary=document.createElement('span'); summary.className='hb';
    summary.innerHTML=kinds.map((kind,i)=>`${i?', ':''}${kind.toLowerCase()}${i?':':''} <span class="g2" email="${kind.toLowerCase()}+tag@example.test"><span>${kind} Person</span></span>${kind==='To'?', <span class="g2" data-hovercard-id="Other.Person@example.test">Other Person</span>':''}`).join('');
    const details=header.querySelector('button'), row=document.createElement('div'); row.className='ady'; details.className='ajy';
    header.before(row); header.replaceChildren(summary); row.append(header,details);
    nativeDetails(f, kinds.map(kind => ({kind, people:[...summary.querySelectorAll('.g2')].filter(node =>
      (node.getAttribute('email') || '').startsWith(kind.toLowerCase()+'+') || (kind==='To' && !node.hasAttribute('email')))})));
    const sender=f.main.querySelector('.gD'); sender.setAttribute('email','Sender.Name+tag@example.test'); sender.setAttribute('role','gridcell'); sender.setAttribute('tabindex','-1');
    return summary;
  }
  function nativeDetails(f, fields) {
    const popup=document.createElement('div'); popup.className='ajA'; popup.hidden=true;
    const body=document.createElement('tbody'), table=document.createElement('table'), panel=document.createElement('div');
    panel.className='ajB'; table.className='ajC'; table.append(body); panel.append(table); popup.append(panel);
    for(const {kind,people} of fields) {
      const row=document.createElement('tr'), label=document.createElement('th'), cell=document.createElement('td');
      label.scope='row'; label.textContent=kind.toLowerCase()+':';
      for(const person of people) {const contact=document.createElement('span');contact.setAttribute('email',person.getAttribute('email')||person.getAttribute('data-hovercard-id'));cell.append(contact);}
      row.append(label,cell);body.append(row);
    }
    f.main.querySelector('.gs').append(popup); return popup;
  }
  function floatingDraft() {
    const dialog=document.createElement('section');
    dialog.setAttribute('role','dialog');
    dialog.innerHTML='<form><input type="hidden" name="composeid"><div role="listbox"><input role="combobox" aria-label="To recipients"></div><div role="listbox"><input role="combobox" aria-label="CC recipients"></div></form>';
    workspace.append(dialog);
    return dialog;
  }
  async function checkRecipientMove(f,dialog) {
    const [to,cc]=dialog.querySelectorAll('[role="combobox"]');
    const heading=f.main.querySelector('h2'), bounds=f.toolbar.getBoundingClientRect.bind(f.toolbar);
    const visibility=heading.checkVisibility.bind(heading);
    let reads=0, checks=0;
    f.toolbar.getBoundingClientRect=()=>{reads++;return bounds();};
    heading.checkVisibility=options=>{checks++;return visibility(options);};
    const chip=document.createElement('span');
    chip.setAttribute('role','option');chip.dataset.hovercardId='new@example.test';
    chip.textContent='Synthetic contact';
    const preview=chip.cloneNode(true);
    try {
      to.focus();
      to.dispatchEvent(new KeyboardEvent('keydown',{key:'n',bubbles:true}));
      to.before(chip);chip.click();await wait(0);
      chip.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
      to.blur();chip.style.opacity='.4';await wait(0);
      cc.focus();chip.remove();await wait(0);
      cc.before(chip);chip.style.opacity='';cc.click();await wait(0);
      assert(!reads && !checks,'recipient focus and clicks caused '+reads+' toolbar reads and '+checks+' heading checks');
      // A detached drag preview is added and removed in separate tasks.
      document.body.append(preview);await wait(0);preview.remove();await wait(0);
      assert(!reads && !checks,'recipient preview caused '+reads+' toolbar reads and '+checks+' heading checks');
      assert(document.activeElement===cc && chip.parentNode===cc.parentNode,'native destination retains focus and chip');
    } finally {
      preview.remove();delete f.toolbar.getBoundingClientRect;delete heading.checkVisibility;
    }
  }
  async function test(name, run) {
    try { await run(); reports.push(`PASS ${name}`); }
    catch(error) { reports.push(`FAIL ${name}: ${error.message}`); }
    app.readingPane.stop(); app.appearance.stop(); app.messageZoom.stop(); app.reverseThreads.stop(); app.autoBcc.stop();
    if (originalClipboard) Object.defineProperty(navigator,'clipboard',originalClipboard); else delete navigator.clipboard;
    workspace.replaceChildren(); clicks.length = 0; await settle();
    result.textContent = reports.join('\n');
  }
  const preview = new URLSearchParams(location.search);
  if (preview.has('preview')) {
    const f=fixture('preview');
    recipients(f);
    if(preview.get('preview')==='unavailable') {
      f.main.querySelector('.ajA').remove();f.main.querySelector('.ajy').setAttribute('role','button');
    }
    if(preview.has('width')) f.main.style.width=Number(preview.get('width'))+'px';
    if(preview.get('theme')==='light') settings.appearanceTheme='light';
    const paste=document.createElement('input'); paste.setAttribute('aria-label','Clipboard verification'); paste.placeholder='Paste here to verify a copied address';
    workspace.append(paste);
    f.footer.addEventListener('click',()=>{ result.textContent='Native action invoked: '+clicks.at(-1)?.key; });
    start(); result.textContent='Synthetic visual preview — no Gmail connection.'; return;
  }
  function emptyPane() {
    const main=document.createElement('main');main.setAttribute('role','main');
    main.innerHTML='<div class="Nu S3"><div class="apa"><div class="apb">No conversations selected<div class="apc"><button>Native illustration</button></div></div></div></div>';
    workspace.append(main);return {main,host:main.querySelector('.apa'),label:main.querySelector('.apb')};
  }
  await test('empty reading pane uses singular thread text and restores native chrome',async()=>{
    const f=emptyPane(), native=f.main.innerHTML, text=f.label.firstChild, illustration=f.label.firstElementChild;
    const body=document.createElement('div');body.className='a3s';body.innerHTML=native;
    const draft=document.createElement('form');draft.innerHTML=native;f.main.append(body,draft);
    let clicks=0;illustration.querySelector('button').addEventListener('click',()=>clicks++);
    app.readingPane.start({appleMailModeEnabled:false});await settle();assert(text.data==='No conversations selected','mode OFF leaves native wording');
    start();await settle();
    assert(text.data==='No thread selected'&&f.label.firstElementChild===illustration,'singular label preserves illustration identity');
    illustration.querySelector('button').click();assert(clicks===1,'native handlers retained');
    assert(body.innerHTML===native&&draft.innerHTML===native,'received content and drafts remain untouched');
    text.data='No conversations selected';await settle();assert(text.data==='No thread selected','Gmail text redraw is normalized');
    const replacement=f.label.cloneNode(true);replacement.firstChild.data='No conversations selected';f.label.replaceWith(replacement);await settle();
    assert(replacement.firstChild.data==='No thread selected'&&text.data==='No conversations selected','replacement adopted and detached label released');
    let changes=0;const observer=new MutationObserver(records=>changes+=records.length);observer.observe(replacement,{subtree:true,characterData:true,childList:true});
    window.dispatchEvent(new Event('resize'));await settle();observer.disconnect();assert(changes===0,'settled label has no mutation loop');
    app.readingPane.stop();assert(replacement.firstChild.data==='No conversations selected','OFF restores the current native label');
  });
  await test('empty reading pane handles delayed labels and preserves later Gmail changes',async()=>{
    const f=emptyPane();f.label.remove();start();await settle();
    f.label.firstChild.data='Loading…';f.host.append(f.label);await settle();
    f.label.firstChild.data='No conversations selected';await settle();assert(f.label.firstChild.data==='No thread selected','late placeholder text is observed');
    f.label.firstChild.data='Mailbox temporarily unavailable';await settle();
    app.readingPane.stop();assert(f.label.firstChild.data==='Mailbox temporarily unavailable','native takeover is never overwritten');
  });
  await test('native interface headings and notices consistently use thread wording',async()=>{
    const f=emptyPane(), chrome=document.createElement('div');
    chrome.innerHTML='<div class="a0V"><h2 tabindex="-1">Conversations</h2></div><div class="biW"><div class="Th"><div class="T-I"><span class="Bn">Conversations</span></div></div></div><div class="Aitr4c">Couldn’t load your conversations</div><div class="b8" role="alert"><div class="J-J5-Ji"><div class="vh"><span class="aT"><span class="bAq">Conversation archived.</span><span class="bAo"><button>Undo</button></span></span></div></div></div>';
    f.main.append(chrome);const notice=chrome.querySelector('.bAq'), undo=chrome.querySelector('button');
    let undone=0;undo.addEventListener('click',()=>undone++);
    const sdk=chrome.querySelector('.b8').cloneNode(true);sdk.querySelector('.vh').classList.add('inboxsdk__butterbar');f.main.append(sdk);
    start();await settle();
    assert(chrome.querySelector('h2').textContent==='Threads'&&chrome.querySelector('.Bn').textContent==='Threads','headings and search labels updated');
    assert(chrome.querySelector('.Aitr4c').textContent==='Couldn’t load your threads'&&notice.textContent==='Thread archived.','errors and singular notices updated');
    assert(sdk.querySelector('.bAq').textContent==='Conversation archived.','third-party notification is not treated as Gmail chrome');
    undo.click();assert(undone===1,'native Undo handler retained');
    notice.firstChild.data='2 conversations marked as unread.';await settle();assert(notice.textContent==='2 threads marked as unread.','plural native redraw is updated');
    notice.firstChild.data='CONVERSATION';await settle();assert(notice.textContent==='THREAD','native capitalization retained');
    notice.textContent='Conversation moved to Conversations.';await settle();assert(notice.textContent==='Thread moved to Conversations.','user label names are not renamed');
    const destination=document.createElement('span');destination.textContent='Conversations';notice.replaceChildren(document.createTextNode('Conversation labeled '),destination);await settle();
    assert(notice.textContent==='Thread labeled Conversations'&&notice.lastChild===destination,'nested destination labels retain their text and identity');
    app.readingPane.stop();assert(chrome.querySelector('h2').textContent==='Conversations'&&notice.textContent==='Conversation labeled Conversations','OFF restores the latest native labels');
  });
  await test('mode OFF leaves native controls and markup untouched', async () => {
    const f=fixture(), before=f.main.innerHTML; app.readingPane.start({appleMailModeEnabled:false}); await settle();
    assert(f.main.innerHTML===before && !button('reply'), 'OFF inert');
  });
  await test('recipient labels use requested casing/colors and restore without replacing contacts', async () => {
    const f=fixture(), header=f.main.querySelector('.gE .ajw');
    const summary=document.createElement('span'); summary.className='hb';
    summary.innerHTML='to <span class="g2" email="one@example.test">One</span>, cc: <span class="g2">Two</span>, bcc: <span class="g2">Three</span>';
    header.prepend(summary);
    const people=[...summary.querySelectorAll('.g2')];
    people[1].setAttribute('email','two@example.test');people[2].setAttribute('email','three@example.test');
    nativeDetails(f, ['To','CC','BCC'].map((kind,i)=>({kind,people:[people[i]]})));
    const original=summary.innerHTML, contact=summary.querySelector('.g2');
    const decoy=summary.cloneNode(true); f.body.append(decoy); const bodyBefore=f.body.innerHTML;
    let clicked=0; contact.addEventListener('click',()=>clicked++);
    start(); await settle();
    assert(summary.textContent==='To: One\nCC: Two\nBCC: Three','all fields on separate lines');
    assert(css(summary).color==='rgb(222, 224, 226)' && css(contact).color==='rgb(156, 158, 160)','exact label and recipient colors');
    assert(summary.querySelector('.g2')===contact,'native contact node retained');
    assert(f.body.innerHTML===bodyBefore,'received HTML untouched');
    summary.firstChild.data='to '; await settle();
    assert(summary.firstChild.data==='To: ','native text refresh normalized');
    app.readingPane.stop(); assert(summary.innerHTML===original,'native labels restored on OFF');
    contact.click(); assert(clicked===1,'native contact handler restored on OFF');
  });
  for (const kinds of [['To'],['To','CC'],['To','BCC'],['To','CC','BCC']]) await test(kinds.join('+')+' uses consecutive recipient lines in light and dark themes',async()=>{
    const f=fixture(), summary=recipients(f,kinds), original=summary.innerHTML;
    start(); await settle();
    for (const theme of ['light','dark']) {
      app.appearance.update({appearanceTheme:theme}); await settle();
      const people=[...summary.querySelectorAll('.g2')];
      assert(Math.abs(people[0].getBoundingClientRect().top-people[1].getBoundingClientRect().top)<2,'To recipients share a line');
      for(let i=2;i<people.length;i++) {
        const previous=people[i-1].getBoundingClientRect(), current=people[i].getBoundingClientRect();
        assert(current.top>=previous.bottom && current.top-previous.top<25,'next field directly below previous field');
        assert(Math.abs(current.left-people[0].getBoundingClientRect().left)<12,'field aligns with To');
      }
      assert(summary.textContent.split('\n').length===kinds.length,'no empty recipient rows');
      assert(f.main.querySelector('[aria-label="Show details"]').checkVisibility(),'Details stays available');
    }
    app.readingPane.stop(); assert(summary.innerHTML===original,'exact native markup restored');
  });
  await test('recipient rows wrap in a narrow pane and repeated refreshes do not add line breaks',async()=>{
    const f=fixture(), summary=recipients(f); f.main.style.width='280px';
    start(); await settle(); const before=summary.innerHTML;
    window.dispatchEvent(new Event('resize')); window.dispatchEvent(new Event('resize')); await settle();
    assert(summary.innerHTML===before,'refresh is idempotent');
    const last=summary.querySelector('.g2:last-child').getBoundingClientRect();
    assert(last.bottom<=f.body.getBoundingClientRect().top,'all recipient rows above body');
    assert(summary.parentElement.scrollWidth<=summary.parentElement.clientWidth+1,'recipient summary does not overflow');
  });
  await test('native details separate a merged To/CC summary and preserve native contacts and BCC',async()=>{
    const f=fixture(), summary=recipients(f), popup=f.main.querySelector('.ajA'); popup.remove();
    summary.innerHTML='to <b><span class="g2" email="cc@example.test">Copied first</span></b>, <span class="g2" email="to@example.test">Direct</span>, <span class="g2" email="cc2@example.test">Copied second</span>, bcc: <span class="g2" email="bcc@example.test">Private</span>, bcc: <span class="g2" email="bcc2@example.test">Also private</span>';
    const people=[...summary.querySelectorAll('.g2')], before=summary.innerHTML, details=f.main.querySelector('.ajy');
    details.setAttribute('role','button'); let toggles=0, clicks=0;
    people[0].addEventListener('click',()=>clicks++);
    details.addEventListener('click',()=>{
      toggles++;
      if(toggles===1) {const popup=nativeDetails(f,[{kind:'To',people:[people[1]]},{kind:'CC',people:[people[2],people[0]]},{kind:'BCC',people:[people[3],people[4]]}]);popup.hidden=false;popup.focus();}
      else f.main.querySelector('.ajA').hidden=true;
    });
    f.main.tabIndex=0; f.main.focus(); start(); await settle();
    assert(summary.textContent==='To: Direct\nCC: Copied second, Copied first\nBCC: Private, Also private','authoritative fields and order, including bold contact wrapper');
    assert(summary.querySelectorAll('.g2')[2]===people[0] && summary.querySelector('b').contains(people[0]),'native nodes and wrappers retained');
    assert(toggles===2 && f.main.querySelector('.ajA').hidden && document.activeElement===f.main,'native details closed and original focus restored');
    window.dispatchEvent(new Event('resize')); await settle(); assert(toggles===2,'no repeated details gestures');
    app.readingPane.stop(); assert(summary.innerHTML===before,'exact merged native markup restored');people[0].click();assert(clicks===1,'native contact listener retained');
  });
  await test('a second toolbar owner cannot cause endless repositioning',async()=>{
    const f=fixture();start();await settle();
    const group=f.toolbar.querySelector('.gmail-pro-message-actions'),other=group.cloneNode(true);
    group.after(other);await settle();
    assert(!group.isConnected && other.isConnected,'yield to an older copy that ignores startup ownership');
    assert(f.toolbar.querySelectorAll('.gmail-pro-message-actions').length===1,'only one action group remains');
  });
  await test('equivalent recipient text from another renderer does not provoke a rewrite',async()=>{
    const f=fixture(),summary=recipients(f);
    f.footer.remove();start();await settle();
    const original=summary.textContent;
    for(const node of [...summary.childNodes])if(node.nodeType===Node.TEXT_NODE)node.replaceWith(node.cloneNode());
    const rendered=[...summary.childNodes];
    await settle();
    assert(summary.textContent===original && rendered.every((node,i)=>node===summary.childNodes[i]),'identical recipient markup stays in place');
  });
  await test('native recipients stay visible while waiting for matching native details',async()=>{
    const f=fixture(), summary=recipients(f,['To','BCC']);f.main.querySelector('.ajA').remove();
    const details=f.main.querySelector('.ajy');details.setAttribute('role','button');
    const people=[...summary.querySelectorAll('.g2')], before=summary.innerHTML, nativeText=summary.textContent;
    start();await settle();assert(showingNative(summary,nativeText),'native recipients visible while loading');
    const decoy=nativeDetails(f,[{kind:'To',people:[people[0]]},{kind:'CC',people:[people[1]]},{kind:'BCC',people:[people[2]]}]);
    f.body.append(decoy);await settle();assert(showingNative(summary,nativeText),'quoted body cannot supply native field mapping');
    f.main.querySelector('.gs').append(decoy);await settle();
    assert(summary.textContent==='To: To Person\nCC: Other Person\nBCC: BCC Person','late native details normalize the same summary');
    app.readingPane.stop();assert(summary.innerHTML===before,'original labels restored after deferred details');
  });
  await test('a fresh sent header renders Details-only CC and BCC and retains them when the popup is removed',async()=>{
    const f=fixture(),summary=recipients(f),message=summary.closest('[data-message-id]');
    f.main.querySelector('.ajA').remove();
    const [direct,,copied,blind]=summary.querySelectorAll('.g2');
    summary.replaceChildren(document.createTextNode('to '),direct,document.createTextNode(', …'));
    const control=f.main.querySelector('.ajy');
    const original=summary.textContent,writes=[];mockClipboard(async address=>writes.push(address));
    let toggles=0,popup;
    control.addEventListener('click',()=>{
      if(++toggles===1) {
        popup=nativeDetails(f,[{kind:'To',people:[direct]},{kind:'CC',people:[direct,copied]},{kind:'BCC',people:[blind]}]);
        const [,copiedDetail,blindDetail]=popup.querySelectorAll('tr:nth-child(n+2) [email]');
        copiedDetail.textContent='Copied Person <cc+tag@example.test>';
        blindDetail.setAttribute('data-hovercard-id',blindDetail.getAttribute('email'));
        blindDetail.removeAttribute('email');
        const empty=popup.querySelector('tbody').insertRow();
        empty.innerHTML='<th scope="row">cc:</th><td></td>';
        popup.hidden=false;
      } else popup.remove();
    });
    message.removeAttribute('data-legacy-message-id');
    start();await settle();assert(showingNative(summary,original),'optimistic header still shows its native recipients');
    message.setAttribute('data-legacy-message-id','delivered-message');
    await settle();assert(toggles===0,'control is still initializing');
    control.setAttribute('role','button');
    await settle();assert(toggles===2 && !popup.isConnected,'complete native Details opened and closed automatically');
    assert(summary.textContent==='To: To Person\nCC: to+tag@example.test, Copied Person\nBCC: bcc+tag@example.test','all verified fields and cross-field addresses rendered');
    assert(summary.querySelector('.g2')===direct,'available native contact retained');
    summary.querySelector('.g2:last-child').click();await settle();
    assert(writes.at(-1)==='bcc+tag@example.test','Details-only contact can copy its address');
    control.removeAttribute('role');
    await settle();
    message.setAttribute('data-message-id','reused-message');
    message.setAttribute('data-legacy-message-id','legacy-reused-message');
    await settle();assert(showingNative(summary,original),'reused header cannot inherit another message’s recipients');
  });
  for(const stop of [false,true]) await test('deferred native details close '+(stop?'during mode cleanup':'before retaining recipient fields'),async()=>{
    const f=fixture(),summary=recipients(f,['To','BCC']);f.main.querySelector('.ajA').remove();
    const details=f.main.querySelector('.ajy'),people=[...summary.querySelectorAll('.g2')];details.setAttribute('role','button');
    let popup,toggles=0;details.addEventListener('click',()=>{
      if(++toggles===1) setTimeout(()=>{
        popup=nativeDetails(f,[{kind:'To',people:[people[0]]},{kind:'CC',people:[people[1]]},{kind:'BCC',people:[people[2]]}]);
        popup.hidden=false;if(stop)app.readingPane.stop();
      },20);
      else popup.hidden=true;
    });
    start();await settle();assert(toggles===2 && popup.hidden,'only the owned delayed popup closes');
    if(!stop)assert(summary.textContent==='To: To Person\nCC: Other Person\nBCC: BCC Person','deferred table supplies the actual fields');
  });
  await test('native comment markers preserve recipient formatting and restore exactly',async()=>{
    const f=fixture(),summary=recipients(f),comment=document.createComment('native render marker');summary.prepend(comment);
    const before=summary.innerHTML;start();await settle();
    assert(summary.textContent==='To: To Person, Other Person\nCC: CC Person\nBCC: BCC Person','comment does not break reading-pane refresh');
    app.readingPane.stop();assert(summary.innerHTML===before && summary.firstChild===comment,'original comment identity restored');
  });
  await test('incomplete native field metadata leaves the native summary visible',async()=>{
    const f=fixture(), summary=recipients(f,['To','BCC']);f.main.querySelector('.ajA').remove();
    f.main.querySelector('.ajy').setAttribute('role','button');const people=[...summary.querySelectorAll('.g2')];
    const popup=nativeDetails(f,[{kind:'To',people:[people[0]]},{kind:'CC',people:[people[0]]},{kind:'BCC',people:[people[2]]}]);
    const original=summary.textContent;
    start();await settle();assert(showingNative(summary,original),'first partial table leaves the native summary visible');
    popup.remove();nativeDetails(f,[{kind:'To',people:[people[0]]},{kind:'BCC',people:[people[2]]}]);await settle();
    assert(showingNative(summary,original),'missing contact membership stays unclassified');
  });
  await test('an ignored initial Details gesture retries once and resolves',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    const people=[...summary.querySelectorAll('.g2')],control=f.main.querySelector('.ajy');control.setAttribute('role','button');
    let toggles=0,popup;
    control.addEventListener('click',()=>{
      toggles++;
      if(toggles===2){popup=nativeDetails(f,[{kind:'To',people:people.slice(0,2)},{kind:'CC',people:[people[2]]},{kind:'BCC',people:[people[3]]}]);popup.hidden=false;}
      else if(popup)popup.hidden=true;
    });
    start();await wait(1450);
    assert(toggles===3 && summary.textContent.startsWith('To: ') && popup.hidden,'one retry opens and closes complete Details');
    await wait(350);assert(toggles===3,'no further gestures after success');
  });
  await test('empty and partial Details stay open until all membership arrives',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    const people=[...summary.querySelectorAll('.g2')],control=f.main.querySelector('.ajy');control.setAttribute('role','button');
    let toggles=0,popup;
    control.addEventListener('click',()=>{
      if(++toggles===1){popup=nativeDetails(f,[]);popup.hidden=false;}else popup.hidden=true;
    });
    const original=summary.textContent;
    start();await settle();assert(toggles===1 && !popup.hidden && showingNative(summary,original),'empty popup remains owned');
    const source=nativeDetails(f,[{kind:'To',people:people.slice(0,2)},{kind:'CC',people:[people[2]]},{kind:'BCC',people:[people[3]]}]);
    const rows=[...source.querySelectorAll('tr')];source.remove();
    popup.querySelector('tbody').append(rows[0]);await settle();assert(toggles===1 && showingNative(summary,original),'partial table is not ready');
    popup.querySelector('tbody').append(...rows.slice(1));await settle();
    assert(toggles===2 && popup.hidden && summary.textContent.startsWith('To: '),'complete membership closes and renders');
  });
  await test('a timed out message releases the next header and keeps the native summary visible',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    const first=f.main.querySelector('[data-message-id]'),second=first.cloneNode(true);
    second.setAttribute('data-message-id','second');second.setAttribute('data-legacy-message-id','legacy-second');first.after(second);
    const secondSummary=second.querySelector('.hb'),people=[...secondSummary.querySelectorAll('.g2')];
    const controls=[first.querySelector('.ajy'),second.querySelector('.ajy')];controls.forEach(c=>c.setAttribute('role','button'));
    let attempts=0,secondToggles=0,popup;
    controls[0].addEventListener('click',()=>attempts++);
    controls[1].addEventListener('click',()=>{
      if(++secondToggles===1){popup=nativeDetails(f,[{kind:'To',people:people.slice(0,2)},{kind:'CC',people:[people[2]]},{kind:'BCC',people:[people[3]]}]);second.querySelector('.gs').append(popup);popup.hidden=false;}
      else popup.hidden=true;
    });
    const original=summary.textContent;
    start();await wait(1150);
    assert(secondToggles===2 && secondSummary.textContent.startsWith('To: '),'second message progresses without unrelated changes');
    await wait(1350);
    assert(attempts===2 && showingNative(summary,original),'two attempts leave the original summary visible');
    let geometryReads=0;
    const toolbarBounds=f.toolbar.getBoundingClientRect.bind(f.toolbar);
    f.toolbar.getBoundingClientRect=()=>{geometryReads++;return toolbarBounds();};
    document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0}));
    document.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Escape'}));
    await settle();
    delete f.toolbar.getBoundingClientRect;
    assert(geometryReads===0,'exhausted recipient fallback does not refresh chrome during ordinary presses');
    const draft=floatingDraft();await settle();await checkRecipientMove(f,draft);
    controls[0].click();await settle();assert(attempts===3,'native Details still works');
    app.readingPane.stop();assert(showingNative(summary,original),'OFF preserves native summary');
  });
  for(const state of ['resolved','blocked','suppressed']) await test('floating recipient changes leave '+state+' message details idle',async()=>{
    const f=fixture(),summary=recipients(f),popup=f.main.querySelector('.ajA'),control=f.main.querySelector('.ajy');
    if(state!=='resolved')popup.remove();
    control.setAttribute('role','button');
    let toggles=0;
    control.addEventListener('click',()=>{
      toggles++;
      if(state==='blocked'){control.closest('.gs').append(popup);popup.hidden=toggles===2;}
    });
    let draft;
    if(state!=='suppressed')draft=floatingDraft();
    start();await settle();
    if(state==='suppressed'){
      assert(toggles===1,'a probe started before user interaction');
      draft=floatingDraft();draft.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await settle();
    }
    await checkRecipientMove(f,draft);
    assert(toggles===(state==='suppressed'?1:0),'no automatic Details gesture while editing');
    draft.remove();await settle();
    if(state==='blocked')assert(toggles===2 && summary.textContent.startsWith('To: '),'closing the draft releases deferred Details');
    if(state==='suppressed'){
      control.closest('.gs').append(popup);await settle();
      assert(toggles===1 && summary.textContent.startsWith('To: '),'late native Details still updates a suppressed header');
    }
  });
  await test('inline addressing focus stays local and leaving the form wakes deferred Details',async()=>{
    const f=fixture(),summary=recipients(f),popup=f.main.querySelector('.ajA'),control=f.main.querySelector('.ajy');
    popup.remove();control.setAttribute('role','button');
    const draft=floatingDraft();draft.setAttribute('role','region');
    const [to,cc]=draft.querySelectorAll('[role="combobox"]');
    let toggles=0;
    control.addEventListener('click',()=>{if(++toggles===1)control.closest('.gs').append(popup);popup.hidden=toggles===2;});
    to.focus();start();await settle();
    let reads=0;const bounds=f.toolbar.getBoundingClientRect.bind(f.toolbar);
    f.toolbar.getBoundingClientRect=()=>{reads++;return bounds();};
    cc.focus();cc.click();await settle();
    delete f.toolbar.getBoundingClientRect;
    assert(!reads && !toggles,'focus inside the form does not wake the thread');
    cc.blur();await settle();
    assert(toggles===2 && summary.textContent.startsWith('To: '),'leaving the form resumes Details');
  });
  await test('composer focus and an unrelated popup defer work until both blockers clear',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    const people=[...summary.querySelectorAll('.g2')],control=f.main.querySelector('.ajy');control.setAttribute('role','button');
    const form=document.createElement('form'),input=document.createElement('input'),dialog=document.createElement('div');
    form.append(input);workspace.append(form);dialog.setAttribute('role','dialog');dialog.textContent='Unrelated popup';workspace.append(dialog);input.focus();
    let toggles=0,popup;control.addEventListener('click',()=>{
      if(++toggles===1){popup=nativeDetails(f,[{kind:'To',people:people.slice(0,2)},{kind:'CC',people:[people[2]]},{kind:'BCC',people:[people[3]]}]);popup.hidden=false;}else popup.hidden=true;
    });
    const original=summary.textContent;
    start();await settle();assert(toggles===0 && showingNative(summary,original),'no automatic gesture while editing');
    input.blur();await settle();assert(toggles===0,'unrelated dialog still blocks');
    dialog.remove();await settle();assert(toggles===2 && summary.textContent.startsWith('To: '),'popup removal wakes deferred work');
  });
  await test('deferred recipient blocker ignores native cursor changes but follows real body styling',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    f.main.querySelector('.ajy').setAttribute('role','button');
    const dialog=document.createElement('div');dialog.setAttribute('role','dialog');dialog.textContent='Synthetic blocker';workspace.append(dialog);
    const before=document.body.getAttribute('style');
    let geometryReads=0;
    const toolbarBounds=f.toolbar.getBoundingClientRect.bind(f.toolbar);
    const original=summary.textContent;
    start();await settle();
    f.toolbar.getBoundingClientRect=()=>{geometryReads++;return toolbarBounds();};
    try {
      document.body.style.cursor='move';await settle();
      document.body.style.removeProperty('cursor');await settle();
      assert(geometryReads===0,'native drag cursor does not wake deferred recipient layout');
      document.body.style.paddingTop='1px';await settle();
      assert(geometryReads>0 && showingNative(summary,original),'other body style changes still reconcile the blocked header');
    } finally {
      delete f.toolbar.getBoundingClientRect;
      if(before===null)document.body.removeAttribute('style');else document.body.setAttribute('style',before);
    }
  });
  await test('user input relinquishes owned popup and suppresses reopening',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    const control=f.main.querySelector('.ajy');control.setAttribute('role','button');let toggles=0,popup;
    control.addEventListener('click',()=>{if(++toggles===1){popup=nativeDetails(f,[]);popup.hidden=false;}else popup.hidden=true;});
    const original=summary.textContent;
    start();await settle();document.dispatchEvent(new Event('pointerdown',{bubbles:true}));await wait(1400);
    assert(toggles===1 && !popup.hidden && showingNative(summary,original),'no close, retry, or focus restoration after takeover');
    app.readingPane.stop();assert(!popup.hidden,'OFF leaves user-owned popup alone');
  });
  await test('unrelated input and popup removal preserve an already resolved header',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    const people=[...summary.querySelectorAll('.g2')],control=f.main.querySelector('.ajy');control.setAttribute('role','button');
    let toggles=0,popup;control.addEventListener('click',()=>{
      if(++toggles%2){popup=nativeDetails(f,[{kind:'To',people:people.slice(0,2)},{kind:'CC',people:[people[2]]},{kind:'BCC',people:[people[3]]}]);popup.hidden=false;}
      else popup.hidden=true;
    });
    start();await settle();document.dispatchEvent(new Event('pointerdown',{bubbles:true}));popup.remove();await settle();
    assert(toggles===2 && summary.textContent.startsWith('To: '),'completed header stays resolved without another gesture');
  });
  await test('message and editor popup lookalikes neither block probing nor enter chrome observation',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    const control=f.main.querySelector('.ajy');control.setAttribute('role','button');let toggles=0;
    control.addEventListener('click',()=>toggles++);
    f.body.innerHTML='<div role="dialog"><div class="ajA">Received lookalike</div></div>';
    const editor=document.createElement('div');editor.contentEditable='true';editor.innerHTML='<div role="menu">Editor lookalike</div>';f.shell.append(editor);
    const original=summary.textContent;
    start();await settle();assert(toggles===1 && showingNative(summary,original),'only real chrome popups block');
    let changes=0;const watch=new MutationObserver(records=>changes+=records.length);
    watch.observe(f.footer,{attributes:true});watch.observe(workspace.querySelector('.gmail-pro-message-actions'),{attributes:true,subtree:true});
    f.body.querySelector('.ajA').append(document.createElement('span'));editor.querySelector('[role=menu]').append(document.createElement('span'));
    await settle();watch.disconnect();assert(changes===0,'received/editor mutations did not rescan chrome');
  });
  for(const stop of [false,true]) await test((stop?'OFF':'route change')+' cancels a scheduled recipient retry',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();
    const control=f.main.querySelector('.ajy');control.setAttribute('role','button');let toggles=0;
    control.addEventListener('click',()=>toggles++);start();await wait(1100);
    const route=location.hash;
    if(stop)app.readingPane.stop();else location.hash=route+'-recipient-navigation';
    await wait(450);assert(toggles===1,'no stale retry gesture ('+toggles+')');
    if(!stop)location.hash=route;
  });
  await test('a header without a native Details control keeps the available recipients',async()=>{
    const f=fixture(),summary=recipients(f);f.main.querySelector('.ajA').remove();f.main.querySelector('.ajy').remove();
    const original=summary.textContent,before=summary.innerHTML;start();await settle();
    assert(showingNative(summary,original),'original summary stays visible');
    app.readingPane.stop();assert(summary.innerHTML===before,'native contacts restored');
  });
  await test('sender and each recipient name copy the exact address with feedback, without native contact actions',async()=>{
    const f=fixture(), summary=recipients(f), writes=[]; mockClipboard(async address=>writes.push(address));
    let native=0; f.main.querySelector('.gE').addEventListener('click',()=>native++);
    start(); start(); await settle();
    for(const node of [f.main.querySelector('.gD'),...summary.querySelectorAll('.g2')]) {
      (node.querySelector('span')||node).click(); await settle();
      assert(writes.at(-1)===(node.getAttribute('email')||node.getAttribute('data-hovercard-id')),'exact metadata copied');
      assert(document.querySelector('.gmail-pro-copy-notice')?.textContent==='Email address copied','successful copy announced');
      assert(node.getAttribute('role')==='button' && node.tabIndex===0,'keyboard accessible copy control');
    }
    assert(writes.length===5 && native===0,'one copy per click; no native contact/message toggle');
    app.readingPane.stop();
    const sender=f.main.querySelector('.gD');
    assert(sender.getAttribute('role')==='gridcell' && sender.tabIndex===-1 && !sender.hasAttribute('title'),'native sender attributes restored');
    assert(!document.querySelector('.gmail-pro-copy-notice'),'feedback cleaned up');
  });
  await test('Enter and Space copy once; held or modified keys and modified clicks preserve native behavior',async()=>{
    const f=fixture(), summary=recipients(f), writes=[]; mockClipboard(async address=>writes.push(address));
    start(); await settle(); const person=summary.querySelector('.g2'); person.focus();
    for(const key of ['Enter',' ']) person.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
    person.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',repeat:true,bubbles:true,cancelable:true}));
    person.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',metaKey:true,bubbles:true,cancelable:true}));
    person.dispatchEvent(new MouseEvent('click',{ctrlKey:true,bubbles:true,cancelable:true}));
    await settle(); assert(writes.length===2,'only the two plain key presses copy');
  });
  await test('failed clipboard write reports failure; stale completion after OFF cannot show success',async()=>{
    const f=fixture(), summary=recipients(f); mockClipboard(async()=>{throw new Error('Denied');});
    start(); await settle(); const person=summary.querySelector('.g2'); person.click(); await settle();
    assert(document.querySelector('.gmail-pro-copy-notice')?.textContent.includes('Couldn’t copy'),'failure announced');
    let resolve; mockClipboard(()=>new Promise(done=>resolve=done)); person.click();
    app.readingPane.stop(); resolve(); await settle(); assert(!document.querySelector('.gmail-pro-copy-notice'),'no stale success');
  });
  await test('native recipient updates and replacement contacts copy fresh metadata',async()=>{
    const f=fixture(), summary=recipients(f,['To','BCC']), writes=[]; mockClipboard(async address=>writes.push(address));
    start(); await settle(); const old=summary.querySelector('.g2'); old.setAttribute('email','Fresh+Case@example.test'); f.main.querySelector('.ajC [email]').setAttribute('email','Fresh+Case@example.test'); await settle();
    assert(old.title==='Copy Fresh+Case@example.test','address attribute update observed');
    old.click(); await settle(); assert(writes.at(-1)==='Fresh+Case@example.test','updated address copied');
    const replacement=document.createElement('span'); replacement.className='hb';
    replacement.innerHTML='to <span class="g2" email="new@example.test">New</span>, cc: <span class="g2" email="cc@example.test">CC</span>';
    summary.replaceWith(replacement); f.main.querySelector('.ajA').remove();nativeDetails(f,[{kind:'To',people:[replacement.querySelector('.g2')]},{kind:'CC',people:[replacement.querySelectorAll('.g2')[1]]}]); await settle();
    assert(replacement.textContent==='To: New\nCC: CC' && !old.hasAttribute('data-gp-copy-email'),'new rows normalized; detached contact restored');
    replacement.querySelector('.g2').click(); await settle(); assert(writes.at(-1)==='new@example.test','replacement name works');
  });
  await test('missing/invalid metadata, body names and compose names never invoke clipboard',async()=>{
    const f=fixture(), summary=recipients(f), writes=[]; mockClipboard(async address=>writes.push(address));
    const decoy=document.createElement('div'); decoy.className='gE'; decoy.innerHTML='<span class="gD" email="body@example.test">Body</span>';
    f.body.append(decoy); const form=decoy.cloneNode(true), compose=document.createElement('form'); compose.append(form); f.shell.append(compose);
    const before=f.body.innerHTML; start(); await settle();
    const person=summary.querySelector('.g2'); person.removeAttribute('email'); await settle(); person.click();
    person.setAttribute('email','not an email'); await settle(); person.click();
    decoy.querySelector('.gD').click(); form.querySelector('.gD').click(); await settle();
    assert(!writes.length && !person.hasAttribute('data-gp-copy-email'),'unknown names stay native');
    assert(f.body.innerHTML===before && !form.querySelector('[data-gp-copy-email]'),'body and compose markup unchanged');
  });
  await test('idempotent group follows hook, precedes More, delegates all native actions', async () => {
    const f=fixture(); start(); start(); await settle();
    const group=workspace.querySelector('.gmail-pro-message-actions');
    assert(workspace.querySelectorAll('.gmail-pro-message-actions').length===1, 'one group');
    assert(group.previousElementSibling.classList.contains('labels') && group.nextElementSibling.classList.contains('more'), 'correct position');
    for(const key of ['replyAll','reply','forward','reaction']) button(key).click();
    assert(clicks.map(x=>x.key).join(',')==='replyAll,reply,forward,reaction', 'all actions delegated exactly once');
    assert(f.footer.hasAttribute('data-gp-native-actions') && css(f.footer.closest('.btDi4d')).display==='none','replacement hides bottom');
  });
  await test('all top actions receive pointer hits above the native toolbar background', async () => {
    fixture(); start(); await settle();
    for (const key of ['replyAll','reply','forward','reaction']) {
      const control=button(key), bounds=control.getBoundingClientRect();
      const hit=document.elementFromPoint(bounds.left+bounds.width/2, bounds.top+bounds.height/2);
      assert(hit && control.contains(hit), key+' is directly clickable');
      hit.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
      assert(clicks.at(-1)?.key===key, key+' invokes the native control from its icon');
    }
  });
  await test('no phishing hook required; native controls remain in original DOM', async () => {
    const f=fixture('one',{hook:false}), parent=f.footer.parentElement; start(); await settle();
    assert(button('reply') && f.footer.parentElement===parent, 'fallback insertion without moving native controls');
  });
  await test('contextual availability follows native controls, including disabled reaction', async () => {
    const f=fixture('one',{all:false,reaction:false}); start(); await settle();
    assert(!button('replyAll').hidden && button('reaction').hidden && !button('forward').hidden,'Reply all retained while unavailable reaction is hidden');
    const native=f.footer.querySelector('.bkG'); native.setAttribute('aria-disabled','true'); await settle();
    assert(button('forward').hidden,'dynamic disabled state');
  });
  await test('single-recipient Reply all delegates to native Reply and follows replacement', async () => {
    const f=fixture('one',{all:false}); start(); await settle();
    button('replyAll').click(); assert(clicks.length===1 && clicks[0].key==='reply','one native Reply activation');
    const all=document.createElement('span'); all.className='ams bkI'; all.setAttribute('role','link'); all.textContent='Reply all';
    all.addEventListener('click',()=>clicks.push({key:'replyAll'})); f.footer.append(all); await settle();
    button('replyAll').click(); assert(clicks.length===2 && clicks[1].key==='replyAll','native Reply all preferred when available');
    all.remove(); f.footer.querySelector('.bkH').setAttribute('aria-disabled','true'); await settle();
    assert(button('replyAll').hidden,'no fallback to disabled Reply');
  });
  await test('new native action causes graceful visible-footer fallback', async () => {
    const f=fixture(); start(); await settle(); const extra=document.createElement('button'); extra.textContent='Unknown new action'; f.footer.append(extra); await settle();
    assert(css(f.footer.closest('.btDi4d')).display!=='none', 'unknown action remains accessible');
  });
  await test('no selected thread means no group or divider', async () => {
    const f=fixture(); start(); await settle(); f.shell.hidden=true; await settle();
    assert(!workspace.querySelector('.gmail-pro-message-actions') && !f.footer.hasAttribute('data-gp-native-actions'),'empty pane cleanup');
    f.shell.hidden=false; await settle(); assert(button('reply'),'visible thread returns');
  });
  await test('activation re-resolves native target even before mutation delivery', async () => {
    const f=fixture(); start(); await settle(); const native=f.footer.querySelector('.bkH'), replacement=native.cloneNode(true);
    replacement.addEventListener('click',()=>clicks.push({id:'replacement',key:'reply'})); native.replaceWith(replacement);
    button('reply').click(); assert(clicks.length===1 && clicks[0].id==='replacement','no stale captured native button');
  });
  await test('SPA thread replacement targets new message without duplicate group', async () => {
    const f=fixture(); start(); await settle(); f.main.remove(); fixture('two'); await settle();
    button('forward').click(); assert(clicks[0]?.id==='two' && workspace.querySelectorAll('.gmail-pro-message-actions').length===1,'new thread target');
  });
  await test('toolbar replacement restores native footer, then reinjects safely', async () => {
    const f=fixture(); start(); await settle(); const toolbar=f.toolbar.cloneNode(true); toolbar.querySelector('.gmail-pro-message-actions').remove(); f.toolbar.remove(); await settle();
    assert(css(f.footer.closest('.btDi4d')).display!=='none','fallback when no toolbar');
    f.main.querySelector('[gh=tm]').append(toolbar); await settle();
    assert(workspace.querySelectorAll('.gmail-pro-message-actions').length===1,'reattached group');
  });
  await test('missing or ambiguous native footer never hides native actions', async () => {
    const f=fixture(); f.footer.querySelectorAll('.ams').forEach(e=>e.className='unknown'); start(); await settle();
    assert(!button('reply') && css(f.footer.closest('.btDi4d')).display!=='none','unrecognized native controls retained');
  });
  await test('newest-first and expanded older messages keep native footer targeting', async () => {
    const f=fixture(); const list=f.main.querySelector('[role=list]'), older=list.firstElementChild.cloneNode(true);
    older.querySelector('[data-message-id]').dataset.messageId='older'; list.prepend(older);
    app.reverseThreads.start({newestEmailFirstEnabled:true}); start(); await settle();
    assert(list.getAttribute('data-gmail-pro-thread-order')==='reverse','existing reversal active');
    button('replyAll').click(); assert(clicks[0]?.id==='one','same native footer target regardless visual order');
    older.setAttribute('aria-expanded','false'); await settle(); assert(button('reply'),'collapse does not break target');
  });
  await test('subject, sender, recipients, timestamp, warnings, details and attachments remain', async () => {
    const f=fixture(); start(); await settle();
    for(const selector of ['h2','.gD','.g3','.ajw','[role=status]','[aria-label="Show details"]','[aria-label=Attachments]']) assert(f.main.querySelector(selector).checkVisibility(),'metadata preserved '+selector);
    assert(!f.main.querySelector('[data-container-id]').checkVisibility(),'summary hidden');
  });
  await test('sender photo aligns within compact header without body overlap', async () => {
    const f=fixture(); start(); await settle();
    const avatar=f.main.querySelector('.aju img').getBoundingClientRect();
    const header=f.main.querySelector('.gE').getBoundingClientRect();
    const body=f.body.parentElement.getBoundingClientRect();
    assert(avatar.height===28 && avatar.width===28, 'compact photo dimensions');
    assert(Math.abs((avatar.top+avatar.bottom-header.top-header.bottom)/2)<=2, 'photo centered on sender and recipient header');
    assert(avatar.top>=header.top && avatar.bottom<=body.top, 'entire photo above message body');
    app.appearance.stop();
    assert(css(f.main.querySelector('.aju')).height==='80px', 'native avatar layout restored when mode is off');
  });
  await test('body formatting, table, image, signature and quoted history are unchanged', async () => {
    const f=fixture(), before=f.body.innerHTML;
    const snapshot=()=>[...f.body.querySelectorAll('*')].map(e=>[css(e).font,css(e).color,css(e).backgroundColor]).flat().join('|');
    const styles=snapshot(); start(); await settle(); assert(f.body.innerHTML===before && snapshot()===styles,'authored HTML and styles preserved');
    assert(css(f.body.parentElement).overflowX==='auto','wide content remains scrollable');
    assert(parseFloat(css(f.main.querySelector('.gs')).paddingLeft)===16,'wider pane replaces 72px gutter');
  });
  for (const background of ['white','#171b21']) await test('explicit '+background+' HTML canvas and simple content stay authored', async () => {
    const f=fixture('one',{body:`<article style="background:${background};color:#a09887;padding:20px"><p>Newsletter</p><table><tr><td>Content</td></tr></table></article>`});
    const before=f.body.innerHTML; start(); await settle(); assert(f.body.innerHTML===before,'no content rewrite');
    assert(css(f.body.querySelector('article')).backgroundColor!=='transparent','authored canvas kept');
  });
  await test('zoom applies only to body; header and action sizes stay fixed', async () => {
    const f=fixture(); start(); app.messageZoom.start({messageZoomEnabled:true}); await settle();
    const before=button('reply').getBoundingClientRect().width;
    f.body.dispatchEvent(new KeyboardEvent('keydown',{key:'+',code:'Equal',metaKey:true,bubbles:true,cancelable:true})); await settle();
    assert(css(f.body).zoom==='1.1','existing message zoom engaged');
    assert(button('reply').getBoundingClientRect().width===before,'toolbar unzoomed');
    assert(css(f.main.querySelector('.gE')).zoom==='1','header unzoomed');
  });
  await test('theme/accent changes update UI without changing message HTML', async () => {
    const f=fixture(), before=f.body.innerHTML; start(); await settle();
    for (const theme of ['light','dark']) for(const accent of app.settings.choices.accentColor) app.appearance.update({appearanceTheme:theme,accentColor:accent});
    assert(f.body.innerHTML===before && button('reply').title==='Reply','content stable and accessible names retained');
  });
  await test('Shift activation preserves native pop-out modifier', async () => {
    fixture(); start(); await settle(); button('reply').dispatchEvent(new MouseEvent('click',{shiftKey:true,bubbles:true}));
    assert(clicks[0]?.shift===true,'modifier delegated to Gmail');
  });
  for (const key of ['reply','replyAll','forward']) await test(key+' delegates native draft creation with Auto BCC and unchanged editor', async () => {
    const f=fixture(); start(); app.autoBcc.start({autoBccEnabled:true,bccAddress:'archive@example.com'}); await settle();
    const selector={reply:'.bkH',replyAll:'.bkI',forward:'.bkG'}[key];
    let editor, list;
    f.footer.querySelector(selector).addEventListener('click',()=>{
      const region=document.createElement('section'); region.setAttribute('role','region');
      region.innerHTML='<form><input name="composeid" type="hidden"><div role="listbox"><input role="combobox" aria-label="To recipients"></div><div role="listbox"><input role="combobox" aria-label="BCC recipients"></div></form><div contenteditable="true" role="textbox" style="font:17px Georgia;color:#543210"><b>Native draft formatting</b></div>';
      editor=region.querySelector('[contenteditable]'); list=region.querySelector('[aria-label="BCC recipients"]').parentElement;
      list.querySelector('input').addEventListener('keydown',event=>{
        if(event.key!=='Enter') return; event.preventDefault();
        const chip=document.createElement('span');chip.setAttribute('role','option');chip.dataset.hovercardId=event.target.value;list.prepend(chip);event.target.value='';
      });
      f.shell.append(region); editor.focus();
    });
    button(key).click(); await new Promise(resolve=>setTimeout(resolve,400));
    assert(list.querySelectorAll('[role=option][data-hovercard-id="archive@example.com"]').length===1,'exactly one native BCC chip');
    assert(editor.innerHTML==='<b>Native draft formatting</b>' && css(editor).fontSize==='17px','outgoing editor unchanged');
  });
  await test('narrow toolbar keeps native actions available when top group cannot fit', async () => {
    const f=fixture(); f.toolbar.style.width='90px'; start(); await settle();
    assert(css(f.footer.closest('.btDi4d')).display!=='none','no inaccessible replacement');
  });
  await test('native bottom actions follow the pane theme and keep their handlers', async () => {
    const f = fixture();
    f.toolbar.style.width = '90px';
    const shell = f.footer.closest('.btDi4d');
    const rowLayers = [shell, ...shell.querySelectorAll('.amr, .nr, .amn')];
    const actions = [...f.footer.querySelectorAll('.ams')];
    const reaction = f.footer.querySelector('button[aria-label="Add reaction"]');
    reaction.style.color = '#444746';
    reaction.innerHTML = '<svg style="fill:currentColor"><circle cx="10" cy="10" r="8"/></svg>';
    const face = reaction.querySelector('circle');
    const arrows = actions.map(node => getComputedStyle(node, '::before'));
    for (const node of [...rowLayers, ...actions]) node.style.backgroundColor = 'white';
    start();
    await settle();

    assert(shell.checkVisibility(), 'bottom controls are still visible on a narrow toolbar');
    assert(css(shell).backgroundColor === css(f.shell).backgroundColor, 'footer matches the dark reading pane');
    assert(rowLayers.slice(1).every(node => css(node).backgroundColor === 'rgba(0, 0, 0, 0)'), 'no white row around the buttons');
    assert(actions.every(node => css(node).backgroundColor === 'rgb(48, 50, 54)' &&
      css(node).color === 'rgb(222, 224, 226)' && css(node).boxShadow !== 'none'), 'labeled actions have a dark fill and visible outlines');
    assert(arrows.every(arrow => arrow.maskImage !== 'none') && new Set(arrows.map(arrow => arrow.maskImage)).size === 3, 'each action keeps its own arrow');
    assert(arrows.every((arrow, i) => arrow.backgroundColor === css(actions[i]).color) &&
      css(face).fill === css(actions[0]).color, 'all icons match the dark-theme label color');
    [...actions, reaction].forEach(node => node.click());
    assert(clicks.map(({ key }) => key).join(',') === 'replyAll,reply,forward,reaction', 'original Gmail handlers still run once');

    app.appearance.update({...settings, appearanceTheme:"light"});
    assert(css(actions[0]).backgroundColor === 'rgb(234, 234, 236)', 'buttons follow the light theme');
    assert(arrows.every((arrow, i) => arrow.backgroundColor === css(actions[i]).color) &&
      css(face).fill === css(actions[0]).color, 'all icons match the light-theme label color');
    app.appearance.update(settings);
    shell.classList.replace('btDi4d', 'gA');
    assert(css(shell).backgroundColor === css(f.shell).backgroundColor, 'alternate native footer uses the same theme');
    const editor = document.createElement('div');
    editor.contentEditable = 'true';
    shell.append(editor);
    assert(css(shell).backgroundColor === 'rgb(255, 255, 255)', 'a footer with an editor uses its native styling');
    editor.remove();
    app.appearance.stop();
    assert(actions.every(node => css(node).backgroundColor === 'rgb(255, 255, 255)'), 'mode OFF restores native button paint');
    assert(arrows.every(arrow => arrow.maskImage === 'none') && css(face).fill === 'rgb(68, 71, 70)', 'mode OFF restores native icon paint');
  });
  await test('message body mutations do not trigger chrome rescans', async () => {
    const f=fixture(); start(); await settle(); const group=workspace.querySelector('.gmail-pro-message-actions');
    let changes=0; const observer=new MutationObserver(records=>changes+=records.length);
    observer.observe(f.footer,{attributes:true}); observer.observe(group,{attributes:true,subtree:true});
    for(let i=0;i<100;i++) f.body.append(document.createElement('span'));
    await settle(); observer.disconnect(); assert(changes===0,'body edits did not cause refresh/marker churn');
  });
  await test('Search, Labels, Sent, Drafts and Back/Forward route changes resolve fresh contexts', async () => {
    fixture(); start(); await settle();
    for(const route of ['search/synthetic','label/synthetic','sent','drafts','inbox']) {
      workspace.replaceChildren(); const f=fixture(route);
      window.dispatchEvent(new PopStateEvent('popstate')); await settle();
      button('forward').click(); assert(clicks.at(-1)?.id===route,'route target '+route);
      f.shell.hidden=true; await settle(); assert(!button('reply'),'no selected message on '+route);
    }
  });
  await test('a missing More anchor falls back and returns after native reconstruction', async () => {
    const f=fixture(); start(); await settle(); const more=f.toolbar.querySelector('.more'); more.remove(); await settle();
    assert(!button('reply') && css(f.footer.closest('.btDi4d')).display!=='none','native fallback');
    f.toolbar.querySelector('.G-tF').append(more); await settle(); assert(button('reply'),'anchor reconstruction');
  });
  await test('resizing reevaluates whether native bottom controls are needed', async () => {
    const f=fixture(); start(); await settle(); f.toolbar.style.width='90px'; window.dispatchEvent(new Event('resize')); await settle();
    assert(css(f.footer.closest('.btDi4d')).display!=='none','narrow fallback');
    f.toolbar.style.width=''; window.dispatchEvent(new Event('resize')); await settle();
    assert(css(f.footer.closest('.btDi4d')).display==='none','wide replacement restored');
  });
  await test('mode OFF restores footer/reading geometry and releases lifecycle', async () => {
    const f=fixture(), before=f.main.innerHTML; start(); await settle(); app.readingPane.stop(); app.appearance.stop(); await settle();
    assert(f.main.innerHTML===before && !button('reply'),'all injected UI and markers removed');
    assert(css(f.footer.closest('.btDi4d')).display!=='none' && css(f.main.querySelector('.gs')).paddingLeft==='0px','native layout restored');
  });
  const failures=reports.filter(line=>line.startsWith('FAIL')).length;
  result.textContent=reports.join('\n')+`\n\n${reports.length-failures}/${reports.length} checks passed.`;
  result.dataset.failures=String(failures);
})();
