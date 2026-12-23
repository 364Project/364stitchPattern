// Bagian 2: editor + halaman 1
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
  const front={kind:'front',kupnad:[],lipit:[{width:M.lipit}]},back={kind:'back',kupnad:[{width:M.kup1},{width:M.kup2}],lipit:[]};
  return `<g transform="translate(70,25)"><path d="${shape(front)}" fill="rgba(240,180,140,.65)" stroke="#2b2118" stroke-width="1.6"/>${darts(front,'lipit')}<text x="45" y="230" font-weight="700">DEPAN</text></g><g transform="translate(390,25)"><path d="${shape(back)}" fill="rgba(120,180,190,.55)" stroke="#2563a8" stroke-width="1.6"/>${darts(back,'kupnad')}<text x="45" y="230" font-weight="700">BELAKANG</text></g>`;
 }
 const ox=14,oy=16,S=4,X=x=>(x+ox)*S,Y=y=>(y+oy)*S;
 const L=(a,b,col='#111827',dash='')=>`<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${col}" stroke-width="1.6" ${dash?'stroke-dasharray="6 4"':''}/>`;
 const Pth=(d,col='#111827',fill='none')=>`<path d="${d}" fill="${fill}" stroke="${col}" stroke-width="1.8"/>`;
 const T=(p,s,col='#c62f22')=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.2" fill="#fff" stroke="${col}" stroke-width="1.6"/><text x="${X(p[0])+5}" y="${Y(p[1])-4}" font-size="14" font-weight="700" fill="${col}">${s}</text>`;
 const A=[0,0],B=[0,c.yPinggul],C=[0,c.yPesak],D=[0,c.yLutut],E=[0,c.SI],F=[c.lebarPinggul,c.yPinggul],G=[c.lebarPesak,c.yPesak],H=[c.lipatan,c.yLutut],I=[c.lipatan,c.SI],J=[c.jx,c.SI],K=[c.kx,c.SI],Lm=[c.lx,c.yLutut],Mm=[c.mx,c.yLutut],O=[c.cfX,0],CF=[c.cfX,c.yPinggul],Hp=[c.cfX,c.yPesak-c.fcw/2],N=[c.sideWaistX,c.sideWaistY],Pb=[c.pX,c.yPinggul],Q=[c.qX,c.yPinggul],Spt=[c.sX,c.yPinggul],R=[c.rX,c.rY],Mb=[c.mBack,c.yLutut],Lb=[c.lBack,c.yLutut],Kb=[c.kBack,c.SI],Jb=[c.jBack,c.SI],Tt=[c.tX,c.tY],U=[c.uX,c.uY],Pp=[c.ppX,c.ppY],SA=[c.sideArcX,c.sideArcY];
 const g=[];
 g[1]=L(A,E)+[[0,'PINGGANG'],[c.yPinggul,'PINGGUL'],[c.yPesak,'PESAK'],[c.yLutut,'LUTUT'],[c.SI,'BAWAH']].map(([y,s])=>L([-8,y],[45,y],'#bbb',1)+`<text x="${X(-8)}" y="${Y(y)-4}" font-size="11" fill="#666">${s}</text>`).join('')+T(A,'A')+T(B,'B')+T(C,'C')+T(D,'D')+T(E,'E');
 g[2]=L([c.lipatan,0],[c.lipatan,c.SI],'#c62f22',1)+T(F,'F')+T(G,'G')+T(H,'H')+T(I,'I');
 g[3]=L(Lm,G,'#7c3aed')+L(Mm,K)+L(J,Lm)+L(K,J)+T(J,'J')+T(K,'K')+T(Lm,'L')+T(Mm,'M');
 g[4]=L(O,CF,'#c62f22')+L(Hp,G,'#999',1)+Pth(`M ${X(CF[0])} ${Y(CF[1])} C ${X(c.cfX)} ${Y(c.yPinggul+3.9)}, ${X(c.cfX+1.5)} ${Y(c.yPesak+.5)}, ${X(G[0])} ${Y(G[1])}`,'#c62f22')+T(O,'O')+T(CF,'+0.5');
 g[5]=L(N,O,'#c62f22')+L(N,B,'#c62f22')+Pth(`M ${X(B[0])} ${Y(B[1])} C ${X(.6)} ${Y(c.yPinggul+16)}, ${X(c.mx-1.6)} ${Y(c.yLutut-14)}, ${X(Mm[0])} ${Y(Mm[1])}`,'#c62f22')+L([c.pleatX,0],[c.pleatX,9],'#146b5d')+L([c.lipatan,0],[c.lipatan,9],'#146b5d')+T(N,'N');
 g[6]=L([c.backCrease,0],[c.backCrease,c.SI],'#2563a8',1)+L(Pb,Mb,'#2563a8',1)+L(Q,Lb,'#2563a8',1)+T(Pb,'P','#2563a8')+T(Q,'Q','#2563a8')+T(Mb,"M'",'#2563a8')+T(Lb,"L'",'#2563a8')+T(Kb,"K'",'#2563a8')+T(Jb,"J'",'#2563a8');
 g[7]=L(Spt,[c.sX-.16*30,c.yPinggul-30],'#2563a8',1)+L(R,Lb,'#2563a8')+Pth(`M ${X(Spt[0])} ${Y(Spt[1])} C ${X(c.sX+1)} ${Y(c.yPinggul+2.5)}, ${X(c.rX-7)} ${Y(c.rY)}, ${X(c.rX)} ${Y(c.rY)}`,'#d97706')+T(Spt,'S','#2563a8')+T(R,'R');
 g[8]=L(Mb,SA,'#2563a8',1)+Pth(`M ${X(SA[0])} ${Y(SA[1])} A ${c.arcRadius*S} ${c.arcRadius*S} 0 0 1 ${X(Tt[0])} ${Y(Tt[1])}`,'#2563a8')+T(Pp,'Pp','#2563a8')+T(Tt,'T','#2563a8');
 g[9]=L(U,Tt,'#2563a8')+L(U,Pb,'#2563a8')+L(Mb,Kb,'#2563a8')+L(Kb,Jb,'#2563a8')+L(Jb,Lb,'#2563a8')+T(U,'U','#2563a8');
 let dx=c.tX-c.uX,dy=c.tY-c.uY;const LL=Math.hypot(dx,dy);dx/=LL;dy/=LL;let px=-dy,py=dx;if(py<0){px=-px;py=-py}
 g[9]+=[[.25,M.kup1,7.5],[.55,M.kup2,9.5]].map(([fr,w,len])=>{const cx=c.uX+(c.tX-c.uX)*fr,cy=c.uY+(c.tY-c.uY)*fr;return Pth(`M ${X(cx-dx*w/2)} ${Y(cy-dy*w/2)} L ${X(cx+px*len)} ${Y(cy+py*len)} L ${X(cx+dx*w/2)} ${Y(cy+dy*w/2)}`,'#c62f22','rgba(198,47,34,.15)')}).join('');
 g[10]=g[9];
 return `<g transform="translate(120,10)">${g.slice(1,Math.min(step,10)+1).join('')}</g>`;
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
 $('preview').innerHTML=stepSVG();
}
$('tab1').onclick=()=>showPage(1); $('tab2').onclick=()=>showPage(2);
$('prevStep').onclick=()=>{step--;drawPage1()}; $('nextStep').onclick=()=>{step++;drawPage1()};
$('toEditor').onclick=()=>showPage(2);
