// Build the Dojo's scenery detail settings into the shipped PNGs once.
// Run node tools/zaidimo-stilius/dojo-depth.cjs with the tests' Playwright
// and Chromium installed. Use CHROME_PATH for an installed browser.
// Rebuild from the registered r44 planes, never from an already filtered frame.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(require.resolve('playwright', { paths: [path.resolve(__dirname, '../../tests')] }));
const root = path.resolve(__dirname, '../../public_html/img/zaidimas/spirits');
const sizes = { rooms: [1200,400], phone: [320,640], battle: [448,448], thumb: [300,100] };

// Each layer is [detail 0–100, feather radius, outline]. Paint back to front.
// Outlines use the 705 x 235 panorama or the independently drawn 215 x 430
// portrait. Battle view is a square crop of the panorama, without the cabin.
const layouts = {
  '01': {
    crop: .29,
    wide: [
      [41, 0], // sky, mountain and distant wooded islands
      [32, 6, 'M-25 104L170 96L290 111L494 94H568V134H-25Z'],
      [51, 4, 'M-25 132L559 130V260H-25Z'],
      [60, 5, 'M-25 -25H330L216 33L150 40L63 70L-25 87Z M490 18L588 -25H735V128L572 97Z'],
      [54, 4, 'M-25 157L165 260H-25Z M460 260L735 155V260Z'],
      [66, 3, 'M357 189L381 178H701V195H358Z'],
      [65, 3, 'M526 73L626 48L735 60V187H555V103Z'],
      [78, 4, 'M570 99H695V180H570Z']
    ],
    phone: [
      [47, 0], [32, 6, 'M-25 158H133V224H-25Z'],
      [53, 5, 'M-25 223H153V455H-25Z'],
      [56, 6, 'M81 168L147 103L237 66V224L159 165Z M-25 382L237 243V455H-25Z'],
      [68, 3, 'M7 245H237V261H7Z M94 188L161 157L237 143V249H112V201Z'],
      [78, 2, 'M118 201H204V245H118Z']
    ]
  },
  '03': {
    crop: .275,
    wide: [
      [47, 0], // keep the snow ridges above quieter bands of spruce
      [33, 6, 'M-25 65L111 90L212 103L351 101L514 118L619 84V165H-25Z'],
      [49, 5, 'M-25 55L75 103L191 126L280 166L271 184H-25Z'],
      [53, 4, 'M241 151L541 142V260H214L248 183L289 161Z'],
      [59, 5, 'M-25 -25L45 25L75 130L-25 144Z M-25 145L213 195L281 260H-25Z M383 260L453 188L668 172L650 52L735 -25V260Z'],
      [66, 3, 'M537 152L614 35L735 127V186H548Z'],
      [78, 3, 'M573 125L625 92L678 132V181H568Z']
    ],
    phone: [
      [49, 0], [37, 5, 'M-25 136L117 156V231H-25Z'],
      [52, 4, 'M-25 233L101 225V265H-25Z'],
      [55, 6, 'M-25 266L176 235L178 152L237 80V455H-25Z'],
      [65, 3, 'M5 267L76 259H237V279H5Z M97 242L155 160L237 232V263H97Z'],
      [78, 3, 'M124 213L160 186L197 221V259H121Z']
    ]
  },
  '05': {
    crop: .242,
    wide: [
      [47, 0],
      [31, 5, 'M-25 91L200 108L388 106L580 126L610 190H-25Z'],
      [42, 4, 'M-25 145L173 162L264 179L437 147L586 148V195H-25Z'],
      [59, 3, 'M314 115L346 83L380 64L394 118L355 142Z'], // distant shrine
      [51, 4, 'M-25 91L46 79L97 102L58 141L-25 127Z M194 136L253 117L302 139L254 165Z'],
      [46, 5, 'M-25 175L116 169L297 201V260H-25Z M520 72L557 -25H735V113Z'],
      [58, 4, 'M291 179L316 174H735V260H291Z'],
      [66, 2, 'M550 77L604 61L665 16L735 18V185H583V109Z'],
      [79, 3, 'M594 113H735V183H594Z M653 44H701V101H653Z']
    ],
    phone: [
      [48, 0], [34, 5, 'M-25 182H134V245H-25Z'],
      [55, 3, 'M36 217L67 190L86 221Z'],
      [47, 5, 'M-25 245H237V455H-25Z M76 161L147 96L237 52V168Z'],
      [63, 3, 'M-25 249H237V260H-25Z M94 171L168 121H237V250H117V194Z'],
      [77, 3, 'M125 196H210V248H125Z M174 143H205V192H174Z']
    ]
  },
  '06': {
    crop: .24,
    wide: [
      [47, 0],
      [34, 5, 'M-25 60L200 105L354 105L504 61L581 42V141H-25Z'],
      [53, 4, 'M-25 133H596V260H-25Z'],
      [60, 3, 'M245 136L284 96L347 131L340 143Z M477 130L500 58L543 65L524 132Z'],
      [55, 6, 'M-25 139L100 175L269 260H-25Z M477 260L560 160L526 56L624 -25H735V260Z'],
      [65, 3, 'M52 185L332 165L552 165L567 116L617 64L735 48V178L261 195Z'],
      [77, 4, 'M588 112L668 82L702 118V169H587Z']
    ],
    phone: [
      [48, 0], [34, 4, 'M-25 174L115 182V227H-25Z'],
      [54, 5, 'M-25 228H99V273H-25Z M77 176L125 109L237 26V288H104Z'],
      [51, 5, 'M-25 263H237V455H-25Z'],
      [64, 3, 'M7 259L85 252L93 195L146 144L237 117V276H8Z'],
      [76, 3, 'M113 209L166 183L200 211V253H105Z']
    ]
  },
  '10': {
    crop: .29,
    wide: [
      [52, 0], // preserve stars and distinct edges in the cloud wash
      [32, 6, 'M-25 101L230 134L333 119L521 120L611 98V203H-25Z'],
      [57, 3, 'M300 118L341 88L374 135Z'],
      [58, 6, 'M-25 -25H258L198 85L140 137L197 182L285 260H-25Z M275 260L359 203L735 165V260Z'],
      [67, 3, 'M177 171H538L545 114L518 93L635 25L735 65V183H177Z'],
      [78, 4, 'M555 106H694V171H555Z']
    ],
    phone: [
      [56, 0], [35, 7, 'M-25 150L115 180V319H-25Z'],
      [50, 5, 'M-25 314L237 239V455H-25Z'],
      [66, 3, 'M2 246H114V212L95 195L165 150L237 190V258H2Z'],
      [78, 3, 'M117 200H208V245H117Z']
    ]
  }
};

