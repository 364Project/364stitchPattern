// ===== Ukuran awal (sambungkan ke halaman 1 di sini) =====
let M={Sl:103,Is:81,Hg:98,Wbg:88,Hw:44,lipit:2,kup1:2,kup2:2.5};
let uid=10; const nid=()=>'p'+(++uid);
let pieces=[
 {id:'back',name:'Celana Belakang',kind:'back',x:390,y:35,rot:0,scale:1,visible:true,checked:false,kupnad:[{id:nid(),x:52,length:52,width:M.kup1,angle:90},{id:nid(),x:82,length:52,width:M.kup2,angle:90}],lipit:[]},
 {id:'front',name:'Celana Depan',kind:'front',x:90,y:35,rot:0,scale:1,visible:true,checked:false,kupnad:[],lipit:[{id:nid(),x:62,length:150,width:M.lipit,angle:91.7}]}
];
const COMPONENTS=['Kantong Saku Depan Bawah','Kantong Saku Depan Atas','Kantong Saku Belakang Bobok','Lapisan Saku Depan Bobok','Lapisan Saku Depan Atas','Lapisan Golbi','Ban Pinggang Kanan','Lapisan Golbi','Ban Pinggang Kiri','Kolong Sabuk','Lapisan Bobok','Bobok','Golbi'];
let tool='Geser',sel='front',zoom=1,grid=true,guide=true,letters=true,snap=true,cutY=260,history=[],future=[];
const $=id=>document.getElementById(id), board=$('board');
const TOOLS=['✋ Geser','↻ Putar','△ Kupnad','⌄ Lipit','✂ Potong'];
const HINTS={Geser:'Seret potongan untuk menggeser. Seret latar untuk menggeser meja. Zoom: cubit dua jari, gulir mouse, atau klik dua kali pada meja. Gagang ↻ memutar, gagang ⤡ mengubah ukuran.',
Putar:'Seret potongan terpilih untuk memutarnya.',
Kupnad:'Klik di garis pinggang / garis tepi potongan terpilih — kupnad nempel tegak lurus garis itu, dan garis tepinya ikut bertambah selebar kupnadnya.',
Lipit:'Klik di garis pinggang / garis tepi potongan terpilih — lipit nempel tegak lurus garis itu, dan garis tepinya ikut bertambah selebar lipitnya.',
Potong:'Seret garis merah untuk menggeser, seret ujungnya untuk memutar, klik pola atau huruf/titik untuk memindah garis, lalu tekan Potong sekarang.'};
function snapshot(){history.push(JSON.stringify(pieces));if(history.length>60)history.shift();future=[]}

