(() => {
  const page = document.querySelector('.ir');
  if (!page || !window.fetch) return;
  const $ = sel => page.querySelector(sel);
  page.classList.add('ir-js');
  const group = $('#ir-group'), filter = $('#ir-filter');
  const cards = [...page.querySelectorAll('article[data-first]')];
  function display() {
    if (!filter) return;
    let visible=0, mine=0;
    for (const card of cards) {
      const own = card.querySelector('[name=liked]').checked, other = Number(card.dataset.votes)>0;
      const note = card.querySelector('textarea').value.trim();
      const ok = {'':true, mine:own, both:own && other, other, notes:note || Number(card.dataset.notes)>0,
        first:card.dataset.first==='1', quick:card.dataset.quick==='1'};
      const topic = card.closest('section').dataset.group;
      card.hidden = (group.value!=='' && group.value!==topic) || !ok[filter.value];
      if (!card.hidden) visible++;
      if (own) mine++;
    }
    page.querySelectorAll('section').forEach(section=>{section.hidden=!section.querySelector('article:not([hidden])')});
    $('#ir-total').textContent = '♥ '+mine+' / '+cards.length+(visible===cards.length?'':' · '+visible+' ↓');
    $('#ir-empty').hidden=visible>0;
  }
  if (filter) {
    $('.ir-options').hidden=false;
    for (const control of [filter,group]) control.addEventListener('change',display);
    $('#ir-txt').onclick=()=>{
      const lines=['Karateka · '+new Date().toLocaleDateString('lt-LT')];
      for(const c of cards.filter(c=>!c.hidden)){
        const note=c.querySelector('textarea').value.trim(), own=c.querySelector('[name=liked]').checked;
        const others=[...c.querySelectorAll('.ir-others div')].map(el=>el.innerText);
        if (!own&&!note&&!others.length) continue;
        lines.push('',(own?'[x] ':'[ ] ')+c.querySelector('h3').innerText,c.querySelector('p').innerText,note,...others);
      }
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
      a.download='Karateka-idejos.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    };
    display();
  }
  const dirty=new Set();
  for(const form of page.querySelectorAll('.ir-form')) {
    const status=form.querySelector('small'), btn=form.querySelector('button');
    let busy=false, again=false, timer;
    function change() {
      dirty.add(form);
      status.textContent=page.dataset.dirty;
    }
    async function save(){
      clearTimeout(timer);
      if(busy){again=true;return}
      busy=true;again=false;
      const data=new FormData(form);data.set('ajax','1');
      status.textContent='…';delete status.dataset.bad;
      try{
        const r=await fetch(form.action,{method:'POST',body:data,credentials:'same-origin',redirect:'error'});
        if(!r.ok)throw Error(String(r.status));
        const json=await r.json();
        if(!json.saved)throw Error();
        form.elements.revision.value=json.revision;
        if(data.get('note')===form.elements.note.value&&!!data.get('liked')===form.elements.liked.checked){
          dirty.delete(form);status.textContent=page.dataset.ok;btn.classList.remove('ir-retry');
          if(!form.elements.note.matches(':focus'))display();
        }else again=true;
      }catch(e){
        dirty.add(form);again=false;status.textContent=e.message==='409'?page.dataset.conflict:page.dataset.error;
        status.dataset.bad='';btn.classList.add('ir-retry');
      }finally{busy=false;if(again)save()}
    }
    form.elements.liked.onchange=()=>{change();save()};
    form.elements.note.oninput=()=>{change();clearTimeout(timer);timer=setTimeout(save,1000)};
    form.onsubmit=e=>{e.preventDefault();save()};
  }
  window.addEventListener('beforeunload',event=>{if(dirty.size){event.preventDefault();event.returnValue=''}});
})();
