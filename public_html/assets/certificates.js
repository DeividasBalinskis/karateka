// PSD v1: read only the RGB composite (raw or PackBits), never layers or embedded scripts.
// https://www.adobe.com/devnet-apps/photoshop/fileformatashtml/ — Image data section.
(() => {
  'use strict';
  const form=document.querySelector('#certForm'), sample=document.querySelector('#sample');
  const file=document.querySelector('#artFile'), save=form.querySelector('button[type=submit]');
  const state=document.querySelector('#certState'), print=document.querySelector('#certPrint');
  const img=sample.querySelector('img'), rule=document.createElement('style');
  const check=ok=>{ if (!ok) throw Error('format'); };
  document.head.appendChild(rule);
  let replacement=null, changed=false, current=0;
  function geometry(w,h) {
    check(w*h<=16000000 && Math.min(w,h)>=600 && Math.abs(Math.max(w,h)/Math.min(w,h)-Math.SQRT2)<.04);
  }
  async function psd(file) {
    const bytes=async (pos,n)=>{
      check(n>0 && pos+n<=file.size);
      return new DataView(await file.slice(pos,pos+n).arrayBuffer());
    };
    const h=await bytes(0,26);
    check(h.getUint32(0)===0x38425053 && h.getUint16(4)===1 && h.getUint16(22)===8 && h.getUint16(24)===3);
    const channels=h.getUint16(12), height=h.getUint32(14), width=h.getUint32(18);
    geometry(width,height);
    check(channels===3);
    let at=26;
    for(let i=0;i<3;i++) at+=4+(await bytes(at,4)).getUint32(0);
    const kind=(await bytes(at,2)).getUint16(0); at+=2;
    check(kind<2);
    const lengths=kind ? await bytes(at,2*channels*height) : null;
    if(lengths) at+=lengths.byteLength;
    const canvas=document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    const ctx=canvas.getContext('2d'), pix=ctx.createImageData(width,height);
    pix.data.fill(255);
    let total=0;
    for(let i=0;i<height*3;i++) total+=kind ? lengths.getUint16(i*2) : width;
    check(total<=width*height*6);
    const data=await bytes(at,total);
    let p=0;
    for(let c=0;c<3;c++) for(let y=0;y<height;y++) {
      const end=p+(kind ? lengths.getUint16(2*(c*height+y)) : width);
      let x=0;
      const put=v=>{ check(x<width); pix.data[4*(width*y+x++)+c]=v; };
      while(p<end) {
        if(!kind) { put(data.getUint8(p++)); continue; }
        const count=data.getInt8(p++);
        if(count>=0) for(let j=0;j<=count;j++) put(data.getUint8(p++));
        else if(count!==-128) {
          const value=data.getUint8(p++);
          for(let j=count;j<=0;j++) put(value);
        }
      }
      check(x===width && p===end);
    }
    ctx.putImageData(pix,0,0);
    return canvas;
  }
  async function convert(source) {
    check(source && source.size<=180000000);
    const image=/\.psd$/i.test(source.name) ? await psd(source) : await createImageBitmap(source);
    geometry(image.width,image.height);
    const canvas=document.createElement('canvas'), scale=Math.min(1,3508/Math.max(image.width,image.height));
    canvas.width=Math.round(image.width*scale); canvas.height=Math.round(image.height*scale);
    const c=canvas.getContext('2d');
    c.fillStyle='white'; c.fillRect(0,0,canvas.width,canvas.height); c.drawImage(image,0,0,canvas.width,canvas.height);
    if(image.close) image.close();
    for(const q of [.97,.92,.85]) {
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',q));
      if(blob && blob.size<=3000000) return blob;
    }
    throw Error('size');
  }
  function layout(page) {
    for(const el of page.querySelectorAll('span')) {
      const k=el.dataset.field;
      const read=f=>Number(form.elements[k+'_'+f].value);
      if(k==='sign') el.textContent=form.elements.signer.value;
      el.style.left=read('x')+'%'; el.style.top=read('y')+'%';
      el.style.fontSize=read('size')+'cqw';
      el.style.width='max-content'; el.style.maxWidth='none';
      const width=page.clientWidth, height=page.clientHeight;
      const scale=width && height ? Math.min(1,
          2*Math.min(read('x'),100-read('x'))*width/(100*Math.max(el.scrollWidth,1)),
          2*Math.min(read('y'),100-read('y'))*height/(100*Math.max(el.scrollHeight,1))) : 1;
      el.style.transform='translate(-50%,-50%) scale('+scale+')';
    }
  }
  function dirty() {
    changed=true;
    if(print) print.disabled=true;
    state.textContent=form.dataset.changed;
    layout(sample);
  }
  form.addEventListener('input',dirty);
  // Start at the current position, so picking up one end of a word never makes it jump.
  let drag=null;
  sample.addEventListener('pointerdown',e=>{
    const field=e.target.dataset.field;
    if(!field || !e.isPrimary || e.button!==0) return;
    const x=form.elements[field+'_x'], y=form.elements[field+'_y'];
    drag={id:e.pointerId,x,y,left:+x.value,top:+y.value,sx:e.clientX,sy:e.clientY};
    e.target.setPointerCapture(e.pointerId);
  });
  sample.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId) return;
    const {width,height}=sample.getBoundingClientRect();
    const pct=v=>Math.min(99,Math.max(1,v)).toFixed(1);
    drag.x.value=pct(drag.left+(e.clientX-drag.sx)*100/width);
    drag.y.value=pct(drag.top+(e.clientY-drag.sy)*100/height);
    dirty();
  });
  sample.addEventListener('lostpointercapture',e=>{ if(drag && drag.id===e.pointerId) drag=null; });
  if(window.ResizeObserver) {
    const observer=new ResizeObserver(entries=>entries.forEach(entry=>layout(entry.target)));
    observer.observe(sample);
    document.querySelectorAll('.cert-roll .cert-page').forEach(page=>observer.observe(page));
  }
  file.addEventListener('change',async()=>{
    const token=++current;
    dirty(); save.disabled=true;
    try {
      const blob=await convert(file.files[0]);
      if(token!==current) return;
      replacement=blob;
      if(img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
      img.src=URL.createObjectURL(blob); img.hidden=false;
      await img.decode(); layout(sample);
      if(token===current) save.disabled=false;
    } catch(e) { if(token===current) state.textContent=form.dataset.bad; }
  });
  form.addEventListener('submit',e=>{ if(save.disabled) e.preventDefault(); });
  form.addEventListener('formdata',e=>{ if(replacement) e.formData.set('art',replacement,'print.jpg'); });
  const pages=Array.from(document.querySelectorAll('.cert-roll .cert-page'));
  layout(sample);
  if(!img.hidden) {
    Promise.all([img.decode(),document.fonts.ready,...pages.map(p=>p.querySelector('img').decode())]).then(()=>{
      if(current) return;
      save.disabled=false;
      const landscape=img.naturalWidth>img.naturalHeight;
      rule.textContent='@media print { @page {size:A4 '+(landscape?'landscape':'portrait')+'; margin:0} }';
      for(const page of pages) { page.classList.toggle('landscape',landscape); layout(page); }
      if(print && !changed) print.disabled=false;
    }).catch(()=>{if(!current) state.textContent=form.dataset.reload;});
  }
  if(print) {
    const roll=document.querySelector('.cert-roll'), parent=roll.parentNode;
    function prepare() {
      if(changed || print.disabled || document.body.classList.contains('cert-print')) return;
      document.body.appendChild(roll);
      document.body.classList.add('cert-print');
    }
    function restore() {
      document.body.classList.remove('cert-print');
      parent.insertBefore(roll,print);
    }
    window.addEventListener('beforeprint',prepare);
    window.addEventListener('afterprint',restore);
    print.addEventListener('click',()=>{
      if(changed || print.disabled) return;
      prepare();
      try { window.print(); } catch(e) { restore(); throw e; }
    });
  }
})();