// ===== Rumus Pola Celana Ringkas (dari file kamu) =====
function calcPola(){
 const SI=M.Sl,Is=M.Is,Hg=M.Hg,Wbg=M.Wbg,Hw=M.Hw,c={SI,Is,Hg,Wbg,Hw};
 c.hipNaik=Hg/20+3;c.lututBawah=Is/2+Is/10-2;c.lebarPinggul=Hg/4-1.5;c.fcw=Hg/20+1;
 c.lebarPesak=c.lebarPinggul+c.fcw;c.lipatan=c.lebarPesak/2;
 c.yPinggul=SI-Is-c.hipNaik;c.yPesak=SI-Is;c.yLutut=SI-c.lututBawah;
 c.jx=c.lipatan+10;c.kx=c.lipatan-10;c.lx=c.lipatan+11;c.mx=c.lipatan-11;
 c.cfX=c.lebarPinggul+.5;c.pleat=M.lipit;c.waistWidth=Wbg/4+c.pleat;
 c.sideWaistX=c.cfX-c.waistWidth;c.sideWaistY=-.7;c.pleatX=c.lipatan-c.pleat;
 c.bcw=Hg/4-5-c.fcw;c.backWidth=Hg/4+3.5+c.bcw;c.backCrease=c.lipatan+1.25;
 c.mBack=c.mx-2;c.lBack=c.lx+2;c.kBack=c.kx-2;c.jBack=c.jx+2;
 c.qX=c.cfX+c.bcw;c.pX=c.qX-c.backWidth;c.sX=c.cfX-.75;
 let t=(c.yPesak+1-c.yLutut)/(c.yPinggul-c.yLutut);
 c.rX=c.lBack+t*(c.qX-c.lBack);c.rY=c.yPesak+1;
 c.frontSide=Math.hypot(c.mx,c.yLutut-c.yPinggul)+Math.hypot(c.sideWaistX,c.yPinggul-c.sideWaistY);
 let dx=c.pX-c.mBack,dy=c.yPinggul-c.yLutut,L=Math.hypot(dx,dy);
 c.sideArcX=c.mBack+dx/L*c.frontSide;c.sideArcY=c.yLutut+dy/L*c.frontSide;
 c.ppX=c.backCrease;c.ppY=c.yLutut;
 c.ppToSide=Math.hypot(c.ppX-c.sideArcX,c.ppY-c.sideArcY);c.arcRadius=c.ppToSide+.5;
 let ex=c.sX-c.ppX,ey=c.yPinggul-c.ppY,qa=.16*.16+1,qb=2*(ex*-.16+ey*-1),qc=ex*ex+ey*ey-c.arcRadius**2;
 let tc=(-qb+Math.sqrt(Math.max(0,qb*qb-4*qa*qc)))/(2*qa);
 c.tX=c.sX-.16*tc;c.tY=c.yPinggul-tc;
 c.backWaist=Wbg/2+(M.kup1+M.kup2)-Wbg/4;c.uY=c.tY+4;c.uX=c.tX-Math.sqrt(Math.max(1,c.backWaist**2-16));
 return c;
}
const PS=4; // skala gambar: 4px = 1cm
function shape(p){
 const c=calcPola();
 if(p.kind==='front'){
  const ox=-Math.min(c.sideWaistX,c.kx,c.mx)+2, oy=2;
  const X=x=>(x+ox)*PS, Y=y=>(y+oy)*PS;
  return `M ${X(c.sideWaistX)} ${Y(c.sideWaistY)} L ${X(c.cfX)} ${Y(0)} L ${X(c.cfX)} ${Y(c.yPinggul)} C ${X(c.cfX)} ${Y(c.yPinggul+3.9)}, ${X(c.cfX+1.5)} ${Y(c.yPesak+.5)}, ${X(c.lebarPesak)} ${Y(c.yPesak)} L ${X(c.lx)} ${Y(c.yLutut)} L ${X(c.jx)} ${Y(c.SI)} L ${X(c.kx)} ${Y(c.SI)} L ${X(c.mx)} ${Y(c.yLutut)} C ${X(c.mx-1.6)} ${Y(c.yLutut-14)}, ${X(.6)} ${Y(c.yPinggul+16)}, ${X(0)} ${Y(c.yPinggul)} C ${X(.1)} ${Y(c.yPinggul-4)}, ${X(c.sideWaistX-.3)} ${Y(c.sideWaistY+6)}, ${X(c.sideWaistX)} ${Y(c.sideWaistY)} Z`;
 }
 if(p.kind==='back'){
  const ox=-Math.min(c.uX,c.kBack,c.mBack)+2, oy=-Math.min(c.tY,c.uY)+2;
  const X=x=>(x+ox)*PS, Y=y=>(y+oy)*PS;
  return `M ${X(c.uX)} ${Y(c.uY)} Q ${X((c.uX+c.tX)/2)} ${Y((c.uY+c.tY)/2+1)} ${X(c.tX)} ${Y(c.tY)} L ${X(c.sX)} ${Y(c.yPinggul)} C ${X(c.sX+1)} ${Y(c.yPinggul+2.5)}, ${X(c.rX-7)} ${Y(c.rY)}, ${X(c.rX)} ${Y(c.rY)} L ${X(c.lBack)} ${Y(c.yLutut)} L ${X(c.jBack)} ${Y(c.SI)} L ${X(c.kBack)} ${Y(c.SI)} L ${X(c.mBack)} ${Y(c.yLutut)} C ${X(c.mBack-.9)} ${Y(c.yLutut-16)}, ${X(c.uX+.55)} ${Y(c.uY+8)}, ${X(c.uX)} ${Y(c.uY)} Z`;
 }
 return 'M5,5 H95 V75 Q95,105 60,105 H5 Z';
}
function guides(p){
 if(p.kind!=='front'&&p.kind!=='back')return '';
 const c=calcPola(),ox=p.kind==='front'?-Math.min(c.sideWaistX,c.kx,c.mx)+2:-Math.min(c.uX,c.kBack,c.mBack)+2;
 const oy=p.kind==='front'?2:-Math.min(c.tY,c.uY)+2, X=x=>(x+ox)*PS, Y=y=>(y+oy)*PS;
 const crease=p.kind==='front'?c.lipatan:c.backCrease;
 return `<path d="M${X(crease)},${Y(0)} V${Y(c.SI)} M${X(-2)},${Y(c.yPinggul)} H${X(c.lebarPesak+2)} M${X(-2)},${Y(c.yPesak)} H${X(c.lebarPesak+2)} M${X(-2)},${Y(c.yLutut)} H${X(c.lebarPesak+2)}" stroke="#2e8b57" stroke-dasharray="5 5" fill="none"/>`;
}
function posisiDart(){
 const c=calcPola(),f=pieces.find(p=>p.kind==='front'),b=pieces.find(p=>p.kind==='back');
 if(f&&f.lipit[0]){const ox=-Math.min(c.sideWaistX,c.kx,c.mx)+2;f.lipit[0].x=(c.lipatan-1+ox)*PS;f.lipit[0].angle=90}
 if(b){
  const ox=-Math.min(c.uX,c.kBack,c.mBack)+2;
  // kupnad tegak lurus garis pinggang U-T
  const ang=Math.atan2(c.tY-c.uY,c.tX-c.uX)*180/Math.PI+90;
  [[.25,7.5],[.55,9.5]].forEach(([fr,len],i)=>{const d=b.kupnad[i];if(!d)return;
   d.x=(c.uX+(c.tX-c.uX)*fr+ox)*PS; d.length=len*PS; d.angle=ang;});
 }
}
function darts(p,type){
 const c=calcPola();
 return p[type].map((d,i)=>{
  if(p.kind==='back'&&type==='kupnad'){
   // nempel di garis pinggang U-T, tegak lurus garis itu
   const ox=-Math.min(c.uX,c.kBack,c.mBack)+2, oy=-Math.min(c.tY,c.uY)+2;
   const X=x=>(x+ox)*PS, Y=y=>(y+oy)*PS;
   let dx=c.tX-c.uX, dy=c.tY-c.uY; const L=Math.hypot(dx,dy); dx/=L; dy/=L;
   let px=-dy, py=dx; if(py<0){px=-px;py=-py} // arah masuk ke pola
   const fr=i===0?.25:.55, len=i===0?7.5:9.5, w=d.width;
   const cx=c.uX+(c.tX-c.uX)*fr, cy=c.uY+(c.tY-c.uY)*fr;
   const x1=cx-dx*w/2, y1=cy-dy*w/2, x2=cx+dx*w/2, y2=cy+dy*w/2;
   const ax=cx+px*len, ay=cy+py*len;
   return `<path d="M${X(x1)},${Y(y1)} L${X(ax)},${Y(ay)} L${X(x2)},${Y(y2)}" fill="rgba(198,47,34,.18)" stroke="#c62f22" stroke-width="1.6"/>`;
  }
  if(p.kind==='front'&&type==='lipit'){
   const ox=-Math.min(c.sideWaistX,c.kx,c.mx)+2, oy=2;
   const X=x=>(x+ox)*PS, Y=y=>(y+oy)*PS;
   return `<path d="M${X(c.pleatX)},${Y(0)} V${Y(18)} M${X(c.lipatan)},${Y(0)} V${Y(18)}" stroke="#146b5d" stroke-width="2.4" stroke-dasharray="7 5" fill="none"/>`;
  }
  const w=d.width*4, a=(d.angle-90)*Math.PI/180, dx=Math.sin(a)*d.length, dy=Math.cos(a)*d.length;
  if(type==='kupnad')return `<path d="M${d.x-w/2},2 L${d.x+dx},${2+dy} L${d.x+w/2},2" fill="rgba(198,47,34,.18)" stroke="#c62f22"/>`;
  return `<path d="M${d.x-w/2},2 L${d.x-w/2+dx},${2+dy} M${d.x+w/2},2 L${d.x+w/2+dx},${2+dy}" stroke="#146b5d" stroke-width="3" stroke-dasharray="7 5" fill="none"/>`;
 }).join('');
}
function render(){ posisiDart();
 $('tools').innerHTML=TOOLS.map(t=>`<button data-tool="${t.split(' ')[1]}" class="${tool===t.split(' ')[1]?'active':''}">${t}</button>`).join('')+(tool==='Potong'?'<button id="cutNow" class="active">✂ Potong sekarang</button>':'');
 $('tools2').innerHTML=`<button id="zin">⌕ ${Math.round(zoom*100)}%</button><button id="fit">⛶ Pas layar</button>
 <button id="tglGrid">${grid?'Kotak nyala':'Kotak mati'}</button><button id="tglSnap">${snap?'Nempel nyala':'Nempel mati'}</button>
 <button id="tglGuide">${guide?'Garis bantu nyala':'Garis bantu mati'}</button><button id="tglLetters">${letters?'Huruf nyala':'Huruf mati'}</button>
 <button id="undo" ${history.length?'':'disabled'}>↩ Urung</button><button id="redo" ${future.length?'':'disabled'}>↪ Ulang</button><button id="newPiece">+ Pola baru</button>`;
 document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;render()});
 $('hint').textContent=HINTS[tool];
 board.setAttribute('viewBox',`${360-360/zoom} ${260-260/zoom} ${720/zoom} ${520/zoom}`);
 document.querySelector('.boardWrap').classList.toggle('nogrid',!grid);
 board.innerHTML=pieces.filter(p=>p.visible).map(p=>`
  <g class="piece ${p.id===sel?'sel':''}" data-id="${p.id}" transform="translate(${p.x},${p.y}) rotate(${p.rot} 70 215) scale(${p.scale})">
   <path class="outline" d="${shape(p)}" fill="${p.kind==='back'?'rgba(120,180,190,.55)':p.kind==='front'?'rgba(240,180,140,.65)':'rgba(180,210,160,.6)'}" stroke="#2b2118" stroke-width="1.6"/>
   ${guide?guides(p):''}
   ${darts(p,'kupnad')}${darts(p,'lipit')}
   ${letters?`<text x="48" y="230" font-weight="700" font-size="15">${p.kind==='front'?'DEPAN':p.kind==='back'?'BELAKANG':''}</text><text x="8" y="14" fill="#c62f22" font-weight="700">A</text><text x="112" y="14" fill="#c62f22" font-weight="700">O</text>`:''}
  ${p.id===sel?`<line x1="70" y1="0" x2="70" y2="-34" stroke="#c62f22" stroke-dasharray="4 3"/><g class="rotHandle" data-id="${p.id}" style="cursor:grab"><circle cx="70" cy="-46" r="16" fill="#fff" stroke="#c62f22" stroke-width="2"/><text x="70" y="-40" text-anchor="middle" font-size="18" fill="#c62f22">↻</text></g><text x="70" y="-68" text-anchor="middle" font-size="13" font-weight="700" fill="#c62f22">${Math.round(p.rot)}°</text>`:''}
  </g>`).join('')+(tool==='Potong'?`<line x1="20" x2="700" y1="${cutY}" y2="${cutY}" stroke="#c62f22" stroke-width="2" stroke-dasharray="8 6"/><circle cx="20" cy="${cutY}" r="7" fill="#fff" stroke="#c62f22"/><circle cx="700" cy="${cutY}" r="7" fill="#fff" stroke="#c62f22"/>`:'');
 bindBoard(); renderDarts(); renderLayers(); bindTools2();
}
function selected(){return pieces.find(p=>p.id===sel)||pieces[0]}
function renderDarts(){
 const p=selected(); if(!p)return;
 $('dartInfo').textContent=`di ${p.name} — ${p.kupnad.length} kupnad · ${p.lipit.length} lipit`;
 const list=[...p.kupnad.map((d,i)=>['kupnad','Kupnad',d,i]),...p.lipit.map((d,i)=>['lipit','Lipit',d,i])];
 $('dartList').innerHTML=list.map(([type,label,d,i])=>`<div class="dart"><b>${label} ${i+1}</b>
  <div class="dartGrid">
   <label>Panjang cm<input type="number" step="0.1" value="${type==='lipit'?38:13}" data-d="${d.id}" data-f="lengthCm"></label>
   <label>Lebar cm<input type="number" step="0.1" value="${d.width}" data-d="${d.id}" data-f="width"></label>
   <label>Arah °<input type="number" step="0.1" value="${d.angle}" data-d="${d.id}" data-f="angle"></label>
   <button data-del="${type}:${d.id}">🗑</button>
  </div><p>Lebarnya sudah termasuk di garis pinggang — ubah lebarnya, garis pinggang ikut berubah.</p></div>`).join('');
 document.querySelectorAll('[data-d]').forEach(inp=>inp.onchange=()=>{snapshot();const d=[...p.kupnad,...p.lipit].find(x=>x.id===inp.dataset.d);
   if(inp.dataset.f==='lengthCm')d.length=+inp.value*4;else d[inp.dataset.f]=+inp.value;render()});
 document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{snapshot();const[t,id]=b.dataset.del.split(':');p[t]=p[t].filter(x=>x.id!==id);render()});
}
function renderLayers(){
 $('layers').innerHTML=[...pieces].reverse().map(p=>`<div class="layer ${p.id===sel?'sel':''}">
  <div class="layerTop"><label><input type="checkbox" style="width:auto" data-check="${p.id}" ${p.checked?'checked':''}> <b>${p.name}</b><br><small>1 potongan · ${p.kupnad.length} kupnad · ${p.lipit.length} lipit · ${Math.round(p.rot)}°</small></label>
  <button data-eye="${p.id}">${p.visible?'👁':'🚫'}</button></div>
  <div class="layerBtns"><button data-up="${p.id}">⌃ Ke depan</button><button data-down="${p.id}">⌄ Ke belakang</button>
  <button data-dup="${p.id}">▣ Gandakan</button><button data-delp="${p.id}">🗑 Hapus</button></div></div>`).join('');
 const move=(id,dir)=>{snapshot();const i=pieces.findIndex(p=>p.id===id),j=i+dir;if(j<0||j>=pieces.length)return;[pieces[i],pieces[j]]=[pieces[j],pieces[i]];render()};
 document.querySelectorAll('[data-check]').forEach(c=>c.onchange=()=>pieces.find(p=>p.id===c.dataset.check).checked=c.checked);
 document.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{const p=pieces.find(x=>x.id===b.dataset.eye);p.visible=!p.visible;render()});
 document.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>move(b.dataset.up,1));
 document.querySelectorAll('[data-down]').forEach(b=>b.onclick=()=>move(b.dataset.down,-1));
 document.querySelectorAll('[data-dup]').forEach(b=>b.onclick=()=>{snapshot();const p=structuredClone(pieces.find(x=>x.id===b.dataset.dup));p.id=nid();p.x+=25;p.y+=25;pieces.push(p);sel=p.id;render()});
 document.querySelectorAll('[data-delp]').forEach(b=>b.onclick=()=>{snapshot();pieces=pieces.filter(x=>x.id!==b.dataset.delp);sel=pieces[0]?.id;render()});
}
function bindTools2(){
 $('zin').onclick=()=>{zoom=zoom>=2?0.6:zoom+0.2;render()}; $('fit').onclick=()=>{zoom=1;render()};
 $('tglGrid').onclick=()=>{grid=!grid;render()}; $('tglSnap').onclick=()=>{snap=!snap;render()};
 $('tglGuide').onclick=()=>{guide=!guide;render()}; $('tglLetters').onclick=()=>{letters=!letters;render()};
 $('undo').onclick=()=>{future.push(JSON.stringify(pieces));pieces=JSON.parse(history.pop());render()};
 $('redo').onclick=()=>{history.push(JSON.stringify(pieces));pieces=JSON.parse(future.pop());render()};
 $('newPiece').onclick=()=>addComponent('Pola baru');
 const c=$('cutNow'); if(c)c.onclick=()=>{snapshot();const p=selected();const q=structuredClone(p);q.id=nid();q.name=p.name+' (potongan)';q.y+=30;pieces.push(q);sel=q.id;render()};
}
function addComponent(name){snapshot();const p={id:nid(),name,kind:'comp',x:120+Math.random()*250,y:330,rot:0,scale:1,visible:true,checked:false,kupnad:[],lipit:[]};pieces.push(p);sel=p.id;render()}
$('components').innerHTML=COMPONENTS.map(n=>`<button>+ ${n}</button>`).join('');
[...$('components').children].forEach((b,i)=>b.onclick=()=>addComponent(COMPONENTS[i]));
$('addKup').onclick=()=>{snapshot();selected().kupnad.push({id:nid(),x:65,length:52,width:2,angle:90});render()};
$('addLip').onclick=()=>{snapshot();selected().lipit.push({id:nid(),x:65,length:152,width:2,angle:91.7});render()};
$('mergeChecked').onclick=()=>{snapshot();pieces.forEach(p=>p.checked=false);render()};
$('mergeVisible').onclick=()=>render();
$('save').onclick=()=>{localStorage.setItem('pattern-jadi',JSON.stringify(pieces));$('save').textContent='✓ Tersimpan';setTimeout(()=>$('save').textContent='▣ Simpan',1200)};
try{const s=JSON.parse(localStorage.getItem('pattern-jadi'));if(s?.length)pieces=s}catch(e){}
function pos(e){const r=board.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*720/zoom+(360-360/zoom),y:(e.clientY-r.top)/r.height*520/zoom+(260-260/zoom)}}
function bindBoard(){
 document.querySelectorAll('.rotHandle').forEach(el=>{
  el.onpointerdown=e=>{e.preventDefault();e.stopPropagation();sel=el.dataset.id;const p=selected();snapshot();
   const cx=p.x+70,cy=p.y+215,start=pos(e),a0=Math.atan2(start.y-cy,start.x-cx)*180/Math.PI,or=p.rot;
   const move=ev=>{const q=pos(ev);let r=or+Math.atan2(q.y-cy,q.x-cx)*180/Math.PI-a0;
     if(snap)r=Math.round(r/15)*15; p.rot=((r+180)%360+360)%360-180;render()};
   const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up)};
   addEventListener('pointermove',move);addEventListener('pointerup',up)};
 });
 document.querySelectorAll('.piece').forEach(el=>{
  el.onpointerdown=e=>{e.preventDefault();sel=el.dataset.id;const p=selected(),start=pos(e),ox=p.x,oy=p.y,or=p.rot;snapshot();
   if(tool==='Kupnad'||tool==='Lipit'){const type=tool==='Kupnad'?'kupnad':'lipit';
     p[type].push({id:nid(),x:Math.max(15,Math.min(120,start.x-p.x)),length:type==='lipit'?152:52,width:2,angle:p.kind==='front'?91.7:90});render();return}
   const cx=p.x+70,cy=p.y+215,a0=Math.atan2(start.y-cy,start.x-cx)*180/Math.PI;const move=ev=>{const q=pos(ev);if(tool==='Putar'){let r=or+Math.atan2(q.y-cy,q.x-cx)*180/Math.PI-a0;if(snap)r=Math.round(r/15)*15;p.rot=((r+180)%360+360)%360-180}else{p.x=ox+q.x-start.x;p.y=oy+q.y-start.y;if(snap){p.x=Math.round(p.x/8)*8;p.y=Math.round(p.y/8)*8}}render()};
   const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up)};
   addEventListener('pointermove',move);addEventListener('pointerup',up);render()};
 });
 board.ondblclick=()=>{zoom=zoom>=2?1:zoom+0.4;render()};
 board.onwheel=e=>{e.preventDefault();zoom=Math.max(.5,Math.min(2.5,zoom+(e.deltaY<0?.1:-.1)));render()};
}
render();
// ===== File pola .json (resep) =====
let polaAktif={format:1,resep:'celana-muller-video',masukan:{panjang:M.Sl,dalam:M.Is,pinggang:M.Wbg,panggul:M.Hg,lingkarBawah:M.Hw,kemiringanSisi:2.5},riwayat:[]};
let namaPola='celana-muller-video';
function pakaiPola(data,nama){
  if(!data||!data.masukan)throw new Error('File ini bukan pola .json yang dikenali');
  polaAktif=data; namaPola=(nama||data.resep||'pola').replace(/\.json$/i,'');
  const m=data.masukan;
  M={...M,Sl:+m.panjang||M.Sl,Is:+m.dalam||M.Is,Wbg:+m.pinggang||M.Wbg,Hg:+m.panggul||M.Hg,Hw:+m.lingkarBawah||M.Hw};
  if(Array.isArray(data.editor)&&data.editor.length)pieces=data.editor;
  pieces.forEach(p=>{if(p.kind==='front'||p.kind==='back')p.scale=1}); M.kemiringanSisi=+m.kemiringanSisi||2.5;
  document.querySelector('.note').textContent=`Pola aktif: ${namaPola} · resep ${data.resep||'-'} · Sl ${M.Sl} · Is ${M.Is} · Hg ${M.Hg} · Wbg ${M.Wbg} · Hw ${M.Hw} · kemiringan sisi ${m.kemiringanSisi??'-'}`;
  posisiDart(); render();
}
$('openPattern').onclick=()=>$('filePattern').click();
$('filePattern').onchange=async e=>{
  const f=e.target.files[0]; if(!f)return;
  try{pakaiPola(JSON.parse(await f.text()),f.name);alert('Pola kebuka bro: '+namaPola)}
  catch(err){alert('Gagal buka pola: '+err.message)}
  e.target.value='';
};
function unduhPola(){
  const nama=prompt('Nama file pola baru:',namaPola); if(!nama)return;
  namaPola=nama.replace(/\.json$/i,'');
  const data={...polaAktif,masukan:{panjang:M.Sl,dalam:M.Is,pinggang:M.Wbg,panggul:M.Hg,lingkarBawah:M.Hw,kemiringanSisi:polaAktif.masukan?.kemiringanSisi??2.5},riwayat:polaAktif.riwayat||[],editor:pieces};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));
  a.download=namaPola+'.json'; a.click(); URL.revokeObjectURL(a.href);
}
$('saveAs').onclick=unduhPola;

