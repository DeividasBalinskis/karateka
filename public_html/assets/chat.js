// Pokalbio langelis apačioje dešinėje (app/chat.php, pokalbis.php).
// Narys: pokalbis su Deniu (savo žinutę galima ištrinti). Treneris: kairėje žmonės su paieška, dešinėje pokalbis (kaip Messenger).
// Atidarius - naujos žinutės kas 2,5 s; uždarius - skaičiukas tikrinamas kas 20 s.
(function () {
  'use strict';
  var root = document.getElementById('chat');
  if (!root) return;
  var cfg = JSON.parse(root.getAttribute('data-chat'));
  var fab = document.getElementById('chatFab'), panel = document.getElementById('chatPanel'), hint = document.getElementById('chatHint');
  var thread = panel.querySelector('.chat-thread'), form = panel.querySelector('.chat-form'), badge = fab.querySelector('.count-badge');
  var T = window.tr || function (s,v) {return v ? s.replace('{n}',v.n) : s;};
  var FAST = 2500, SLOW = 20000, timer = null, lastKey = '';

  function post(url, data) {
    var fd = new FormData();
    fd.append('_csrf', cfg.csrf);
    fd.append('ajax', '1');
    Object.keys(data).forEach(function (k) { fd.append(k, data[k]); });
    return fetch(url, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.json(); });
  }
  function get(params) {
    return fetch(cfg.api + '?' + new URLSearchParams(params).toString(), { credentials: 'same-origin' }).then(function (r) { return r.json(); });
  }
  function el(tag, cls, text) {
    var x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text !== undefined && text !== null) x.textContent = text;
    return x;
  }
  function setBadge(n) { badge.textContent = n; badge.hidden = !n; }
  function isOpen() { return !panel.hidden; }
  function atBottom() { return thread.scrollHeight - thread.scrollTop - thread.clientHeight < 60; }

  // ---------- Žinutės ----------
  var replyCtx = 'general', replyLabel = '', requestNumber = 0, lastApplied = 0;
  // Ignore responses for an old recipient or filter. A slow reply for the same
  // thread stays useful until a newer response has actually arrived.
  function invalidateThread() { lastApplied = ++requestNumber; }
  function acceptReply(request, data) {
    if (!data.ok || request <= lastApplied) return false;
    lastApplied = request;
    return true;
  }
  // Drafts live only in this page, and only in their original conversation.
  var drafts = new Map(), pending = new Set();
  function switchDraft(from, to) {
    var editor = form.querySelector('textarea'), mail = form.querySelector('input[name=email]');
    var note = panel.querySelector('.chat-anon textarea');
    if (from) drafts.set(+from, {text: editor.value, mail: !!mail && mail.checked, ctx: replyCtx, label: replyLabel, note: note && note.value});
    var draft = drafts.get(+to) || {};
    editor.value = draft.text || '';
    editor.style.height = '';
    if (note) note.value = draft.note || '';
    if (mail) mail.checked = !!draft.mail;
    if (cfg.staff) setReplyCtx(draft.ctx, draft.label);
    thread.replaceChildren();
    lastKey = null;
    invalidateThread();
  }
  function sent(id, value, note) {
    var field = note ? 'note' : 'text', draft = drafts.get(+id);
    if (+id !== +(cfg.staff ? current : member)) {
      if (draft && draft[field] === value) {
        draft[field] = '';
        if (!note) { draft.mail = false; draft.ctx = 'general'; draft.label = ''; }
      }
      return;
    }
    var ta = (note ? anon : form).querySelector('textarea');
    if (ta.value === value) {
      ta.value = ''; ta.style.height = '';
      if (cfg.staff) {
        var mail = form.querySelector('input[name=email]');
        if (mail) mail.checked = false;
        setReplyCtx('general');
      }
    }
    lastKey = null; refresh();
  }
  function renderThread(list, staffView) {
    var key = 'thread-' + list.map(function (m) { return m.id + (m.pub ? 'p' : '') + (m.name ? 'n' : ''); }).join(',');
    if (key === lastKey) return;
    var stick = !lastKey || atBottom();
    lastKey = key;
    thread.innerHTML = '';
    if (!list.length) {
      thread.appendChild(el('p', 'chat-empty', staffView ? T('Žinučių dar nėra - parašykite pirmą.') : T('Parašykite - atsakymas atsiras čia.')));
      return;
    }
    list.forEach(function (m) {
      var mine = staffView ? m.staff : !m.staff;   // savo žinutės - dešinėje
      var box = el('div', 'chat-msg ' + (mine ? 'mine' : 'theirs') + (m.new ? ' is-new' : ''));
      var meta = el('div', 'chat-meta', m.who + ' · ' + m.when);
      if (m.anon) meta.appendChild(el('span', 'chat-tag anon', T('anoniminis')));
      if (m.pub) meta.appendChild(el('span', 'chat-tag pub', T('viešas')));
      box.appendChild(meta);
      if (m.ctx) {
        var c = m.url ? el('a', 'chat-ctx', m.ctx) : el('span', 'chat-ctx', m.ctx);
        if (m.url) c.href = m.url;
        box.appendChild(c);
      }
      box.appendChild(el('div', 'chat-text', m.body));
      var tools = el('div', 'chat-tools');
      if (staffView && !m.staff) {
        if (m.key !== 'general') {
          var r = el('button', 'linklike', T('↩ Atsakyti čia'));
          r.type = 'button';
          r.addEventListener('click', function () { setReplyCtx(m.key, m.ctx); });
          tools.appendChild(r);
        }
        if (m.key !== 'general' || m.anon) {
          var pub = el('button', 'linklike', m.pub ? T('🔒 Slėpti nuo kitų') : T('👁 Rodyti visiems'));
          pub.type = 'button';
          pub.addEventListener('click', function () { publish(m.id, 'is_public'); });
          tools.appendChild(pub);
        }
      }
      if (m.own) {
        var del = el('button', 'linklike chat-del', T('Ištrinti'));
        del.type = 'button';
        del.addEventListener('click', function () {
          if (!confirm(T('Ištrinti šią žinutę?'))) return;
          post(cfg.api, { action: 'delete', message_id: m.id })
            .then(function (d) { if (d.ok) { lastKey = ''; refresh(); } else { alert(d.error || T('Nepavyko.')); } })
            .catch(function () { alert(T('Nepavyko - patikrinkite ryšį.')); });
        });
        tools.appendChild(del);
      }
      if (tools.childNodes.length) box.appendChild(tools);
      thread.appendChild(box);
    });
    if (stick) thread.scrollTop = thread.scrollHeight;
  }

  function sendOnEnter(f) {
    var ta = f.querySelector('textarea');
    ta.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && window.matchMedia('(hover: hover)').matches) {
        ev.preventDefault();
        f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; });
  }
  sendOnEnter(form);

  function open() {
    panel.hidden = false;
    fab.setAttribute('aria-expanded', 'true');
    root.classList.add('open');
    document.body.classList.add('chat-is-open');   // pranešimų burbulas neuždengia „Siųsti“
    if (hint) hintSeen();
    refresh();
    clearInterval(timer);
    timer = setInterval(refresh, FAST);
  }
  function close() {
    invalidateThread();
    panel.hidden = true;
    fab.setAttribute('aria-expanded', 'false');
    root.classList.remove('open');
    document.body.classList.remove('chat-is-open');
    clearInterval(timer);
    timer = null;
    if (window.karatekaPulse) window.karatekaPulse();   // C7: skaičiukas - iš bendro pulso
  }
  // C7: kol langelis uždarytas, skaičiukas atnaujinamas iš bendro pulso (pulsas.php kas 30 s), ne atskira užklausa
  document.addEventListener('karateka:pulse', function (e) { if (!isOpen() && typeof e.detail.chat === 'number') setBadge(e.detail.chat); });
  fab.addEventListener('click', function () { isOpen() ? close() : open(); });
  panel.querySelectorAll('.chat-close').forEach(function (b) { b.addEventListener('click', close); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && isOpen() && !profileOpen()) close(); });

  // „Atsakyti“, „Žinutės“ ir pan. nuorodos puslapyje atidaro pokalbį (data-member - su kuriuo nariu)
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-open-chat]');
    if (!b || b.closest('#chat')) return;
    ev.preventDefault();
    var m = b.getAttribute('data-member');
    if (m) selectMember(m);
    open();
  });

  // ---------- Nario profilis (treneriams) ----------
  var modal = null, profileRequest = 0;
  function profileOpen() { return modal && !modal.hidden; }
  function closeProfile() { profileRequest++; if (modal) modal.hidden = true; }
  function openProfile(id) {
    if (!cfg.staff) return;
    if (!modal) {
      modal = el('div', 'mp-modal');
      modal.hidden = true;
      modal.innerHTML = '<div class="mp-box" role="dialog" aria-modal="true" aria-labelledby="mpTitle"><button type="button" class="mp-close" aria-label="Uždaryti">×</button><div class="mp-body"></div></div>';
      modal.querySelector('.mp-close').setAttribute('aria-label', T('Uždaryti'));
      document.body.appendChild(modal);
      modal.addEventListener('click', function (ev) {
        if (ev.target === modal || ev.target.closest('.mp-close') || ev.target.closest('[data-open-chat]')) closeProfile();
      });
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && profileOpen()) closeProfile(); });
    }
    var body = modal.querySelector('.mp-body');
    body.replaceChildren(el('p','chat-empty',T('Kraunama…')));
    modal.hidden = false;
    var request = ++profileRequest;
    modal.querySelector('.mp-close').focus();
    get({ profile: id }).then(function (d) {
      if (request !== profileRequest) return;
      if (d.ok) body.innerHTML = d.html;
      else body.replaceChildren(el('p', 'chat-empty', d.error || T('Nepavyko')));
    }).catch(function () {
      if (request === profileRequest) body.replaceChildren(el('p', 'chat-empty', T('Nepavyko įkelti - patikrinkite ryšį.')));
    });
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-member-profile]');
    if (!b || !cfg.staff) return;
    ev.preventDefault();
    openProfile(b.getAttribute('data-member-profile'));
  });

  // ---------- Narys ----------
  var member = cfg.member, memberSel = panel.querySelector('.chat-member select');
  function memberRefresh() {
    if (document.hidden) return;
    var request = ++requestNumber;
    get({ m: member }).then(function (d) { if (acceptReply(request, d)) { renderThread(d.messages, false); setBadge(0); } }).catch(function () {});
  }

  // ---------- Treneris ----------
  var list = panel.querySelector('.chat-list'), search = panel.querySelector('.chat-search'), current = 0, q = '', side = 'chats', listKey = '';
  function initials(name) { return name.split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2); }
  function row(c, sub, isNew) {
    var a = el('button', 'chat-person' + (c.id === current ? ' on' : '') + (c.unread ? ' unread' : ''));
    a.type = 'button';
    a.setAttribute('role', 'listitem');
    var tx = el('span', 'chat-person-text');
    var top = el('span', 'chat-person-top');
    top.appendChild(el('strong', '', c.name));
    if (c.when) top.appendChild(el('span', 'chat-when', c.when));
    tx.appendChild(top);
    tx.appendChild(el('span', 'chat-person-last' + (isNew ? ' is-new' : ''), sub));
    a.appendChild(el('span', 'chat-avatar small', initials(c.name)));
    a.appendChild(tx);
    if (c.unread) a.appendChild(el('span', 'count-badge', c.unread));
    a.addEventListener('click', function () { selectMember(c.id); });
    return a;
  }
  function renderList(d) {
    // Perpiešiama tik pasikeitus (kitaip kas 2,5 s nušoktų slinkimas)
    var key = side + '|' + q + '|' + current + '|' + JSON.stringify(side === 'all' ? d.all : [d.list, d.start]);
    if (key === listKey) return;
    listKey = key;
    var keep = list.scrollTop;
    list.innerHTML = '';
    if (side === 'all') {
      var group = null;
      (d.all || []).forEach(function (c) {
        if (c.group !== group) { group = c.group; list.appendChild(el('div', 'chat-list-label', group)); }
        list.appendChild(row(c, (c.belt ? c.belt + ' · ' : '') + (c.chat ? T('yra pokalbis') : T('pradėti pokalbį')), !c.chat));
      });
      if (!list.childNodes.length) list.appendChild(el('p', 'chat-empty', q ? T('Nieko nerasta.') : T('Aktyvių narių nėra.')));
    } else {
      var total = 0;
      (d.list || []).forEach(function (c) { total += c.unread; list.appendChild(row(c, c.last, false)); });
      if ((d.start || []).length) {
        list.appendChild(el('div', 'chat-list-label', T('Pradėti pokalbį')));
        d.start.forEach(function (c) { list.appendChild(row(c, (c.group ? c.group + ' · ' : '') + T('pradėti pokalbį'), true)); });
      }
      if (!list.childNodes.length) list.appendChild(el('p', 'chat-empty', q ? T('Nieko nerasta.') : T('Pokalbių dar nėra. Suraskite narį paieškoje arba skiltyje „Visi nariai“.')));
      if (!q) setBadge(total);
    }
    list.scrollTop = keep;
  }
  function staffRefresh() {
    if (document.hidden) return;
    var params = { q: q }, request = ++requestNumber;
    params[side === 'all' ? 'all' : 'list'] = 1;
    if (current) params.m = current;
    get(params).then(function (d) {
      if (!acceptReply(request, d)) return;
      renderList(d);
      if (current && d.member) {
        var main = panel.querySelector('.chat-main');
        main.querySelector('.chat-title').textContent = d.member.name;
        main.querySelector('.chat-sub').textContent = d.member.sub;
        main.querySelector('.chat-avatar').textContent = initials(d.member.name);
        main.querySelector('.chat-who').disabled = false;
        main.querySelector('.chat-card').hidden = false;
        renderThread(d.messages, true);
      }
    }).catch(function () {});
  }
  function selectMember(id) {
    id = +id;
    if (cfg.staff) {
      if (!Number.isInteger(id) || id <= 0) return;
      if (id !== current) {
        switchDraft(current, id);
        panel.querySelector('.chat-title').textContent = '…';
        panel.querySelector('.chat-sub').textContent = '';
        panel.querySelector('.chat-main .chat-avatar').textContent = '';
        panel.querySelector('.chat-who').disabled = true;
        panel.querySelector('.chat-card').hidden = true;
      }
      current = id;
      panel.classList.add('has-thread');
      form.querySelector('textarea').disabled = pending.has(id);
      staffRefresh();
      setTimeout(function () { form.querySelector('textarea').focus(); }, 50);
    } else if (memberSel) {
      if (!Array.from(memberSel.options).some(function (o) { return +o.value === id; })) return;
      if (+member !== id) switchDraft(member, id);
      if (+member !== id && anon) panel.querySelector('.chat-ok').hidden = true;
      memberSel.value = id; member = id; updateSendButtons(); memberRefresh();
    }
  }
  var ctxBox = panel.querySelector('.chat-reply-ctx');
  function setReplyCtx(key, label) {
    replyCtx = key || 'general'; replyLabel = label || '';
    if (!ctxBox) return;
    ctxBox.hidden = replyCtx === 'general';
    ctxBox.querySelector('span').textContent = replyCtx === 'general' ? '' : T('Atsakote: {n}',{n:label});
  }
  function publish(id, field) {
    post(cfg.api, { action: 'publish', member_id: current, message_id: id, field: field }).then(function () { lastKey = ''; staffRefresh(); });
  }
  function refresh() { cfg.staff ? staffRefresh() : memberRefresh(); }

  if (cfg.staff) {
    form.querySelector('textarea').disabled = true;
    var t = null;
    search.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { q = search.value.trim(); invalidateThread(); staffRefresh(); }, 250); });
    // Skirtukai: „Pokalbiai“ (su kuo rašyta) ir „Visi nariai“ (pagal grupes - galima pradėti naują pokalbį)
    panel.querySelectorAll('.chat-side-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        side = b.dataset.side;
        invalidateThread();
        panel.querySelectorAll('.chat-side-tabs button').forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        list.scrollTop = 0;
        staffRefresh();
      });
    });
    panel.querySelectorAll('.chat-who, .chat-card').forEach(function (b) { b.addEventListener('click', function () { if (current) openProfile(current); }); });
    // Nuoroda iš laiško „Atsakyti“ (admin/?pokalbis=ID) - iš karto atidaro pokalbį su nariu
    var linked = new URLSearchParams(location.search).get('pokalbis');
    if (linked) { selectMember(linked); open(); }
    ctxBox.querySelector('button').addEventListener('click', function () { setReplyCtx('general'); });
    panel.querySelector('.chat-back').addEventListener('click', function () { panel.classList.remove('has-thread'); });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ta = form.querySelector('textarea'), text = ta.value.trim();
      if (!text || !current || pending.has(current)) return;
      var receiver = current, value = ta.value;
      pending.add(receiver);
      ta.disabled = true;
      var mail = form.querySelector('input[name=email]');
      post(cfg.api, { action: 'reply', member_id: current, body: text, ctx: replyCtx, email: mail && mail.checked ? '1' : '' })
        .then(function (d) {
          if (d.ok) { sent(receiver, value, false); } else { alert(d.error || T('Nepavyko išsiųsti.')); }
        })
        .catch(function () { alert(T('Nepavyko išsiųsti - patikrinkite ryšį.')); })
        .then(function () { pending.delete(receiver); if (receiver === current) { ta.disabled = false; if (isOpen()) ta.focus(); } });
    });
    return;
  }

  // ---------- Narys: siuntimas, anoniminis komentaras, užuomina ----------
  var pendingNotes = new Set();
  function updateSendButtons() {
    form.querySelector('button').disabled = pending.has(+member);
    if (anon) anon.querySelector('button').disabled = pendingNotes.has(+member);
  }
  if (memberSel) memberSel.addEventListener('change', function () { selectMember(this.value); });
  panel.querySelectorAll('.chat-tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      panel.querySelectorAll('.chat-tabs button').forEach(function (x) {
        x.classList.toggle('active', x === b);
        x.setAttribute('aria-selected', x === b ? 'true' : 'false');
      });
      panel.querySelectorAll('.chat-pane').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== b.getAttribute('data-tab'); });
    });
  });
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var ta = form.querySelector('textarea'), text = ta.value.trim();
    if (!text || pending.has(+member)) return;
    var receiver = +member, value = ta.value;
    pending.add(receiver); updateSendButtons();
    post(cfg.send, { member_id: member, body: text, page: location.pathname + location.search })
      .then(function (d) {
        if (d.ok) { sent(receiver, value, false); } else { alert(d.error || T('Nepavyko išsiųsti.')); }
      })
      .catch(function () { alert(T('Nepavyko išsiųsti - patikrinkite ryšį.')); })
      .then(function () { pending.delete(receiver); updateSendButtons(); });
  });
  var anon = panel.querySelector('.chat-anon');
  if (anon) anon.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var ta = anon.querySelector('textarea'), ok = panel.querySelector('.chat-ok');
    if (!ta.value.trim() || pendingNotes.has(+member)) return;
    var receiver = +member, value = ta.value;
    pendingNotes.add(receiver); updateSendButtons();
    post(cfg.api, { action: 'anon', member_id: member, body: ta.value, page: location.pathname + location.search })
      .then(function (d) {
        if (d.ok) { sent(receiver, value, true); ok.hidden = +receiver !== +member; setTimeout(function () { ok.hidden = true; }, 5000); } else { alert(d.error || T('Nepavyko išsiųsti.')); }
      })
      .catch(function () { alert(T('Nepavyko išsiųsti - patikrinkite ryšį.')); })
      .then(function () { pendingNotes.delete(receiver); updateSendButtons(); });
  });

  function hintSeen() {
    if (!cfg.hint) return;
    cfg.hint = false;
    hint.hidden = true;
    post(cfg.api, { action: 'hint' }).catch(function () {});
  }
  // Užuomina po prisijungimo: pirmuose 3 puslapiuose, kol nepaspausta × ar neatidarytas pokalbis
  var views = 0;
  // Pasirenkant testą ar kopijuojant banko rekvizitus neturi būti uždengti veiksmai.
  var showHint = cfg.hint && !document.querySelector('.learn-home, .bill-family, .dl-page #dl');
  if (showHint) {
    try { views = +(sessionStorage.getItem('chatHint') || 0); sessionStorage.setItem('chatHint', String(views + 1)); } catch (e) {}
  }
  if (showHint && views < 3) {
    setTimeout(function () { if (!isOpen()) hint.hidden = false; }, 1500);
    setTimeout(function () { hint.hidden = true; }, 15000);
  }
  hint.querySelector('.chat-hint-x').addEventListener('click', hintSeen);
  // Nuoroda iš laiško „Treneris atsakė“ (paskyra.php?pokalbis=ID) - nariui iš karto atidaro pokalbį
  if (!cfg.staff) {
    var mLinked = new URLSearchParams(location.search).get('pokalbis');
    if (mLinked) { selectMember(mLinked); open(); }
  }
})();
