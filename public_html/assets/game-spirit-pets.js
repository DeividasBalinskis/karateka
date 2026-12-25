// Tiny companions. A cell is a painted pixel. O/o is a blinking eye pair.
// A single sheet per species supplies cards, the home, rest and battle.
(function(A){
'use strict';
const designs={
 foxcub: ['aff9767 bd05d4f cfff3d4 dffdc92 ef77765', `
......#.....#
.....#a#...#a#
.....#cb###bc#
..##.#aaaaaaa#
.#cc##aadaaaa#
#ccc#aaOaaaOa#
#aaa#caoacaoc#
.aba#bccc#ccc#
.#ba##bccccb#
..#aabbbccab#
...##abccab#
.....#b##b#
......#..#`],
 bunny: ['ae2c9f3 bbb8ad7 cfff5e3 df693b7 effb5ce', `
...##...##
..#cc#.#cc#
..#ce#.#ec#
..#ce#.#ec#
..#cc###cc#
..#cccccccc#
.#cccccccccc#
.#ccOccccOcc#
.#ceoccccoec#
..#cccddccc#
.##aacccca#
#ca#cc#cc#
.##accccaa#
...#cc##cc#
....##..##`],
 turtle: ['a86d8ac b40827e cfff3c9 d4eaa93 ebedf86', `
....###...
..##eee##..###
.#ebdddbb##aaa#
#dbdddbdbaaaOaa#
#dbbbdbbbaaaoaa#
#ddbdddbbaccccc#
.#cccccccbcccc#
..#bbccacba###
..#aa####aa#
...##....##`],
 pandacub: ['a4c4269 b766b92 cfff6e2 df89baa e9fdaac', `
..##....##
.#ab#..#ba#
.#ac####ca#
..#cccccc#
.#cbaaccbac#
.#caOccaOac#
.#daoccaoad#
..#ccc##cc#
...#ccccb#..#
..#aaccaa###e#
..#abccbab#e#
...#a##aa##e#
....#..##..#`],
 dragonling: ['a99e0bd b428a8d cfff2b7 d62bcae eff9789', `
....#.....#
....#c#..#c#
.#..#ac##ca#
.a###aaaaaa#
.#dd#aaaada#
#adb#aaaOaa##
#bb#baaaoaaa#
.##dbadacc##c#
..##bbaccccc#
.#a#bdacc###
.#ddbaaac#
..##bacaab#
....#a##a#
.....#..#`],
 axolotl: ['af7afc9 bda6597 cffefda df783a0 eb589df', `
.#..........#
#.##......##.#
#db#..##..#bd#
.#ba##cc##ab#
#d#aaaaaaac#d#
#b#aOaaaaOa#b#
.#baoaaaaoab#
#dcdaa##aadc#
.#b#cccccc#b#
..#e#baaa##
...#eaacaa#
....##a##a#
......#..#`],
 phoenix: ['afa8a52 bd54c54 cfff4b7 dffd569 ee05164', `
......#..#
.....#c##d#
......#dda#
.#...#aaab#
.#d##daaOaa#
#aca#aaaoa##
#ada#badccdd#
.#ab#baccc##
..##baaccb#
...#ebabb#
..#ada##e#
.#dca#..#
..#a#
...#`],
 squirrel: ['adf814f b984560 cfff2ca dffbf78 ed95744', `
..###....#...#
.#ddd#..#a###a#
#daabd#.#aaaab#
#ab##b##aaadaaa#
#ab#.##aOaaaOaa#
#da#..#aoacaoaa#
.#da#.#ccc#ccc#
.#dda##aaccca#
..#aaa#ba###a#
...##a#caaddb#
.....#abadddb#
.....#bb#bb##
......##.##`],
 hedgehog: ['aa96374 b5f4061 cfff1cb df2ab76 e95c782', `
.......##.#
......#ee#e#
...#..#a##a#
..#a###daaa##
##dbabaababb#
.#aabaacccacc#
#abbabccccccc#
.ababbcdOccc##
#aababccoccc#
.##baaccccd#
...#dd###dd#
....##...##`],
 tanuki: ['a776888 b504564 cfff4df da298b1 efbab7a', `
....##....##
...#ca####ac#
...#addddddb#
...#dcacccdd#
..#dbbbbbbbbd#
..#abObbbbOba#
#..#aobccboa#
#a##ccc##ccc#
#cc#baaccca#
.#aabbbcccab#
..###b#ccc#b#
.....#b###b#
......#...#`],
 bat: ['a635992 b3e365d cffefd9 d9e8ede efda9c9', `
.....#....#
.....##..##
.#...#e##e#...#
#b#..#aaaa#..#b#
#ad##aaccca##da#
#aad#aOccOa#daa#
#bbdaboccobadbb#
#..#bbccccbb#..#
....##bceb##
......#bb#
.......##`],
 octopus: ['af5a4aa bc05380 cfff4cd dd96a95 effccac', `
.....####
...##eeea##
..#ceaaaaaa#
..#eaaaaaaa#
..#aOaaaaOa#
..#aoaaaaoa#
..#edaccaade#
...#aaeeaa##
.##bdddddbb##
#ac#da##ad#ca#
#dd#ac##ca#dd#
.##.##..##.##`],
 kitten: ['a7476b8 b464076 cfff1d2 dffb0ac efe7162 ffed467', `
....#.......#...
....##.....##...
....#d#####d#...
....#daaaaad#...
.#..#aacaaca#...
#f#.#baaaaab#...
#fe##aOacaOa#...
#ee##cocccoc#...
.#b#bdcc#ccd#...
.#bb#bccccc#....
..#bbbaaaaab#...
...#bbccacbb#...
....#cc#b#cc#...
.....##...##....`],
 crab: ['aff7869 bec4957 cc52d52 dffb689 effdb97', `
..#..........#..
.#d#........#d#.
#da#........#ad#
#da#.#dcdd#.#ad#
#aa##daaaad##aa#
.#b#adaaaaad#b#.
..#aaOaaaaOaa#..
..#aaoaddaoad#..
.##abaabbaaab##.
#a#badaddeaab#a#
.#.##beeeeb##.#.
..#a#cccccc#a#..
...#.######.#...`],
 clouddragon: ['a69c7e2 b548cce cfff8df d97f1dd e9b78c8 fffd781', `
.....#.....#....
.....##....##...
....#cf#..#cf#..
..#.#cf###cf#...
.#e##ddcccaaa#..
.#cebacaacaaa#..
..#ebaaaOaaaab#.
..#dcaaaoacc#cc#
...#baaddcccccc#
....##bbccc####.
.#..##bac##.....
#d##debac#......
#a##bdbac#......
.#aaabcc#.......
..#######.......`],
 owlet: ['aa886bd b65538c cfff7e2 ddfd4f1 ef7b862 fffd46e', `
..#........#..
..#b#....#b#..
..#aa####aa#..
.#aadddadaaa#.
.#dcccadcccd#.
.#ccOcccOccc#.
.#dcocecoccd#.
.##ddcccddd##.
#a#bccddccb#a#
#b#adcccdda#b#
.#a#ddcddd#a#.
..##bbbbb##...
....#e##e#....
.....#..#.....`],
 jellyfish: ['af8addf bba90ea c9ce0fa dfad8eb efff5fa f7c91d4', `
.............#..
.....####...#c#.
...##eddd##..#..
..#eeedaaaa#....
.#eeaaaaaaab#...
.#eaaaaaaaab#...
.#aaOaaaaaOb#...
.#abobbabbob#...
.#abcbccccbb#...
.##cc##cc##c#...
..#c#.#bc#.#c#..
.#c#..#c#..#f#..
..#..#f#....#...
......#.........`],
 puppy: ['af8c476 bcc7868 cfff0c9 da5dc68 e62ac66 fffad9b', `
......##....##..
.....#dd#..#d#..
......#de##e#...
.......##e##....
....#####e##....
...#baaaaaaa##..
..#bbaafcaaaabb#
..#bbaOacaOaabb#
..#bbaocccoaabb#
..#bbfcc##ccfbb#
...##acccccc##..
.....#beffeb#...
.....#acccca#...
.....#c#bb#c#...
......#....#....`],
};
const tiles=new Map(),quiet=matchMedia('(prefers-reduced-motion: reduce)');
const flying=new Set(['owlet','phoenix','bat','jellyfish','clouddragon','dragonling']);
function sprite(id,blink,beat){
 const key=id+Number(blink)+':'+beat;
 if(tiles.has(key))return tiles.get(key);
 const [colors,glyph]=designs[id];
 const pal={O:'#281b36',o:'#382341'};
 colors.split(' ').forEach(s=>pal[s[0]]='#'+s.slice(1));
 // A coloured one-pixel contour with a lighter rim toward the sky. Eyes
 // and small interior details retain their own dark, unbroken silhouette.
 const pigment=pal.a.slice(1).match(/../g).map(s=>parseInt(s,16));
 const ink=t=>'rgb('+pigment.map((v,i)=>Math.round(v*t+[48,29,60][i]*(1-t))).join(',')+')';
 const rim=ink(.4),shade=ink(.19);
 const rows=glyph.trim().split('\n'),w=Math.max(...rows.map(r=>r.length));
 const tile=document.createElement('canvas');tile.width=tile.height=20;
 const c=tile.getContext('2d'),left=Math.floor((20-w)/2),top=Math.ceil((20-rows.length)/2);
 rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
   if(ch==='.')return;
   if(blink&&ch==='O')ch=row[x-1]!=='.'&&row[x-1]!=='#'?row[x-1]:'a';
   const edge=Math.min(x,w-1-x);
   let dx=0,dy=0;
   // A resting paw stays on the floor. A wing, ear, flame or claw can move.
   if(id==='crab'&&edge<=3&&y<5)dy=(x<5?beat:-beat);
   if(id==='bat'&&edge<4)dy=beat;
   if(id==='owlet'&&edge<2&&y>=8)dy=beat;
   if((id==='dragonling'||id==='phoenix')&&x<4&&y<8)dy=beat;
   if(id==='jellyfish'&&y>=11||id==='octopus'&&y>=10)dx=(x<w/2?beat:-beat);
   if(id==='axolotl'&&edge<2)dy=beat;
   if(id==='kitten'&&x<4&&y<=7||id==='foxcub'&&x<4&&y<=7||id==='squirrel'&&x<5&&y<7||id==='tanuki'&&x<3&&y>=6)dy=beat;
   if(id==='puppy'&&y<=2||id==='hedgehog'&&y<2||id==='bunny'&&y<=2)dx=beat;
   if(id==='clouddragon'&&x<4&&y>9)dx=beat;
   const above=rows[y-1]?.[x]||'.';
   c.fillStyle=ch==='#'?(above==='.'&&y<rows.length*.68?rim:shade):pal[ch];
   if(dx&&((id==='jellyfish'&&y===11)||(id==='octopus'&&y===10)))c.fillRect(left+x,top+y,1,1);
   c.fillRect(left+x+dx,top+y+dy,1,1);
   if(blink&&ch==='o')c.fillRect(left+x-1,top+y,2,1);
 }));
 tiles.set(key,tile);return tile;
}
A.spiritPet=function(cv,t,state,shift,zzz,hearts,face){
 const id=cv.dataset.petPic;
 if(!Object.hasOwn(designs,id))return false;
 cv.dataset.spiritPet=id;
 const n=Math.max(60,Math.min(480,Math.round(cv._w*Math.min(2,devicePixelRatio||1))));
 if(cv.width!==n||cv.height!==n)cv.width=cv.height=n;
 const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,n,n);
 const rest=state==='miegas',calm=quiet.matches,fly=flying.has(id),p=(t/2800+id.length*.14)*2*Math.PI;
 const a=cv._act,play=a&&a.ms>0?(t-a.t0)/a.ms:1;
 if(a&&play>=1)cv._act=null;
 const action=play>=0&&play<1?a.n:'',f=action&&!calm?Math.sin(play*Math.PI):0;
 const happy=action==='pat'&&!rest&&play>.28;
 // Keep the heart above the painted pixel grid, including at the smallest size.
 const home=cv.closest('.dl-pet');
 if(home&&home.classList.contains('sp-happy')!==happy)home.classList.toggle('sp-happy',happy);
 const blink=rest||happy||!!cv._hearts||(!calm&&t%3900<130);
 const beat=calm||rest?0:Math.round(Math.sin(p*(id==='bat'?3:1.0))*.78);
 const sway=calm||rest?0:(fly?.046:.009)*Math.sin(p);
 const jump=['cheer','hop','way'].includes(action)?.08*f:action==='cast'?.12*f:0;
 const offset=action==='strike'?.29*f:action==='hurt'?-.16*f:0;
 shift(cv,offset*cv._w*face(cv),'',0);
 c.save();c.translate(Math.round(.5*n),Math.round((.5+sway-jump+(rest?.05:0))*n));
 const size=Math.round((rest?.87:1)*n);
 if(action==='hurt')c.rotate(-.16*f);
 c.drawImage(sprite(id,blink,beat),-Math.floor(size/2),-Math.floor(size/2),size,size);c.restore();
 A.spirits.light(c,n,cv);
 if(action==='guard'){c.strokeStyle='#fff3c8';c.lineWidth=Math.max(1,n/36);c.beginPath();c.arc(.5*n,.5*n,.44*n,0,Math.PI*2);c.stroke()}
 if(rest)zzz(c,n,.78,.26,calm?0:t,.85);
 if(cv._hearts)hearts(c,n,cv,t);
 cv._done=false;
 return true;
};
})(window.GameArt);