// ===== Halaman 1: Pola & Ukuran =====
let step=11;
const STEPS=[
[1,'Kerangka dasar','Tarik Vertikal 1 + 5 garis datar: Pinggang, Pinggul, Pesak, Lutut, Bawah. Titik A-E di Vertikal 1.'],
[2,'Lebar & lipatan','F di Garis Pinggul, G di Garis Pesak, Vertikal 2 lipatan di G/2. H silang lipatan+lutut, I silang lipatan+bawah.'],
[3,'Bawah & lutut','I-J = I-K = 10, H-L = H-M = 11. Tarik M-K, J-L, bawah K-J, dan L-G.'],
[4,'Crotch curve','O-F turun ke +0,5 di Garis Pinggul. Helper naik Fcw/2 dari Pesak, kurva dari +0,5 ke G.'],
[5,'Pinggang & side seam','N = Wbg/4 + lipit 2 ke kiri dari CF, naik 0,7. Tarik N-O, N-B, kurva B-M, lipit di creaseline.'],
[6,'Belakang: lebarnya','Creaseline belakang +1,25. Bcw dan lebar belakang dari P ke Q. Lutut & bawah +2 tiap sisi.'],
[7,'Belakang: seat seam & inseam','Slant 2,5 naik di side seam ke S. R turun 1 dari Garis Pesak. Inseam R-L\', kurva seat S-R.'],
[8,'Belakang: tinggi centre back','Side seam depan dipindah naik sisi belakang, busur +0,5 dari Pp motong centre back di T.'],
[9,'Belakang: pinggang & kupnad','Pinggang belakang dari T ke U. Kupnad 2x7,5 dan 2,5x9,5 tegak lurus garis pinggang U-T.'],
[10,'Check','Kontrol longgar pinggul, pinggang, bawah, dan inseam.'],
[11,'Semua/Final','Depan dan belakang terpisah, bersih tanpa garis bantu dan titik.']];
function showPage(n){
 $('page1').hidden=n!==1; $('page2').hidden=n!==2;
 $('tab1').className='tab '+(n===1?'on':'off'); $('tab2').className='tab '+(n===2?'on':'off');
 document.querySelector('h1').textContent=n===1?'Pola & Ukuran':'Pattern Jadi';
 if(n===1)drawPage1(); else render();
}