// Apply the same two frequency bands as the studio's scenery slider. Only
// the mask varies. The fighter, labels and hit areas never pass through it.
async function render({ src, view, size: [w,h], layout }) {
  const img = new Image();
  img.src = src;
  await img.decode();
  if (img.width !== w || img.height !== h) throw Error('Unexpected artwork size');
  function canvas(width, height) {
    const el = document.createElement('canvas');
    el.width = width;
    el.height = height;
    return el.getContext('2d', { alpha: false, willReadFrequently: true });
  }
  const main = canvas(w,h), depth = canvas(w,h);
  const phone = view === 'phone', duel = view === 'battle';
  const scale = phone ? w / 215 : h / 235;
  const offset = duel ? layout.crop * 3 * w : 0;
  // Extend the mask past the crop, including all four corners.
  for (const [level, feather, outline] of phone ? layout.phone : layout.wide) {
    const gray = Math.round(level * 2.55);
    depth.fillStyle = 'rgb(' + gray + ',' + gray + ',' + gray + ')';
    if (!outline) { depth.fillRect(0,0,w,h); continue; }
    depth.save();
    depth.setTransform(scale,0,0,scale,-offset,0);
    depth.filter = 'blur(' + (feather * scale) + 'px)';
    depth.fill(new Path2D(outline));
    depth.restore();
  }
  main.drawImage(img,0,0);
  const frame = main.getImageData(0,0,w,h), original = frame.data;
  const levels = depth.getImageData(0,0,w,h).data;
  function band(size) {
    const step = Math.max(1.25, size * (phone ? .62 : h/400));
    const sw = Math.round(w / step), sh = Math.round(h / step);
    const small = canvas(sw,sh);
    small.imageSmoothingQuality = 'high';
    small.drawImage(img,0,0,sw,sh);
    main.drawImage(small.canvas,0,0,w,h);
    return main.getImageData(0,0,w,h).data;
  }
  const near = band(6), far = band(15);
  for (let i=0; i<original.length; i+=4) {
    // Let broad architecture edges survive. Feather the threshold to keep
    // individual grass and water pixels from popping back into the image.
    const contrast = Math.abs(.3*(original[i]-near[i]) + .6*(original[i+1]-near[i+1]) + .1*(original[i+2]-near[i+2]));
    const protect = Math.min(1, Math.max(0, (contrast-27)/26));
    const mix = (1-levels[i]/255) * (1-.36*protect);
    for(let k=i; k<i+3; k++) original[k] += mix * (.55*near[k] + .45*far[k] - original[k]);
  }
  main.putImageData(frame,0,0);
  return main.canvas.toDataURL('image/png').split(',')[1];
}

async function build() {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH, headless: true});
  try {
    const page = await browser.newPage();
    for (const [view,size] of Object.entries(sizes)) {
      const from = path.join(root,'r44',view), to = path.join(root,'r46',view);
      fs.mkdirSync(to,{recursive:true});
      const files = fs.readdirSync(from).filter(n => n.endsWith('.png')).sort();
      if (files.map(name=>name.slice(0,2)).join() !== Object.keys(layouts).sort().join()) throw Error('Check active locations');
      for (const name of files) {
        const layout = layouts[name.slice(0,2)];
        const src = 'data:image/png;base64,' + fs.readFileSync(path.join(from,name)).toString('base64');
        const result = await page.evaluate(render,{src,view,size,layout});
        fs.writeFileSync(path.join(to,name),Buffer.from(result,'base64'));
      }
      console.log(view, files.length, size);
    }
  } finally { await browser.close(); }
}

if (require.main === module) build().catch(e=>{ console.error(e); process.exitCode = 1; });
module.exports = { layouts, render };
