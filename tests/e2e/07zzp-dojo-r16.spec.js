// Tikras naršyklės grotuvas, be paskyros, DB įrašų ir privačių piešinių.
const { test, expect } = require('@playwright/test');
const { BASE_URL } = require('./helpers');

test('Dojo · K25 spyrio atrama, K06 sulenktos rankos, K37 veidas ir delnai, K24 spalva', async ({ page }) => {
  const stage = new URL('r16-kadrai.html', BASE_URL).href;
  await page.route(stage, r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
  await page.goto(stage);
  for (const id of ['living','cels','k25']) await page.addScriptTag({ url: '/assets/game-' + id + '.js' });
  const result = await page.evaluate(async () => {
    const root = '/img/zaidimas/ink-shadow/', D = window.KaratekaK25, C = window.KaratekaCels;
    const c = document.createElement('canvas');
    c.width = 848; c.height = 512;
    const g = c.getContext('2d', { willReadFrequently: true });
    const pixels = () => g.getImageData(0, 0, c.width, c.height).data;
    const kick = [];
    if (!await D.preload(root + 'actions/')) throw Error('K25');
    for (const phase of [0,.05,.1,.15,.2,.25,.3,.35,.4,.5,.6,.7,.8,.9,1]) {
      g.clearRect(0, 0, c.width, c.height);
      if (!D.draw(g, {base: root+'actions/', x:424, y:459, size:760, time:8+phase, phase, state:'fight', action:'kick'})) throw Error('K25 draw');
      const data = pixels();
      let sum = 0, feet = 0;
      for (let y = 400; y <= 410; y++) {
        let w = 0;
        for (let x = 561; x > 430; x--) {
          if (data[4 * (y * 848 + x) + 3] > 120) w++;
          else if (w) break;
        }
        sum += w;
      }
      for (let x = 470; x < 523; x++) if (data[4*(455*848+x)+3] > 120) feet++;
      kick.push([phase, Math.round(sum/11), feet]);
    }
    D.release();
    if (!await C.load('K06', root + 'actions/cels/', root + 'assets/')) throw Error(C.error('K06'));
    const arms = [];
    for (const [seq,phase] of [['rest',0], ['kick',.08], ['punch',.4]]) {
      g.clearRect(0, 0, c.width, c.height);
      const name = C.draw(g,{nr:'K06',seq,phase:()=>phase,time:9,t0:8,k:1,facing:1,reduced:true});
      const data = pixels(), parts = [];
      for (const [l,r] of [[130,330],[478,709]]) {
        let area = 0, top = 305, bottom = 136, far = 0;
        for (let y=136;y<305;y++) for (let x=l;x<r;x++) {
          const i = 4*(y*848+x);
          if (data[i+3] > 120 && data[i] > 60 && data[i+1] > data[i+2]+45 && data[i+1] > data[i]-10) {
            area++; top = Math.min(top,y); bottom = Math.max(bottom,y); far = Math.max(far,x);
          }
        }
        parts.push({ area, top, bottom, far });
      }
      arms.push([name,...parts]);
    }
    // Ar tarp spyrio pasiruošimo pozų siluetas nepasikeičia vienu šuoliu?
    const shifts = [];
    let last;
    for (const phase of [.077,.10,.118]) {
      g.clearRect(0,0,c.width,c.height);
      const frame = C.draw(g,{ nr:'K06', seq:'kick', phase:()=>phase, time:9, t0:8, k:1, facing:1, reduced:true });
      const data=pixels();
      if (last) {
        let both=0, either=0;
        for (let i=3;i<data.length;i+=4) {
          const a=last[i]>120, b=data[i]>120;
          if (a&&b) both++;
          if (a||b) either++;
        }
        shifts.push([frame,both/either]);
      }
      last=data;
    }
    C.release('K06');
    const palms = [];
    if (!await C.load('K37', root + 'actions/cels/', root + 'assets/')) throw Error(C.error('K37'));
    for (const facing of [1,-1]) {
      g.clearRect(0,0,c.width,c.height);
      const frame = C.draw(g,{ nr:'K37', seq:'rest', phase:()=>0, time:9, t0:8, k:1, facing, reduced:true });
      const data=pixels();
      let fingers=0, chin=0;
      for (let y=148; y<228; y++) for (let x=420; x<546; x++) {
        const offset=4*(y*848+(facing===1?x:823-x));
        const [r,g,b,a]=data.subarray(offset,offset+4);
        if (x>=506 && y>=189 && a>130 && Math.min(r,g,b)>154) fingers++;
        if (x<477 && y<=191 && a>130 && g-r>45 && b-r>41) chin++;
      }
      palms.push({frame,fingers,chin});
    }
    C.release('K37');
    const coat = [], seams = [];
    if (!await C.load('K24', root + 'actions/cels/', root + 'assets/')) throw Error(C.error('K24'));
    for (const [seq,phase] of [['rest',0],['punch',.4],['kick',.4]]) {
      g.clearRect(0,0,c.width,c.height);
      const frame = C.draw(g,{ nr:'K24', seq, phase:()=>phase, time:9, t0:8, k:1, facing:1, reduced:true });
      const data=pixels();
      let amber=0, cyan=0;
      for (let i=0; i<data.length; i+=4) {
        if (data[i+3]<145) continue;
        const r=data[i], g=data[i+1], b=data[i+2];
        if (r>g+36 && g>b+9) amber++;
        if (b>r+42 && g>r+38) cyan++;
      }
      coat.push({frame,amber,cyan});
    }
    for (const phase of [.025,.055,.08,.107]) {
      g.clearRect(0,0,c.width,c.height);
      const frame = C.draw(g,{ nr:'K24', seq:'kick', phase:()=>phase, time:9, t0:8, k:1, facing:1, reduced:true });
      const data=pixels();
      let gaps=0;
      for (let y=330; y<388; y++) for (let x=462; x<485; x++) {
        if (data[4*(y*848+x)+3]<120) gaps++;
      }
      seams.push({frame,gaps});
    }
    C.release('K24');
    return {kick,arms,shifts,palms,coat,seams};
  });

  // Audinys ties blauzda stovint yra 37 px. Senąja versija jis staiga platėjo iki 62 px.
  const [ , width, sole ] = result.kick[0];
  expect(width).toBeGreaterThan(30);
  expect(width).toBeLessThan(45);
  expect(sole).toBeGreaterThan(42);
  for (const [phase, w, planted] of result.kick) {
    expect(Math.abs(w-width), 'Blauzda ties ' + phase).toBeLessThanOrEqual(7);
    expect(Math.abs(planted-sole), 'Pėda ties ' + phase).toBeLessThanOrEqual(2);
  }

  // Gynyboje abu žali ašmenys nusileidžia kūno išorėje. Senoji ranka kirto krūtinę.
  const [guard, lift, strike] = result.arms;
  expect([guard[0],lift[0],strike[0]]).toEqual(['s0','b3','s3']);
  for (const [, left, right] of [guard,lift]) {
    for (const blade of [left,right]) {
      expect(blade.area).toBeGreaterThan(135);
      expect(blade.bottom).toBeGreaterThan(254);
      expect(blade.bottom-blade.top).toBeGreaterThan(35);
    }
  }
  expect(strike[1].area).toBeGreaterThan(180);
  expect(strike[2].far).toBeGreaterThan(575);
  expect(strike[2].bottom-strike[2].top).toBeLessThan(28);

  // Prieš pataisą b4 → k1 sutapdavo tik 38 procentai silueto.
  expect(result.shifts.map(([frame]) => frame)).toEqual(['b4','k1']);
  for (const [frame, overlap] of result.shifts) expect(overlap, frame).toBeGreaterThan(.42);

  // Abiejose kovos pusėse atviro delno pirštai siekia toliau nei senas kumštis.
  for (const pose of result.palms) {
    expect(pose.frame).toBe('s0');
    expect(pose.fingers).toBeGreaterThan(80);
    expect(pose.chin).toBeLessThan(8);
  }

  // Varinės sruogos ir diržas neturi vėl pažydruoti per smūgį.
  expect(result.coat.map(p => p.frame)).toEqual(['s0','s3','k5']);
  for (const pose of result.coat) {
    expect(pose.amber).toBeGreaterThan(1500);
    expect(pose.cyan).toBeLessThan(40);
  }
  // Prieš pakeliant koją tarp balto kimono krašto ir kelio neturi atsiverti tarpas.
  expect(result.seams.map(p => p.frame)).toEqual(['b1','b2','b3','b4']);
  for (const pose of result.seams) expect(pose.gaps, pose.frame).toBe(0);
});