function stepSVG(){
 const c=calcPola();
 if(step===11){
  $('preview').innerHTML=stepSVG();
}
function drawPage1(){
 const c=calcPola(), f1=n=>n.toFixed(1), f2=n=>n.toFixed(2);
 $('inputs').innerHTML=[['Sl','Panjang sisi'],['Is','Panjang pesak'],['Hg','Lingkar pinggul'],['Wbg','Lingkar pinggang'],['Hw','Lebar bawah']]
  .map(([k,l])=>`<label>${k} ${l}<br><input type="number" step="0.1" value="${M[k]}" data-m="${k}"></label>`).join('');
 document.querySelectorAll('[data-m]').forEach(i=>i.oninput=()=>{M[i.dataset.m]=+i.value||0;drawPage1()});
 $('calcInfo').textContent=`Pinggul naik ${f1(c.hipNaik)} · Pesak ${f1(c.yPesak)} · Lutut ${f1(c.yLutut)} · F ${f1(c.lebarPinggul)} · Fcw ${f1(c.fcw)} · G ${f1(c.lebarPesak)} · Lipatan ${f1(c.lipatan)} · Bcw ${f1(c.bcw)} · Lebar belakang ${f1(c.backWidth)} · Pinggang depan ${f1(c.waistWidth)} · Pinggang belakang ${f1(c.backWaist)}`;
 $('stepBtns').innerHTML=STEPS.map(s=>`<button data-step="${s[0]}" class="${s[0]===step?'active':''}">${s[0]===10?'Check':s[0]===11?'Semua/Final':'Step '+s[0]}</button>`).join('');
 document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{step=+b.dataset.step;drawPage1()});
 const cur=STEPS[step-1];
 $('stepTitle').textContent=cur[1]; $('stepText').textContent=cur[2];
 $('stepFormula').textContent=step===11?'Final bersih: depan dan belakang terpisah.':'';
 $('stepList').innerHTML='';
 $('prevStep').disabled=step===1; $('nextStep').disabled=step===11;
 const front={kind:'front',kupnad:[],lipit:[{width:M.lipit}]}, back={kind:'back',kupnad:[{width:M.kup1},{width:M.kup2}],lipit:[]};
 $('preview').innerHTML=`
  <g transform="translate(70,25)"><path d="${shape(front)}" fill="rgba(240,180,140,.65)" stroke="#2b2118" stroke-width="1.6"/>${step<11?guides(front):''}${darts(front,'lipit')}<text x="45" y="230" font-weight="700">DEPAN</text></g>
  <g transform="translate(390,25)"><path d="${shape(back)}" fill="rgba(120,180,190,.55)" stroke="#2563a8" stroke-width="1.6"/>${step<11?guides(back):''}${darts(back,'kupnad')}<text x="45" y="230" font-weight="700">BELAKANG</text></g>`;
}
$('tab1').onclick=()=>showPage(1); $('tab2').onclick=()=>showPage(2);
$('prevStep').onclick=()=>{step--;drawPage1()}; $('nextStep').onclick=()=>{step++;drawPage1()};
$('toEditor').onclick=()=>showPage(2);
