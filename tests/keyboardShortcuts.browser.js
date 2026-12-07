(async () => {
  'use strict';
  const app=GmailPro, feature=app.keyboardShortcuts, workspace=document.getElementById('workspace'), reports=[];
  const result=document.getElementById('results'), wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const assert=(ok,why)=>{if(!ok)throw Error(why);};
  let archived=0,sent=0,discarded=0,undone=0,serial=0;
  let currentThread=null, composeActions=[], subscriptions=0;
  const discovery=app.reverseThreads;
  const threadStub={currentConversation:()=>currentThread,subscribeConversation:()=>{subscriptions++;return()=>subscriptions--;}};
  app.reverseThreads=threadStub;
  const composeOff={replyAllShortcutEnabled:false,forwardShortcutEnabled:false,readShortcutEnabled:false,expandShortcutEnabled:false,saveThreadPdfShortcutEnabled:false};
  const actionPress=action=>press(action==='forward'?'f':'r',{shiftKey:true});
  const nativeShortcut=event=>{if(event.metaKey&&event.shiftKey&&event.key.toLowerCase()==='d')discarded++;};
  const key=(value='d',type='keydown',patch={})=>{
    const event=new KeyboardEvent(type,{key:value.toUpperCase(),code:'Key'+value.toUpperCase(),metaKey:true,shiftKey:true,bubbles:true,cancelable:true,...patch});
    document.activeElement.dispatchEvent(event);return event;
  };
  function press(value='d',patch={}) { const event=key(value,'keydown',patch);key(value,'keypress',patch);key(value,'keyup',patch);return event; }
  function setup() {
    feature.stop();app.autoBcc.stop();app.floatingCompose.stop();workspace.replaceChildren();archived=sent=discarded=undone=0;
    currentThread=null;composeActions=[];
    workspace.innerHTML='<div gh="tm"><div gh="mtb"><button aria-label="Archive">Archive</button></div></div><input aria-label="Search mail">';
    workspace.querySelector('button').onclick=()=>archived++;
    feature.start(app.settings.defaults);workspace.focus();
    for(const type of ['keydown','keypress','keyup'])document.addEventListener(type,nativeShortcut);
  }
  function draft({role='dialog',nested=false,identity='shortcut-'+(++serial),label='Send ‪(⌘Enter)‬'}={}) {
    const host=document.createElement('div');host.setAttribute('role',role);host.dataset.composeId=identity;
    host.innerHTML='<form><input type="hidden" name="composeid"><input role="combobox" aria-label="To recipients"><input name="subjectbox" aria-label="Subject"><span role="link" aria-label="Add Bcc recipients">Bcc</span><div role="listbox" hidden><input role="combobox" aria-label="BCC recipients"></div></form><div role="textbox" aria-label="Message Body" contenteditable="true">Signature and quoted history</div><button class="send"></button><button aria-label="Send & archive">Send & archive</button><button aria-label="More send options">More send options</button><button aria-label="Discard draft">Discard</button>';
    const send=host.querySelector('.send');send.setAttribute('aria-label',label);send.textContent='Send';send.onclick=()=>{sent++;host.dataset.sent=String(Number(host.dataset.sent||0)+1);};
    host.querySelector('[aria-label="Send & archive"]').onclick=()=>{throw Error('Wrong send action');};
    host.querySelector('[aria-label="Discard draft"]').onclick=()=>discarded++;
    const bcc=host.querySelector('[aria-label="BCC recipients"]');host.querySelector('[role="link"]').onclick=()=>{bcc.parentElement.hidden=false;bcc.focus();};
    bcc.onkeydown=e=>{if(e.key!=='Enter')return;const chip=document.createElement('span');chip.setAttribute('role','option');chip.dataset.hovercardId=bcc.value;bcc.before(chip);bcc.value='';};
    if(nested){const region=document.createElement('div');region.setAttribute('role','region');region.append(...host.childNodes);host.append(region);}
    workspace.append(host);host.querySelector('[contenteditable]').focus();return host;
  }
  function undoNotice(message='Conversation archived.') {
    const toast=document.createElement('div');toast.className='b8 UC bAp';toast.setAttribute('role','alert');
    toast.innerHTML='<div class="J-J5-Ji"><div class="vh"><span class="aT"><span class="bAq"></span><span class="bAo"><span class="ag a8k" id="link_undo" tabindex="0" role="link" aria-label="Undo link">Undo</span></span></span></div></div>';
    toast.querySelector('.bAq').textContent=message;
    toast.querySelector('#link_undo').onclick=()=>undone++;
    workspace.append(toast);return toast;
  }
  function readToggle(unread=false) {
    const button=document.createElement('button'), actions=[];
    const update=()=>{button.setAttribute('aria-label',unread?'Mark as read':'Mark as unread');button.textContent=button.getAttribute('aria-label');};
    let pressed=false,released=false;
    button.onmousedown=()=>{pressed=true;released=false;};
    button.onmouseup=()=>{released=pressed;pressed=false;};
    button.onclick=()=>{if(!released)return;released=false;actions.push(unread?'read':'unread');unread=!unread;update();};
    update();workspace.querySelector('[gh="mtb"]').append(button);
    return {button,actions};
  }
  const undoKey=(type='keydown',patch={})=>key('z',type,{
    key:'z',code:'KeyZ',metaKey:false,shiftKey:false,
    keyCode:type==='keypress'?122:90,charCode:type==='keypress'?122:0,
    which:type==='keypress'?122:90,...patch
  });
  function undo(patch={}) {
    const event=undoKey('keydown',patch);undoKey('keypress',patch);undoKey('keyup',patch);return event;
  }
  const deleteEvent=(value='Backspace',type='keydown',patch={})=>key(value,type,{key:value,code:value,metaKey:false,shiftKey:false,...patch});
  function deletePress(value='Backspace',patch={}) {
    const event=deleteEvent(value,'keydown',patch);deleteEvent(value,'keypress',patch);deleteEvent(value,'keyup',patch);return event;
  }
  function deleteControl() {
    const button=document.createElement('div'),phases=[];let pressed=false,released=false,actions=0;
    button.setAttribute('role','button');button.setAttribute('aria-label','Delete');button.tabIndex=0;button.textContent='Delete';
    button.onmousedown=()=>{pressed=true;released=false;phases.push('down');};
    button.onmouseup=()=>{released=pressed;pressed=false;phases.push('up');};
    button.onclick=()=>{phases.push('click');if(released){released=false;actions++;}};
    workspace.querySelector('[gh="mtb"]').append(button);
    return {button,phases,get actions(){return actions;}};
  }
  function conversation({bridged=false}={}) {
    const shell=document.createElement('div');shell.className='iY';
    shell.innerHTML='<h2 data-thread-perm-id="thread-fixture" data-legacy-thread-id="fixture">Synthetic conversation</h2><div role="list"></div><div class="btDi4d"><div class="amn"><span class="ams bkH" role="link" tabindex="0">Reply</span><span class="ams bkI" role="link" tabindex="0">Reply all</span><span class="ams bkG" role="link" tabindex="0">Forward</span></div></div>';
    workspace.append(shell);currentThread={heading:shell.querySelector('h2'),list:shell.querySelector('[role="list"]')};
    for(const [action,selector] of Object.entries({reply:'.bkH',replyAll:'.bkI',forward:'.bkG'})) {
      shell.querySelector(selector).onclick=event=>composeActions.push({action,shift:event.shiftKey});
      if(bridged) {
        let group=workspace.querySelector('.gmail-pro-message-actions');
        if(!group){group=document.createElement('div');group.className='gmail-pro-message-actions';workspace.querySelector('[gh="mtb"]').append(group);}
        const button=document.createElement('button');button.dataset.gpMessageAction=action;button.textContent=action;
        button.onclick=event=>composeActions.push({action,shift:event.shiftKey});group.append(button);
      }
    }
    if(bridged)shell.querySelector('.btDi4d').hidden=true;
    return shell;
  }
  function expansion(shell, expanded=false) {
    const header=document.createElement('div');header.className='V8djrc';
    header.innerHTML='<div class="hj"><div class="bHJ"><span><button></button></span></div></div>';
    shell.prepend(header);const button=header.querySelector('button'),actions=[];
    const update=()=>{button.setAttribute('aria-label',expanded?'Collapse all':'Expand all');button.textContent=button.getAttribute('aria-label');};
    let pressed=false,released=false;
    button.onmousedown=()=>{pressed=true;released=false;};
    button.onmouseup=()=>{released=pressed;pressed=false;};
    button.onclick=()=>{if(!released)return;released=false;actions.push(expanded?'collapse':'expand');expanded=!expanded;update();};
    update();return {header,button,actions};
  }
  async function test(name, run) {
    setup();try{await run();reports.push('PASS '+name);}catch(e){reports.push('FAIL '+name+': '+e.message);}
    feature.stop();app.autoBcc.stop();app.floatingCompose.stop();for(const type of ['keydown','keypress','keyup'])document.removeEventListener(type,nativeShortcut);
    if(composeLifecycle.listenersActive()||composeLifecycle.observersActive()||subscriptions)reports.push('FAIL '+name+': lifecycle leak '+composeLifecycle.describe());
    result.textContent=reports.join('\n');
  }
  await test('archive delegates once to the native toolbar for open and bulk selections',()=>{
    for(const selected of [0,1,3]){workspace.dataset.selected=String(selected);const original=workspace.innerHTML;press('a');assert(workspace.innerHTML===original,'selection DOM untouched');}
    assert(archived===3&&sent===0&&discarded===0,'one archive per press');
  });
  await test('mailbox commands work when Gmail leaves focus on its page-level proxy',()=>{
    const read=readToggle(), trash=deleteControl(), proxy=document.createElement('div');
    proxy.tabIndex=-1;workspace.after(proxy);proxy.focus();
    try {
      press('a');press('u');deletePress();
      assert(archived===1&&read.actions.join(',')==='unread'&&trash.actions===1,'native toolbar stays actionable');
    } finally {proxy.remove();}
  });
  await test('a neutral reading region supports mailbox keys while a composer region owns its keys',()=>{
    const region=document.createElement('section');region.setAttribute('role','region');region.tabIndex=-1;
    workspace.append(region);region.focus();undoNotice();
    press('a');undo();
    assert(archived===1&&undone===1,'mailbox region is actionable');
    draft({role:'region'}).querySelector('.send').focus();
    press('a');assert(!undo().defaultPrevented&&archived===1&&undone===1,'composer controls retain their own keys');
  });
  await test('mailbox shortcuts respect the editing origin as well as document focus',()=>{
    const host=workspace.appendChild(document.createElement('div'));
    const editor=host.attachShadow({mode:'open'}).appendChild(document.createElement('textarea'));
    editor.focus();
    const read=readToggle();undoNotice();
    assert(document.activeElement===host,'Chrome retargets the editor to its host');
    const chord={metaKey:true,shiftKey:true};
    for(const [key,modifiers] of [['A',chord],['U',chord],['Backspace',{}],['z',{}]]) {
      editor.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,composed:true,cancelable:true,...modifiers}));
    }
    assert(!archived&&!undone&&!read.actions.length,'typing inside a shadow editor stays local');
  });
  for(const value of ['Backspace','Delete']) {
    await test(value+' delegates one native Trash gesture for open and bulk conversations',()=>{
      const f=deleteControl();
      for(const selected of [0,1,3]){workspace.dataset.selected=String(selected);const original=workspace.innerHTML;
        assert(deletePress(value).defaultPrevented,'handled');assert(workspace.innerHTML===original,'selection DOM untouched');}
      assert(f.actions===3&&f.phases.join(',')==='down,up,click,down,up,click,down,up,click'&&!archived&&!sent&&!discarded,'native Delete only');
    });
    for(const field of ['input','textarea','select','[contenteditable]','[role="textbox"]','[role="combobox"]','[role="searchbox"]'])await test(value+' leaves text editing untouched in '+field,()=>{
      const f=deleteControl(),node=field.startsWith('[')?document.createElement('div'):document.createElement(field);
      if(field==='[contenteditable]')node.contentEditable='true';
      else if(field.startsWith('[role=')){node.setAttribute('role',field.match(/"([^"]+)"/)[1]);node.tabIndex=0;}
      workspace.append(node);node.focus();let native=0;const listener=()=>native++;
      for(const type of ['keydown','keypress','keyup'])node.addEventListener(type,listener);
      assert(!deletePress(value).defaultPrevented&&native===3&&!f.actions,'all editing events untouched');
    });
    for(const focus of ['[contenteditable]','[aria-label="To recipients"]','[name="subjectbox"]','.send','[aria-label="Discard draft"]'])await test(value+' never deletes mail or discards a composer focused in '+focus,()=>{
      const f=deleteControl();draft().querySelector(focus).focus();assert(!deletePress(value).defaultPrevented&&!f.actions&&!discarded,'composer owns key');
    });
    await test(value+' leaves menus, dialogs, outside focus and extra modifiers untouched',()=>{
      const f=deleteControl();
      for(const role of ['menu','dialog','alertdialog']){const node=document.createElement('div');node.setAttribute('role',role);node.textContent='Overlay';workspace.append(node);
        assert(!deletePress(value).defaultPrevented,'overlay owns key');node.remove();}
      const outside=document.createElement('button');outside.textContent='Outside';document.body.append(outside);outside.focus();
      assert(!deletePress(value).defaultPrevented,'outside mailbox');outside.remove();workspace.focus();
      for(const patch of [{metaKey:true},{ctrlKey:true},{altKey:true},{shiftKey:true},{isComposing:true}])assert(!deletePress(value,patch).defaultPrevented,'native combination');
      assert(!f.actions,'no delete');
    });
    await test(value+' holds once and suppresses companion events',()=>{
      const f=deleteControl();let native=0;const listener=()=>native++;
      for(const type of ['keydown','keypress','keyup'])document.addEventListener(type,listener);
      try{deleteEvent(value);deleteEvent(value,'keydown',{repeat:true});deleteEvent(value,'keypress');deleteEvent(value,'keyup');
        assert(f.actions===1&&native===0,'one gesture while held');deletePress(value);assert(f.actions===2,'next press');}
      finally{for(const type of ['keydown','keypress','keyup'])document.removeEventListener(type,listener);}
    });
    await test(value+' follows replacement controls and ignores unavailable or ambiguous Delete',()=>{
      const f=deleteControl(),toolbar=workspace.querySelector('[gh="mtb"]');
      const rowButton=f.button.cloneNode(true);rowButton.onclick=()=>{throw Error('per-row Delete');};workspace.append(rowButton);
      for(const state of ['hidden','disabled','duplicate','missing','forever','hidden-toolbar','duplicate-toolbar']){
        toolbar.replaceChildren();toolbar.append(f.button);f.button.hidden=state==='hidden';f.button.setAttribute('aria-disabled',String(state==='disabled'));
        f.button.setAttribute('aria-label',state==='forever'?'Delete forever':'Delete');toolbar.hidden=state==='hidden-toolbar';
        if(state==='missing')f.button.remove();if(state==='duplicate')toolbar.append(f.button.cloneNode(true));
        const other=state==='duplicate-toolbar'?toolbar.parentElement.cloneNode(true):null;if(other)workspace.append(other);
        deletePress(value);assert(!f.actions,'unavailable '+state);other?.remove();
      }
      toolbar.hidden=false;toolbar.replaceChildren();const next=deleteControl();window.dispatchEvent(new Event('hashchange'));
      deletePress(value);assert(next.actions===1&&!f.actions,'fresh native target');
    });
    await test(value+' cannot activate after cancellation, detachment or focus moves to typing',()=>{
      const f=deleteControl();deleteEvent(value,'keydown',{cancelable:false});
      const prevented=new KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true});prevented.preventDefault();workspace.dispatchEvent(prevented);deleteEvent(value,'keyup');
      assert(!f.actions,'cancelled events');f.button.onmouseup=()=>f.button.remove();deletePress(value);assert(!f.actions,'detached before click');
      const next=deleteControl();deleteEvent(value);workspace.querySelector('input').focus();assert(!deleteEvent(value,'keyup').defaultPrevented,'editing owns release');
      assert(next.actions===1,'no action after focus change');
    });
  }
  await test('Delete preference defaults on, switches independently, and Undo remains native',()=>{
    const f=deleteControl();assert(app.settings.defaults.deleteShortcutEnabled,'default on');feature.update({deleteShortcutEnabled:false});
    assert(!deletePress().defaultPrevented&&!f.actions,'disabled');press('a');assert(archived===1,'other shortcuts stay active');
    feature.update({deleteShortcutEnabled:true});deletePress();undoNotice('Conversation moved to Trash.');undo();
    assert(f.actions===1&&undone===1,'native Trash and Undo');
  });
  for(const expanded of [false,true])await test('Command Shift O toggles both directions from '+(expanded?'expanded':'collapsed'),()=>{
    const shell=conversation(),f=expansion(shell,expanded);const order=[...shell.children];
    assert(!f.actions.length,'opening does not change default');press('o');press('o');
    assert(f.actions.join(',')===(expanded?'collapse,expand':'expand,collapse'),'Gmail label resolved each time');
    assert(order.every((node,i)=>shell.children[i]===node)&&!archived&&!sent&&!discarded&&!composeActions.length,'only native toggle activated');
  });
  await test('expand toggle suppresses repeats and companion events',()=>{
    const f=expansion(conversation());let native=0;const fallback=e=>{if(e.key.toLowerCase()==='o')native++;};
    for(const type of ['keydown','keypress','keyup'])document.addEventListener(type,fallback);
    try {assert(key('o').defaultPrevented,'reserved');key('o','keydown',{repeat:true});key('o','keypress');key('o','keyup');
      assert(f.actions.join(',')==='expand'&&native===0,'one native gesture');key('o');key('o');
      assert(f.actions.join(',')==='expand,collapse,expand','fresh presses without keyup');
    } finally {for(const type of ['keydown','keypress','keyup'])document.removeEventListener(type,fallback);}
  });
  for(const context of ['search','draft','menu','dialog','selection'])await test('expand toggle does nothing in '+context,()=>{
    const f=expansion(conversation());
    if(context==='search')workspace.querySelector('input').focus();
    else if(context==='draft')draft();
    else {const node=document.createElement('div');
      if(context==='selection'){node.setAttribute('role','row');node.innerHTML='<span role="checkbox" aria-checked="true"></span>';}
      else {node.setAttribute('role',context);node.textContent='Overlay';}workspace.append(node);}
    press('o');assert(!f.actions.length,'conversation state untouched');
  });
  await test('expand toggle rejects missing, hidden, disabled, duplicate and unknown controls',()=>{
    const shell=conversation(),f=expansion(shell);
    for(const state of ['missing','hidden','disabled','duplicate','opposite','unknown','hidden-shell','hidden-list']) {
      const host=f.header.querySelector('span');host.replaceChildren();host.append(f.button);f.button.hidden=state==='hidden';f.button.disabled=state==='disabled';
      f.button.setAttribute('aria-label',state==='unknown'?'Toggle messages':'Expand all');shell.hidden=state==='hidden-shell';currentThread.list.hidden=state==='hidden-list';
      if(state==='missing')f.button.remove();
      if(['duplicate','opposite'].includes(state)){const other=f.button.cloneNode(true);if(state==='opposite')other.setAttribute('aria-label','Collapse all');host.append(other);}
      press('o');assert(!f.actions.length,'no guessed target for '+state);
    }
  });
  await test('expand toggle ignores authored and per-message lookalikes',()=>{
    const shell=conversation(),f=expansion(shell);currentThread.list.append(f.header);press('o');assert(!f.actions.length,'list controls excluded');
    const body=document.createElement('div');body.className='a3s';shell.append(body);body.append(f.header);press('o');assert(!f.actions.length,'authored controls excluded');
    body.remove();shell.append(f.header);f.header.classList.remove('V8djrc');f.header.querySelector('.bHJ').className='unrelated';press('o');assert(!f.actions.length,'header structure required');
  });
  await test('expand toggle follows conversation and header replacement',()=>{
    const old=expansion(conversation());press('o');old.header.remove();const fresh=expansion(currentThread.heading.closest('.iY'),true);press('o');
    currentThread.heading.closest('.iY').remove();currentThread=null;press('o');const next=expansion(conversation());press('o');
    assert(old.actions.join(',')==='expand'&&fresh.actions.join(',')==='collapse'&&next.actions.join(',')==='expand','fresh target only');
  });
  await test('expand toggle leaves extra modifiers, ordinary O and IME untouched',()=>{
    const f=expansion(conversation());for(const patch of [{ctrlKey:true},{altKey:true},{metaKey:false},{shiftKey:false},{isComposing:true}])assert(!press('o',patch).defaultPrevented,'native combination');
    assert(!f.actions.length,'no action');
  });
  await test('expand preference defaults on and switches independently',()=>{
    const f=expansion(conversation());assert(app.settings.defaults.expandShortcutEnabled,'default on');feature.update({expandShortcutEnabled:false});
    assert(!press('o').defaultPrevented&&!f.actions.length,'disabled native');press('a');assert(archived===1,'other shortcuts still on');
    feature.update({expandShortcutEnabled:true});press('o');assert(f.actions.join(',')==='expand','reenabled');
  });
  await test('expand toggle shares real discovery with all appearance features off',async()=>{
    feature.stop();app.reverseThreads=discovery;
    try {
      feature.start({...app.settings.defaults,...Object.fromEntries(Object.keys(app.settings.defaults).filter(k=>k.endsWith('ShortcutEnabled')).map(k=>[k,false])),expandShortcutEnabled:true});
      const f=expansion(conversation());await wait(20);press('o');assert(f.actions.join(',')==='expand','native context discovered without appearance or ordering');
      feature.stop();assert(!discovery.currentConversation(),'shared discovery released');
    } finally {feature.stop();app.reverseThreads=threadStub;}
  });
  for(const unread of [false,true])await test('Command Shift U toggles both directions from '+(unread?'unread':'read'),()=>{
    const f=readToggle(unread);press('u');press('u');
    assert(f.actions.join(',')===(unread?'read,unread':'unread,read'),'fresh native state on each press');
    assert(!archived&&!sent&&!discarded,'only read status changes');
  });
  await test('read toggle accepts Gmail’s alternate Mark unread label',()=>{
    const f=readToggle();f.button.setAttribute('aria-label','Mark unread');press('u');
    assert(f.actions.join(',')==='unread','native unread action fires');
  });
  await test('read toggle suppresses native fallthrough and held-key repeats',()=>{
    const f=readToggle();let native=0;const fallback=e=>{if(e.key.toLowerCase()==='u')native++;};
    for(const type of ['keydown','keypress','keyup'])document.addEventListener(type,fallback);
    try {
      assert(key('u').defaultPrevented,'chord reserved');key('u','keydown',{repeat:true});key('u','keypress');key('u','keyup');
      assert(f.actions.join(',')==='unread'&&native===0,'one toggle, no native duplicate');
      key('u');key('u');assert(f.actions.join(',')==='unread,read,unread','fresh presses work without keyup');
    } finally {for(const type of ['keydown','keypress','keyup'])document.removeEventListener(type,fallback);}
  });
  await test('read toggle rejects unavailable, ambiguous and per-row controls',()=>{
    const f=readToggle(),toolbar=workspace.querySelector('[gh="mtb"]');
    const decoy=f.button.cloneNode(true);decoy.onclick=()=>{throw Error('per-row action');};workspace.append(decoy);
    for(const state of ['disabled','hidden','missing','duplicate','opposite']) {
      f.button.disabled=state==='disabled';f.button.hidden=state==='hidden';toolbar.replaceChildren();
      if(state!=='missing')toolbar.append(f.button);
      if(['duplicate','opposite'].includes(state)) {const other=f.button.cloneNode(true);if(state==='opposite')other.setAttribute('aria-label','Mark as read');toolbar.append(other);}
      press('u');assert(!f.actions.length,'no guessed target for '+state);
    }
  });
  for(const context of ['search','draft','menu','dialog'])await test('read toggle does nothing in '+context,()=>{
    const f=readToggle();
    if(context==='search')workspace.querySelector('input').focus();
    else if(context==='draft')draft();
    else {const overlay=document.createElement('div');overlay.setAttribute('role',context);overlay.textContent='Overlay';workspace.append(overlay);}
    press('u');assert(!f.actions.length,'read state unchanged');
  });
  await test('read toggle follows Gmail bulk action and replacement controls',()=>{
    const f=readToggle(true);workspace.dataset.selected='3';press('u');assert(f.actions.join(',')==='read','native bulk action');
    f.button.remove();press('u');const next=readToggle(false);press('u');assert(next.actions.join(',')==='unread','new toolbar state');
  });
  await test('read toggle leaves extra modifiers and ordinary U untouched',()=>{
    const f=readToggle();for(const patch of [{ctrlKey:true},{altKey:true},{metaKey:false},{shiftKey:false},{isComposing:true}])assert(!press('u',patch).defaultPrevented,'native combination');
    assert(!f.actions.length,'no extra action');
  });
  await test('read toggle preference defaults on and switches independently',()=>{
    const f=readToggle();assert(app.settings.defaults.readShortcutEnabled,'default on');feature.update({readShortcutEnabled:false});
    assert(!press('u').defaultPrevented&&!f.actions.length,'disabled is native');press('a');assert(archived===1,'other shortcuts stay enabled');
    feature.update({readShortcutEnabled:true});press('u');assert(f.actions.join(',')==='unread','reenabled');
  });
  for(const field of ['input','textarea','select','[contenteditable]'])await test('archive does nothing while editing '+field,()=>{
    const node=field==='[contenteditable]'?document.createElement('div'):document.createElement(field);if(field==='[contenteditable]')node.contentEditable='true';workspace.append(node);node.focus();assert(press('a').defaultPrevented&&archived===0,'reserved, no archive');
  });
  for(const type of ['menu','dialog','alertdialog'])await test('open '+type+' blocks actions and never discards',()=>{
    draft();const overlay=document.createElement('div');overlay.setAttribute('role',type);overlay.textContent='Overlay';workspace.append(overlay);press();workspace.focus();press('a');assert(sent===0&&archived===0&&discarded===0,'blocked');
  });
  await test('native pressed-state controls receive one mouse gesture',()=>{const host=draft(),send=host.querySelector('.send'),phases=[];let pressed=false,actions=0;send.onmousedown=()=>{pressed=true;phases.push('down');};send.onmouseup=()=>{if(pressed)actions++;pressed=false;phases.push('up');};send.onclick=()=>phases.push('click');press();assert(actions===1&&phases.join(',')==='down,up,click'&&discarded===0,'one native gesture');});
  await test('native action removing its button stops the remaining mouse phases',()=>{const host=draft(),send=host.querySelector('.send');send.onmouseup=()=>send.remove();press();assert(sent===0&&discarded===0,'no detached click');});
  await test('archive ignores per-row buttons, missing, disabled, hidden and ambiguous toolbar targets',()=>{
    const toolbar=workspace.querySelector('[gh="mtb"]'),button=toolbar.firstElementChild;
    const rowButton=button.cloneNode(true);rowButton.onclick=()=>archived+=100;workspace.append(rowButton);
    for(const mode of ['disabled','hidden','duplicate','missing']){
      button.disabled=mode==='disabled';button.hidden=mode==='hidden';toolbar.replaceChildren();if(mode!=='missing')toolbar.append(button);if(mode==='duplicate')toolbar.append(button.cloneNode(true));
      press('a');assert(!archived,'no target in '+mode);
    }
  });
  for(const role of ['dialog','region'])for(const field of ['[contenteditable]','[aria-label="To recipients"]','[name="subjectbox"]','.send'])await test(role+' sends only the composer focused in '+field,()=>{
    const other=draft(),host=draft({role});host.querySelector(field).focus();press();assert(host.dataset.sent==='1'&&!other.dataset.sent&&discarded===0,'correct draft only');
    assert(host.querySelector('[contenteditable]').textContent==='Signature and quoted history','content retained');
  });
  await test('nested native region and full screen use the same focused composer',()=>{const host=draft({nested:true});host.classList.add('fullscreen');press();assert(sent===1&&discarded===0,'native send');});
  await test('no focused composer and minimized drafts never send or discard',()=>{draft().hidden=true;workspace.focus();press();assert(sent===0&&discarded===0,'no guessed target');});
  await test('missing, disabled, hidden and ambiguous Send always suppress Discard',()=>{
    const host=draft(),send=host.querySelector('.send');
    for(const mode of ['disabled','hidden','duplicate','missing']){send.disabled=mode==='disabled';send.hidden=mode==='hidden';host.querySelectorAll('.send').forEach(x=>x.remove());if(mode!=='missing')host.append(send);if(mode==='duplicate')host.append(send.cloneNode(true));host.querySelector('[contenteditable]').focus();press();assert(sent===0&&discarded===0,'safe in '+mode);}
  });
  await test('Send lookalikes inside authored content are never activated',()=>{const host=draft(),fake=document.createElement('button');fake.textContent='Send';fake.onclick=()=>discarded++;host.querySelector('[contenteditable]').append(fake);press();assert(sent===1&&discarded===0,'native toolbar only');host.querySelector('.send').remove();press();assert(sent===1&&discarded===0,'no fallback into authored content');});
  await test('Send and archive/send options alone cannot match normal Send',()=>{const host=draft();host.querySelector('.send').remove();press();assert(sent===0&&discarded===0,'no alternate send');});
  await test('malformed or multiple compose forms never send or discard',()=>{
    const host=draft();host.querySelector('form').append(document.createElement('span'));host.append(host.querySelector('form').cloneNode(true));press();assert(sent===0&&discarded===0,'ambiguous form');host.querySelectorAll('form').forEach(x=>x.remove());press();assert(!sent&&!discarded,'missing form');
  });
  await test('held keys and companion events trigger once with zero native discard events',()=>{
    draft();key();key('d','keydown',{repeat:true});key('d','keydown',{repeat:true});key('d','keypress');key('d','keyup',{metaKey:false,shiftKey:false});assert(sent===1&&discarded===0,'one action');press();assert(sent===2&&discarded===0,'next press works');
  });
  await test('macOS missing letter keyup releases on modifier release and blur',()=>{
    draft();key();key();assert(sent===2,'new physical press without keyup');key('Meta','keyup',{key:'Meta',metaKey:false});key();window.dispatchEvent(new Event('blur'));key();assert(sent===4&&discarded===0,'releases and blur handled');key('d','keyup');
  });
  await test('typing after a missing Command keyup remains native',()=>{draft();key();assert(!press('d',{metaKey:false,shiftKey:false}).defaultPrevented,'ordinary D unmodified');assert(sent===1,'no extra send');});
  await test('extra modifiers, composition, native E and Command Enter stay untouched',()=>{
    draft();for(const patch of [{ctrlKey:true},{altKey:true},{metaKey:false},{shiftKey:false},{isComposing:true}])assert(!press('d',patch).defaultPrevented,'unmodified event');
    assert(!press('e',{metaKey:false,shiftKey:false}).defaultPrevented,'native E');assert(!press('Enter',{key:'Enter',shiftKey:false}).defaultPrevented,'native Send');assert(sent===0,'no actions');
  });
  await test('pre-cancelled and uncancelable events cannot activate native actions',()=>{
    draft();const event=new KeyboardEvent('keydown',{key:'D',metaKey:true,shiftKey:true,bubbles:true,cancelable:true});event.preventDefault();document.activeElement.dispatchEvent(event);key('d','keyup');press('d',{cancelable:false});assert(sent===0,'no action');
  });
  await test('independent preferences restore native handlers only when disabled',()=>{
    draft();feature.update({sendShortcutEnabled:false});press();assert(sent===0&&discarded===3,'native chord restored');workspace.focus();press('a');assert(archived===1,'archive still active');feature.update({sendShortcutEnabled:true,archiveShortcutEnabled:false});assert(!press('a').defaultPrevented,'archive restored');discarded=0;draft();press();assert(sent===1&&discarded===0,'send reenabled');
  });
  await test('fresh native resolution follows navigation and composer replacement',()=>{
    const old=draft();old.remove();workspace.focus();press();assert(sent===0&&discarded===0,'old draft not reused');const fresh=draft();window.dispatchEvent(new Event('hashchange'));press();assert(fresh.dataset.sent==='1','fresh context');
    workspace.focus();const toolbar=workspace.querySelector('[gh="mtb"]');toolbar.replaceChildren();const next=document.createElement('button');next.setAttribute('aria-label','Archive');next.onclick=()=>archived++;toolbar.append(next);press('a');assert(archived===1,'fresh toolbar');
  });
  await test('Auto BCC insertion and manual removal survive native Send activation',async()=>{
    app.autoBcc.start({autoBccEnabled:true,bccAddress:'archive@example.com'});const host=draft();await wait(220);assert(host.querySelectorAll('[data-hovercard-id]').length===1,'BCC ready');press();assert(sent===1&&host.querySelectorAll('[data-hovercard-id]').length===1&&discarded===0,'BCC unchanged');host.querySelector('[data-hovercard-id]').remove();await wait(120);press();assert(sent===2&&!host.querySelector('[data-hovercard-id]'),'manual removal respected');
  });
  await test('native validation remains in control without retries or queued send',async()=>{
    const host=draft();let validation=0;host.querySelector('.send').onclick=()=>validation++;press();await wait(100);assert(validation===1&&sent===0&&discarded===0,'one native validation');
  });
  for (const action of ['Archive','Move to','Drag to label']) await test('Undo delegates single and bulk '+action+' restoration to Gmail',()=>{
    for (const count of [1,3]) {
      const before=Array.from({length:count},(_,i)=>['Inbox','Original '+i]);
      let labels=before.map(()=>action==='Archive'?[]:['Destination']);
      const toast=undoNotice();toast.querySelector('#link_undo').onclick=()=>{undone++;labels=before;toast.remove();};
      assert(undo().defaultPrevented,'mailbox chord reserved');
      assert(labels===before,'native owner restored prior state');
    }
    assert(undone===2 && sent===0 && discarded===0,'one native action per press');
  });
  await test('plain Z reaches native Undo unchanged when Gmail provides no notification link',()=>{
    const before=['Inbox','Mgr'];let labels=['Mgr'];const phases=[];
    const native=event=>{
      if(event.key!=='z'||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      phases.push({type:event.type,key:event.key,code:event.code,which:event.which,charCode:event.charCode});
      if(event.type==='keypress'){undone++;labels=before;}
    };
    for(const type of ['keydown','keypress','keyup'])document.addEventListener(type,native);
    try {
      assert(!undo().defaultPrevented,'original native key remains untouched');
      assert(undone===1&&labels===before&&!sent&&!discarded,'Gmail restores prior membership once');
      assert(JSON.stringify(phases)===JSON.stringify([
        {type:'keydown',key:'z',code:'KeyZ',which:90,charCode:0},
        {type:'keypress',key:'z',code:'KeyZ',which:122,charCode:122},
        {type:'keyup',key:'z',code:'KeyZ',which:90,charCode:0}]),'complete unmodified native keyboard gesture');
    } finally {for(const type of ['keydown','keypress','keyup'])document.removeEventListener(type,native);}
  });
  await test('Z stays native for the whole press if the toast appears after keydown',()=>{
    const phases=[], native=event=>{if(event.key==='z')phases.push(event.type);};
    for(const type of ['keydown','keypress','keyup'])document.addEventListener(type,native);
    try {
      undoKey();undoNotice();undoKey('keydown',{repeat:true});undoKey('keypress');undoKey('keyup');
      assert(phases.join(',')==='keydown,keydown,keypress,keyup'&&!undone,'original gesture reaches Gmail');
      undo();assert(phases.length===4&&undone===1,'next press bridges the available button');
    } finally {for(const type of ['keydown','keypress','keyup'])document.removeEventListener(type,native);}
  });
  await test('bridged Z consumes companions after Undo moves focus and a modifier is released',()=>{
    const toast=undoNotice();
    const next=workspace.appendChild(document.createElement('button'));next.textContent='Next conversation';
    toast.querySelector('#link_undo').onclick=()=>{undone++;toast.remove();next.focus();};
    undoKey();
    assert(undoKey('keydown',{repeat:true}).defaultPrevented,'element blur preserves the press');
    key('Shift','keyup',{key:'Shift',metaKey:false,shiftKey:false});
    assert(undoKey('keypress').defaultPrevented&&undoKey('keyup').defaultPrevented,'modifier release preserves the gesture');
    assert(undone===1&&!undo().defaultPrevented,'one activation and the next press reaches Gmail');
  });
  await test('native Undo pass-through preserves editing boundaries and prefers visible links',()=>{
    const native=event=>{if(event.type==='keypress'&&event.key==='z'&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&!event.target.closest(app.selectors.shortcutArchiveExcluded))undone++;};
    document.addEventListener('keypress',native);
    try {
      undoKey('keydown');undoKey('keypress');undoKey('keyup');
      assert(undone===1,'one original native gesture');
      workspace.querySelector('input').focus();assert(!undo().defaultPrevented&&undone===1,'typing receives Z without undoing mail');
      workspace.focus();const toast=undoNotice();undo();assert(undone===2,'visible link is preferred to native key');toast.hidden=true;undo();assert(undone===3,'hidden notification leaves the original native shortcut available');
      toast.remove();undo();assert(undone===4,'fresh missing-link press still works');
    } finally {document.removeEventListener('keypress',native);}
  });
  await test('a bridged Undo consumes companions after its link disappears and permits the next native press',()=>{
    let nativeKeys=0;
    const native=event=>{if(event.key==='z'&&!event.metaKey)nativeKeys++;};
    for(const type of ['keydown','keypress','keyup'])document.addEventListener(type,native);
    try {
      const toast=undoNotice();toast.querySelector('#link_undo').onclick=()=>{undone++;toast.remove();};
      undoKey('keydown');undoKey('keydown',{repeat:true});undoKey('keypress');undoKey('keyup');
      assert(undone===1&&!nativeKeys,'removed link cannot cause a second native action on the held press');
      undo();assert(nativeKeys===3&&undone===1,'fresh press passes the complete original native gesture');
      const next=undoNotice();next.querySelector('#link_undo').onclick=()=>{undone++;next.remove();};
      undoKey('keydown');undo();assert(nativeKeys===6&&undone===2,'fresh press works even if an earlier release was missing');
    } finally {for(const type of ['keydown','keypress','keyup'])document.removeEventListener(type,native);}
  });
  await test('Undo Send uses the same available native Undo without another Send',()=>{
    undoNotice('Message sent.');undo();assert(undone===1 && sent===0 && discarded===0,'Undo only');
  });
  await test('Undo ignores expired, hidden, disabled and ambiguous controls',()=>{
    assert(!undo().defaultPrevented && !undone,'missing link stays native');
    const toast=undoNotice(),control=toast.querySelector('#link_undo');
    toast.hidden=true;undo();toast.hidden=false;
    control.setAttribute('aria-disabled','true');undo();control.removeAttribute('aria-disabled');
    const duplicate=undoNotice();undo();duplicate.remove();
    toast.remove();undo();assert(!undone,'unavailable controls untouched');
  });
  await test('Undo ignores Gmail’s parked notice even when its link is still in the DOM',()=>{
    const expired=undoNotice();expired.style.cssText='position:absolute;top:-10000px';
    expired.querySelector('#link_undo').onclick=()=>undone+=100;
    assert(!undo().defaultPrevented&&!undone,'idle notice leaves the original key to Gmail');
    undoNotice();assert(undo().defaultPrevented&&undone===1,'only the active notice is actionable');
  });
  await test('Undo rejects authored, third-party and unrelated lookalikes',()=>{
    for(const wrapper of ['.ii','.a3s','[contenteditable]','.inboxsdk__butterbar','[data-inboxsdk-id]']) {
      const box=document.createElement('div');
      if(wrapper.startsWith('.'))box.className=wrapper.slice(1);else box.setAttribute(wrapper.slice(1,-1),'true');
      workspace.append(box);box.append(undoNotice());undo();box.remove();
    }
    const fake=document.createElement('a');fake.id='link_undo';fake.setAttribute('role','link');fake.textContent='Undo';fake.onclick=()=>undone++;
    workspace.append(fake);undo();fake.remove();
    const altered=undoNotice();altered.querySelector('#link_undo').setAttribute('aria-label','Redo');undo();altered.remove();
    assert(!undone,'only native notification may activate');
  });
  await test('page-wide InboxSDK theme classes do not hide Gmail native Undo',()=>{
    document.body.classList.add('inboxsdk__gmail_dark_theme');
    try { undoNotice();undo();assert(undone===1,'native Undo still works'); }
    finally { document.body.classList.remove('inboxsdk__gmail_dark_theme'); }
  });
  for(const field of ['input','textarea','select','[contenteditable]'])await test('Undo leaves every editing event untouched in '+field,()=>{
    undoNotice();const node=document.createElement(field==='[contenteditable]'?'div':field);
    if(field==='[contenteditable]')node.contentEditable='true';workspace.append(node);node.focus();
    for(const type of ['keydown','keypress','keyup'])assert(!undoKey(type).defaultPrevented,'native editor receives '+type);
    assert(!undone,'no mailbox action');
  });
  for(const field of ['[contenteditable]','[aria-label="To recipients"]','[name="subjectbox"]','.send'])await test('Undo preserves composer focus in '+field,()=>{
    undoNotice();const host=draft();host.querySelector(field).focus();assert(!undo().defaultPrevented && !undone,'composer owns undo');
  });
  for(const role of ['menu','dialog','alertdialog'])await test('Undo leaves shortcuts untouched with an open '+role,()=>{
    undoNotice();const overlay=document.createElement('div');overlay.setAttribute('role',role);overlay.textContent='Open overlay';workspace.append(overlay);
    assert(!undo().defaultPrevented && !undone,'overlay owns keys');
  });
  await test('Undo repeats, missing macOS releases and focus changes stay safe',()=>{
    undoNotice();undoKey('keydown');undoKey('keydown',{repeat:true});undoKey('keypress');
    assert(undone===1,'held press once');undoKey('keydown');assert(undone===2,'fresh press without release');
    workspace.querySelector('input').focus();assert(!undoKey('keyup').defaultPrevented,'editing companion untouched');
    workspace.focus();window.dispatchEvent(new Event('blur'));undo();assert(undone===3,'blur resets');
  });
  await test('Undo leaves Command Z, extra modifiers, IME and redo untouched',()=>{
    undoNotice();for(const patch of [{shiftKey:true},{altKey:true},{ctrlKey:true},{isComposing:true},{metaKey:true}])assert(!undo(patch).defaultPrevented,'native combination untouched');
    assert(!undone,'no action');
  });
  await test('Undo resolves successive notifications after navigation without storing history',()=>{
    const previous=undoNotice();previous.remove();window.dispatchEvent(new Event('hashchange'));undo();assert(!undone,'expired is not retained');
    const next=undoNotice('Conversations moved.');undo();assert(undone===1,'fresh notification');next.remove();undo();assert(undone===1,'no replay');
  });
  await test('Undo preference independently activates, disables and restores its listener',()=>{
    undoNotice();feature.update({...composeOff,archiveShortcutEnabled:false,deleteShortcutEnabled:false,sendShortcutEnabled:false});undo();assert(undone===1,'undo alone active');
    feature.update({undoShortcutEnabled:false});assert(!undo().defaultPrevented,'disabled is native');assert(composeLifecycle.listenersActive()===0,'all off cleaned up');
    feature.update({undoShortcutEnabled:true});undo();assert(undone===2,'undo reenabled');
  });
  for(const bridged of [false,true])for(const action of ['replyAll','forward'])await test(action+' delegates once through '+(bridged?'the persistent toolbar':'Gmail native footer'),()=>{
    conversation({bridged});assert(actionPress(action).defaultPrevented,'browser chord reserved');
    assert(composeActions.length===1 && composeActions[0].action===action && !sent && !discarded,'only requested native action');
  });
  for(const bridged of [false,true])await test('compose shortcuts preserve floating preferences through '+(bridged?'toolbar':'footer'),()=>{
    conversation({bridged});app.floatingCompose.start(app.settings.defaults);
    for(const action of ['replyAll','forward'])actionPress(action);
    assert(composeActions.length===2 && composeActions.every(x=>x.shift),'native Shift added once');
    app.floatingCompose.update({floatingReplyEnabled:false,floatingReplyAllEnabled:false,floatingForwardEnabled:false});
    for(const action of ['replyAll','forward'])actionPress(action);
    assert(composeActions.length===4 && composeActions.slice(2).every(x=>!x.shift),'inline preferences respected, shortcut Shift not leaked');
  });
  await test('compose shortcuts reserve browser reload keys without an open conversation',()=>{
    for(const action of ['replyAll','forward'])assert(actionPress(action).defaultPrevented,'unavailable action still reserved');
    assert(!composeActions.length,'no guessed conversation');
  });
  await test('compose shortcuts block actions while editing, in menus/dialogs, and with selected rows',()=>{
    conversation();workspace.querySelector('input').focus();actionPress('replyAll');draft();actionPress('replyAll');workspace.focus();
    const menu=document.createElement('div');menu.setAttribute('role','menu');menu.textContent='Menu';workspace.append(menu);actionPress('forward');menu.remove();
    const row=document.createElement('div');row.setAttribute('role','row');row.innerHTML='<span role="checkbox" aria-checked="true"></span>';workspace.append(row);actionPress('replyAll');
    assert(!composeActions.length && !sent && !discarded,'nothing acts on another context');
  });
  await test('compose target discovery rejects disabled, missing and ambiguous footer controls',()=>{
    const shell=conversation(),reply=shell.querySelector('.bkI');reply.setAttribute('aria-disabled','true');actionPress('replyAll');reply.removeAttribute('aria-disabled');
    const duplicate=reply.cloneNode(true);reply.after(duplicate);actionPress('replyAll');duplicate.remove();reply.remove();actionPress('replyAll');
    shell.hidden=true;actionPress('forward');assert(!composeActions.length,'unknown controls fail closed');
  });
  await test('compose actions prefer the native sticky footer and ignore authored lookalikes',()=>{
    const shell=conversation();const other=document.createElement('div');other.className='gA';other.innerHTML='<div class="amn"><span class="ams bkI" role="link">Reply all</span></div>';
    other.querySelector('span').onclick=()=>{throw Error('wrong message');};shell.prepend(other);
    actionPress('replyAll');assert(composeActions.length===1,'sticky footer is authoritative');
    shell.querySelector('.btDi4d').classList.add('a3s');other.remove();actionPress('replyAll');assert(composeActions.length===1,'authored content excluded');
  });
  await test('compose shortcuts follow the current conversation across navigation',()=>{
    const old=conversation();old.remove();currentThread=null;actionPress('forward');assert(!composeActions.length,'detached context ignored');
    conversation();window.dispatchEvent(new Event('hashchange'));actionPress('forward');assert(composeActions.length===1,'fresh native target');
  });
  await test('Gmail page-level focus proxy can act on the open conversation after draft close',()=>{
    conversation();const proxy=document.createElement('div');proxy.tabIndex=0;document.body.append(proxy);proxy.focus();
    try {actionPress('forward');assert(composeActions.length===1,'current conversation still owns the action');}
    finally {proxy.remove();workspace.focus();}
  });
  await test('Command R stays native in conversations, search, and drafts',()=>{
    conversation();
    const refresh=()=>{for(const type of ['keydown','keypress','keyup'])assert(!key('r',type,{shiftKey:false}).defaultPrevented,'refresh event untouched');};
    refresh();workspace.querySelector('input').focus();refresh();draft();refresh();
    assert(!composeActions.length && !sent && !discarded,'refresh never creates a draft');
  });
  await test('Reply All requires Shift, rejects extras, and suppresses repeats',()=>{
    conversation();key('r');key('r','keydown',{repeat:true});key('r','keyup');
    assert(composeActions.map(x=>x.action).join(',')==='replyAll','exact action once per press');
    for(const patch of [{altKey:true},{ctrlKey:true},{isComposing:true},{metaKey:false},{shiftKey:false}])assert(!press('r',patch).defaultPrevented,'extra modifiers/native R untouched');
    assert(!press('f',{shiftKey:false}).defaultPrevented && !press('n',{shiftKey:false}).defaultPrevented,'native Find and reserved browser New Window untouched');
    key('r');assert(!press('r',{shiftKey:false}).defaultPrevented,'refresh after missing release event stays native');
  });
  await test('compose shortcuts toggle independently and restore native browser behavior',()=>{
    conversation();feature.update({replyAllShortcutEnabled:false});assert(!actionPress('replyAll').defaultPrevented,'hard reload restored');
    actionPress('forward');assert(composeActions.length===1,'forward remains on');
    feature.update({replyAllShortcutEnabled:true,forwardShortcutEnabled:false});actionPress('replyAll');
    assert(!actionPress('forward').defaultPrevented && composeActions.length===2,'independent preferences');
  });
  function printControl(messageCount = 2) {
    const shell = conversation();
    currentThread.heading.dataset.threadPermId = 'thread-f:42';
    currentThread.heading.textContent = 'Gmail Pro: PDF / test';
    const button = document.createElement('button');
    button.setAttribute('aria-label', 'Print all');
    button.textContent = 'Print all';
    shell.prepend(button);
    for (let id = 1; id <= messageCount; id++) {
      const message = document.createElement('div');
      message.dataset.messageId = message.dataset.legacyMessageId = String(id);
      currentThread.list.append(message);
    }
    return button;
  }
  const messageHtml = text => '<table class="message"><tr><td>Sender</td><td>Mon, Dec 7</td></tr>' +
    '<tr><td><font class="recipient">To: recipient@example.test</font></td></tr><tr><td>' + text + '</td></tr></table>';
  const printHtml = (...messages) => '<div class="bodycontainer"><div class="maincontent">' +
    '<table><tr><td><h1>Gmail Pro: PDF / test</h1></td></tr></table>' + messages.map(messageHtml).join('') + '</div></div>';
  const longThreadCount = 56;
  function longPrintableThread() {
    const messageBody = '<p>' + 'A paragraph of conversation text for the pagination check. '.repeat(72) + '</p>';
    // Heavy HTML contributes to the download size even when its formatting
    // contributes no visible text to the PDF.
    const formatting = '<!-- ' + ' '.repeat(84_000) + ' -->';
    return printHtml(...Array.from({ length: longThreadCount }, (_, index) =>
      '<p>Message ' + (index + 1) + ' of ' + longThreadCount + '.</p>' + messageBody + formatting +
      (index === longThreadCount - 1 ? '<p>Final reply. 全部のメッセージ。</p>' : '')
    ));
  }
  async function pdfStatus(pattern, timeoutMs = 3000) {
    const deadline = Date.now() + timeoutMs;
    let text;
    while (Date.now() < deadline) {
      text = document.querySelector('.gmail-pro-thread-pdf-notice')?.textContent;
      if (pattern.test(text || '')) return;
      await wait(15);
    }
    throw Error('Expected PDF status ' + pattern + ', last status ' + text);
  }
  await test('PDF shortcut ignores synthetic key presses', () => {
    printControl();
    assert(!press('p').defaultPrevented, 'synthetic keystroke passes through');
    assert(!document.querySelector('.gmail-pro-thread-pdf-notice'), 'no export initiated');
  });
  await test('PDF exports the complete printable conversation once, under the selected account', async () => {
    const button = printControl();
    const originalFetch = window.fetch, originalUrl = URL.createObjectURL, originalClick = HTMLAnchorElement.prototype.click;
    let requests = 0, requested, options, blob, filename;
    window.fetch = async (url, requestOptions) => {
      requests++;
      requested = url;
      options = requestOptions;
      return new Response(printHtml('First message. ' + 'A printable paragraph. '.repeat(240), 'Collapsed reply 测试'), {
        headers: { 'Content-Type': 'text/html' }
      });
    };
    URL.createObjectURL = value => { blob = value; return originalUrl(value); };
    HTMLAnchorElement.prototype.click = function () { filename = this.download; };
    try {
      assert(app.threadPdf.save(currentThread, button, '/mail/u/4/'), 'export started');
      app.threadPdf.save(currentThread, button, '/mail/u/4/');
      await pdfStatus(/download started/);
      assert(requests === 1 && requested.origin === 'https://mail.google.com' &&
        requested.pathname === '/mail/u/4/' && requested.searchParams.get('permthid') === 'thread-f:42', 'same account and thread');
      assert(options.mode === 'same-origin' && options.redirect === 'error', 'no cross-origin request or redirect');
      assert(filename === 'Gmail Pro PDF test.pdf' && blob.type === 'application/pdf', 'subject filename and PDF format');
      const pdf = await blob.text();
      assert(pdf.startsWith('%PDF-') && /\/Count [2-9]\b/.test(pdf), 'paginated PDF');
    } finally {
      window.fetch = originalFetch; URL.createObjectURL = originalUrl; HTMLAnchorElement.prototype.click = originalClick;
    }
  });
  await test('PDF reports blocked and incomplete threads without downloading', async () => {
    const button = printControl();
    const originalFetch = window.fetch, originalClick = HTMLAnchorElement.prototype.click;
    let requests = 0, downloads = 0;
    window.fetch = async () => {
      requests++;
      return new Response(printHtml('Only one message'), { headers: { 'Content-Type': 'text/html' } });
    };
    HTMLAnchorElement.prototype.click = () => downloads++;
    try {
      assert(app.threadPdf.save(currentThread, null, '/mail/u/4/'), 'missing Print all handled');
      await pdfStatus(/Print all is unavailable/);
      assert(requests === 0, 'unprintable conversation is not requested');
      app.threadPdf.save(currentThread, button, '/mail/u/4/');
      await pdfStatus(/Gmail provided 1 of 2 printable messages/);
      assert(requests === 1 && downloads === 0, 'partial response does not produce a download');
    } finally {
      window.fetch = originalFetch; HTMLAnchorElement.prototype.click = originalClick;
    }
  });
  await test('PDF uses the signed-in route and retries when Gmail omits grouped replies', async () => {
    const button = printControl();
    currentThread.heading.dataset.threadPermId = 'thread-a:r-42';
    currentThread.heading.dataset.legacyThreadId = '0123456789abcdef';
    const mailbox = document.createElement('div');
    mailbox.className = 'Nu tf';
    mailbox.innerHTML = '<table role="grid"><tr role="row"><td><span role="checkbox" aria-checked="false"></span></td>' +
      '<td role="gridcell" class="yX"><div class="yW"><span class="bx0">(3)</span></div></td>' +
      '<td role="gridcell"><div role="link"><span data-thread-id="thread-a:r-42" data-legacy-thread-id="0123456789abcdef"></span></div></td></tr></table>';
    workspace.prepend(mailbox);
    const message = currentThread.list.firstElementChild;
    message.dataset.messageId = 'msg-a:r-5';
    for (const [account, id, key] of [['8', 'msg-a:r-5', 'otheraccount'], ['4', 'msg-a:r-0', 'wrongmessage'], ['4', 'msg-a:r-5', 'testsession']]) {
      const link = document.createElement('a');
      link.href = 'https://mail.google.com/mail/u/' + account + '/?view=lg&ik=' + key + '&permmsgid=' + id;
      link.textContent = 'View entire message';
      message.append(link);
    }
    const originalFetch = window.fetch, originalClick = HTMLAnchorElement.prototype.click;
    const requests = [];
    let downloads = 0;
    window.fetch = async (url, options) => {
      requests.push({ url, signal: options.signal });
      const first = !url.searchParams.has('th');
      const html = first ? printHtml('First message', 'Second message') :
        '<title>Work Mail - Gmail Pro: PDF / test</title>' +
        messageHtml('First message') +
        '<table class="message"><tr><td>Sender and date</td></tr><tr><td>Second message</td></tr></table>' +
        messageHtml('Previously grouped reply');
      return new Response(html, { headers: { 'Content-Type': 'text/html' } });
    };
    HTMLAnchorElement.prototype.click = () => downloads++;
    try {
      app.threadPdf.save(currentThread, button, '/mail/u/4/');
      await pdfStatus(/download started/);
      assert(requests.length === 2 && downloads === 1, 'retry recovers the complete PDF once');
      const [primary, alternate] = requests;
      assert(primary.url.searchParams.get('permthid') === 'thread-a:r-42' &&
        alternate.url.searchParams.get('th') === '0123456789abcdef' && alternate.url.searchParams.get('ui') === '2' &&
        !alternate.url.searchParams.has('permthid'), 'each route uses its own thread ID');
      assert(requests.every(({ url }) => url.pathname === '/mail/u/4/' &&
        url.searchParams.get('ik') === 'testsession'), 'only the matching Gmail message provides the key');
      assert(primary.signal === alternate.signal, 'shared retrieval deadline');
    } finally {
      window.fetch = originalFetch; HTMLAnchorElement.prototype.click = originalClick;
    }
  });
  await test('PDF renders a long thread independently of the Gmail request deadline', async () => {
    const button = printControl(longThreadCount);
    const originalFetch = window.fetch, originalTimeout = AbortSignal.timeout, originalClick = HTMLAnchorElement.prototype.click;
    const oldRequest = new AbortController();
    let waitLimit, downloads = 0;
    AbortSignal.timeout = duration => { waitLimit = duration; return oldRequest.signal; };
    window.fetch = async () => new Response(longPrintableThread(), { headers: { 'Content-Type': 'text/html' } });
    HTMLAnchorElement.prototype.click = () => downloads++;
    const observer = new MutationObserver(() => {
      if (document.querySelector('.gmail-pro-thread-pdf-notice')?.textContent.includes('Building PDF')) {
        oldRequest.abort(new DOMException('Gmail request deadline expired', 'TimeoutError'));
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    try {
      app.threadPdf.save(currentThread, button, '/mail/u/4/');
      await pdfStatus(/download started/, 20_000);
      assert(waitLimit > 15_000 && oldRequest.signal.aborted && downloads === 1, 'long download and independent rendering');
    } finally {
      observer.disconnect();
      AbortSignal.timeout = originalTimeout; window.fetch = originalFetch; HTMLAnchorElement.prototype.click = originalClick;
    }
  });
  await test('PDF reports a stalled Gmail request and allows a retry', async () => {
    const button = printControl();
    const originalFetch = window.fetch, originalTimeout = AbortSignal.timeout, originalClick = HTMLAnchorElement.prototype.click;
    const deadline = new AbortController();
    let downloads = 0;
    AbortSignal.timeout = () => deadline.signal;
    window.fetch = async (_, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
    HTMLAnchorElement.prototype.click = () => downloads++;
    try {
      app.threadPdf.save(currentThread, button, '/mail/u/4/');
      await pdfStatus(/Loading the printable thread/);
      deadline.abort(new DOMException('Gmail request deadline expired', 'TimeoutError'));
      await pdfStatus(/Gmail took too long/);
      assert(downloads === 0, 'a stalled request produces no file');
      AbortSignal.timeout = originalTimeout;
      window.fetch = async () => new Response(printHtml('First message', 'Second message'), { headers: { 'Content-Type': 'text/html' } });
      app.threadPdf.save(currentThread, button, '/mail/u/4/');
      await pdfStatus(/download started/);
      assert(downloads === 1, 'retry uses a fresh request');
    } finally {
      AbortSignal.timeout = originalTimeout; window.fetch = originalFetch; HTMLAnchorElement.prototype.click = originalClick;
    }
  });
  await test('start/update/stop deduplicate and release every listener without observers',()=>{
    feature.start(app.settings.defaults);feature.update({appleMailModeEnabled:true});assert(composeLifecycle.listenersActive()===4&&composeLifecycle.observersActive()===0&&subscriptions===1,'four delegated listeners; one shared subscription');feature.update({...composeOff,archiveShortcutEnabled:false,deleteShortcutEnabled:false,sendShortcutEnabled:false,undoShortcutEnabled:false});assert(composeLifecycle.listenersActive()===0&&subscriptions===0,'disabled cleanup');feature.start(app.settings.defaults);feature.stop();assert(!press('o').defaultPrevented&&!press('a').defaultPrevented && !undo().defaultPrevented && !actionPress('replyAll').defaultPrevented,'stopped');
  });
  const failures=reports.filter(x=>x.startsWith('FAIL')).length;
  result.textContent=reports.join('\n')+'\n\n'+(reports.length-failures)+'/'+reports.length+' checks passed.';result.dataset.failures=String(failures);
  workspace.replaceChildren();
  const manualPdf = document.getElementById('manual-pdf');
  manualPdf.disabled = false;
  manualPdf.onclick = () => {
    setup();
    printControl(longThreadCount);
    // The real shortcut observes an account path. Keep the document and route
    // local and feed the downloader a deterministic response in this fixture.
    history.replaceState(null, '', '/mail/u/4/');
    window.fetch = async (_, { signal }) => {
      await wait(16_000);
      signal.throwIfAborted();
      return new Response(longPrintableThread(), { headers: { 'Content-Type': 'text/html' } });
    };
    document.getElementById('manual-results').textContent = 'Press Command Shift P to download the sample PDF.';
    workspace.focus();
  };
  document.getElementById('manual').disabled=false;
  document.getElementById('manual').onclick=()=>{
    setup();const expand=expansion(conversation());const toast=undoNotice(),host=draft(),read=readToggle(),deletion=deleteControl();
    const output=document.getElementById('manual-results');
    const render=()=>{output.textContent=JSON.stringify({deleted:deletion.actions,archived,sent,discarded,undone,composeActions,readActions:read.actions,expandActions:expand.actions,focus:document.activeElement.getAttribute('aria-label')});};
    expand.button.addEventListener('click',render);
    read.button.addEventListener('click',render);
    deletion.button.addEventListener('click',render);
    for(const control of workspace.querySelectorAll('.ams'))control.addEventListener('click',render);
    toast.querySelector('#link_undo').addEventListener('click',render);
    host.querySelector('.send').addEventListener('click',render);workspace.querySelector('[aria-label="Archive"]').addEventListener('click',render);render();
  };
})();
