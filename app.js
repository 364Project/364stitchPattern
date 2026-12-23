let kampuhOn=true,kampuhCm=1,kampuhBawah=4;
// Bagian 2: editor + halaman 1

function clipsOf(p){return p.clips||(p.clip?[p.clip]:[])}
function clipPoly(p){
 let poly=[[-400,-400],[700,-400],[700,1000],[-400,1000]];
 for(const {nx,ny,d} of clipsOf(p)){
  const out=[];
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=nx*a[0]+ny*a[1]-d,db=nx*b[0]+ny*b[1]-d;
   if(da<=0)out.push(a);
   if((da<0)!==(db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
  poly=out;
 }
 return poly.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ');
}

function bboxLokal(p){
 let bb;
 if(p.kind==='front'||p.kind==='back')bb=[0,0,190,435];
 else{const n=(p.name||'').toLowerCase();
  if(n.includes('ban pinggang'))bb=[0,0,M.Wbg*2+10,36];
  else if(n.includes('kolong'))bb=[0,0,164,20];
  else if(n.includes('kantong'))bb=[0,0,88,138];
  else if(n.includes('golbi'))bb=[0,0,32,106];
  else if(n.includes('lapisan')&&n.includes('depan'))bb=[0,0,84,144];
  else bb=[0,0,100,110];}
 if(clipsOf(p).length){
  const pts=clipPoly(p).split(' ').map(s=>s.split(',').map(Number)).filter(q=>isFinite(q[0]));
  if(pts.length){
   const xs=pts.map(q=>Math.max(bb[0],Math.min(bb[2],q[0]))),ys=pts.map(q=>Math.max(bb[1],Math.min(bb[3],q[1])));
   return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  }
 }
 return bb;
}
function sudutMeja(p){
 const [x1,y1,x2,y2]=bboxLokal(p),r=p.rot*Math.PI/180,cos=Math.cos(r),sin=Math.sin(r),s=p.scale||1;
 return [[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(([x,y])=>{
  const dx=(x-70)*s,dy=(y-215)*s;
  return[p.x+70+dx*cos-dy*sin,p.y+215+dx*sin+dy*cos]});
}
function titikSegmen(p,a,b){
 const vx=b[0]-a[0],vy=b[1]-a[1],L=vx*vx+vy*vy||1;
 let t=((p[0]-a[0])*vx+(p[1]-a[1])*vy)/L;t=Math.max(0,Math.min(1,t));
 return[a[0]+vx*t,a[1]+vy*t];
}
function kampuhBawahSVG(p){
 const bb=bboxLokal(p),penuh=(p.kind==='front'||p.kind==='back')?435:bb[3];
 if(bb[3]<penuh-8)return ''; // ini potongan atas, bawahnya tepi potongan
 const y=(p.kind==='front'||p.kind==='back')?420:bb[3]-2,h=kampuhBawah*4;
 return `<path d="M${bb[0]+4},${y} H${bb[2]-4} V${y+h} H${bb[0]+4} Z" fill="rgba(217,119,6,.35)" stroke="rgba(217,119,6,.7)" stroke-dasharray="5 4"/><text x="${(bb[0]+bb[2])/2}" y="${y+h-3}" text-anchor="middle" font-size="10" font-weight="700" fill="#9a4d00">kampuh bawah ${kampuhBawah} cm</text>`;
}
function jarakSVG(){
 const s=selected(); if(!s||!s.visible)return '';
 const A=sudutMeja(s);
 const asalS=s.asal||(clipsOf(s).length?s.kind:null); if(!asalS)return '';
 return pieces.filter(p=>p.visible&&p.id!==s.id&&(p.asal||(clipsOf(p).length?p.kind:null))===asalS).map(p=>{
  const B=sudutMeja(p);let best=null;
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const q=titikSegmen(A[i],B[j],B[(j+1)%4]),d=Math.hypot(A[i][0]-q[0],A[i][1]-q[1]);
   if(!best||d<best.d)best={d,a:A[i],b:q};
   const q2=titikSegmen(B[j],A[i],A[(i+1)%4]),d2=Math.hypot(B[j][0]-q2[0],B[j][1]-q2[1]);
   if(d2<best.d)best={d:d2,a:q2,b:B[j]};
  }
  const ax=A.map(q=>q[0]),ay=A.map(q=>q[1]),bx=B.map(q=>q[0]),by=B.map(q=>q[1]);const gapX=Math.max(0,Math.max(Math.min(...ax),Math.min(...bx))-Math.min(Math.max(...ax),Math.max(...bx)));const gapY=Math.max(0,Math.max(Math.min(...ay),Math.min(...by))-Math.min(Math.max(...ay),Math.max(...by)));const cm=Math.hypot(gapX,gapY)/4,mx=(best.a[0]+best.b[0])/2,my=(best.a[1]+best.b[1])/2;
  const dx=gapX/4,dy=gapY/4;const label=(dx<0.05&&dy<0.05)?'nempel / tumpang tindih':`jarak potongan ↔${dx.toFixed(1)} ↕${dy.toFixed(1)}${dx>0.05&&dy>0.05?' miring '+cm.toFixed(1):''} cm`;
  return `<line x1="${best.a[0]}" y1="${best.a[1]}" x2="${best.b[0]}" y2="${best.b[1]}" stroke="#146b5d" stroke-width="2"/><circle cx="${best.a[0]}" cy="${best.a[1]}" r="4.5" fill="#146b5d"/><circle cx="${best.b[0]}" cy="${best.b[1]}" r="4.5" fill="#146b5d"/><g><rect x="${mx-82}" y="${my-26}" width="164" height="24" rx="12" fill="#fff" stroke="#146b5d"/><text x="${mx}" y="${my-9}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#146b5d">${label}</text></g>`;
 }).join('');
}
function cutSVG(){
 if(tool!=='Potong')return '';
 const a=cut.ang*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a),L=380;
 const x1=cut.x-ux*L,y1=cut.y-uy*L,x2=cut.x+ux*L,y2=cut.y+uy*L;
 return `<g id="cutLine" style="cursor:move"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="26"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c62f22" stroke-width="2.5" stroke-dasharray="9 6"/></g>
 <g class="cutEnd" data-end="1" style="cursor:grab"><circle cx="${cut.x-ux*190}" cy="${cut.y-uy*190}" r="15" fill="#fff" stroke="#c62f22" stroke-width="2.5"/><text x="${cut.x-ux*190}" y="${cut.y-uy*190+5}" text-anchor="middle" font-size="15" fill="#c62f22">↻</text></g>
 <g class="cutEnd" data-end="2" style="cursor:grab"><circle cx="${cut.x+ux*190}" cy="${cut.y+uy*190}" r="15" fill="#fff" stroke="#c62f22" stroke-width="2.5"/><text x="${cut.x+ux*190}" y="${cut.y+uy*190+5}" text-anchor="middle" font-size="15" fill="#c62f22">↻</text></g>
 <g><rect x="${cut.x-52}" y="${cut.y-44}" width="104" height="26" rx="13" fill="#c62f22"/><text x="${cut.x}" y="${cut.y-26}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">✂ ${cut.ang.toFixed(1)}°</text></g>`;
}
function potongSekarang(){
 const p=selected(); if(!p)return;
 const a=cut.ang*Math.PI/180,nx=-Math.sin(a),ny=Math.cos(a); // normal garis di meja
 // ubah ke koordinat lokal pola (balik translate+rotate+scale)
 const r=-p.rot*Math.PI/180,cos=Math.cos(r),sin=Math.sin(r);
 const lnx=(nx*cos-ny*sin),lny=(nx*sin+ny*cos);
 const dx=cut.x-p.x,dy=cut.y-p.y;
 const lx=(dx*cos-dy*sin)/(p.scale||1),ly=(dx*sin+dy*cos)/(p.scale||1);
 const d=lnx*lx+lny*ly;
 snapshot();
 const q=structuredClone(p);q.id=nid();q.name=p.name+' (potongan)';
 p.clips=[...clipsOf(p),{nx:lnx,ny:lny,d}];delete p.clip; q.clips=[...clipsOf(q),{nx:-lnx,ny:-lny,d:-d}];delete q.clip;
 p.asal=p.asal||p.id;q.asal=p.asal;delete p.grup;delete q.grup;q.x+=nx*28;q.y+=ny*28; // geser hasil potongan biar kelihatan kebelah
 pieces.push(q);sel=q.id;render();
}

function lettersSVG(p){
 const c=calcPola();
 const T=(x,y,s,col='#c62f22')=>`<circle cx="${x}" cy="${y}" r="2.6" fill="#fff" stroke="${col}"/><text x="${x+4}" y="${y-3}" font-size="12" font-weight="700" fill="${col}">${s}</text>`;
 if(p.kind==='front'){
  const ox=-Math.min(c.sideWaistX,c.kx,c.mx)+2,oy=2,X=x=>(x+ox)*PS,Y=y=>(y+oy)*PS;
  const pts=[[c.sideWaistX,c.sideWaistY,'N'],[c.cfX,0,'O'],[0,c.yPinggul,'B'],[c.lebarPinggul,c.yPinggul,'F'],[c.cfX,c.yPinggul,'+0.5'],[0,c.yPesak,'C'],[c.lebarPesak,c.yPesak,'G'],[0,c.yLutut,'D'],[c.mx,c.yLutut,'M'],[c.lipatan,c.yLutut,'H'],[c.lx,c.yLutut,'L'],[c.kx,c.SI,'K'],[c.lipatan,c.SI,'I'],[c.jx,c.SI,'J'],[0,0,'A'],[0,c.SI,'E']];
  return pts.map(([x,y,s])=>T(X(x),Y(y),s)).join('')+`<text x="48" y="230" font-weight="700" font-size="15">DEPAN</text>`;
 }
 if(p.kind==='back'){
  const ox=-Math.min(c.uX,c.kBack,c.mBack)+2,oy=-Math.min(c.tY,c.uY)+2,X=x=>(x+ox)*PS,Y=y=>(y+oy)*PS;
  const pts=[[c.uX,c.uY,'U'],[c.tX,c.tY,'T'],[c.sX,c.yPinggul,'S'],[c.pX,c.yPinggul,'P'],[c.qX,c.yPinggul,'Q'],[c.rX,c.rY,'R'],[c.mBack,c.yLutut,"M'"],[c.backCrease,c.yLutut,'Pp'],[c.lBack,c.yLutut,"L'"],[c.kBack,c.SI,"K'"],[c.jBack,c.SI,"J'"]];
  return pts.map(([x,y,s])=>T(X(x),Y(y),s,'#2563a8')).join('')+`<text x="48" y="230" font-weight="700" font-size="15">BELAKANG</text>`;
 }
 return '';
}
function render(){ try{posisiDart()}catch(e){}
 $('tools').innerHTML=TOOLS.map(t=>`<button data-tool="${t.split(' ')[1]}" class="${tool===t.split(' ')[1]?'active':''}">${t}</button>`).join('')+(tool==='Potong'?'<button id="cutNow" class="active">✂ Potong sekarang</button>':'');
 $('tools2').innerHTML=`<button id="zin">⌕ ${Math.round(zoom*100)}%</button><button id="fit">⛶ Pas layar</button>
 <button id="tglGrid">${grid?'Kotak nyala':'Kotak mati'}</button><button id="tglSnap">${snap?'Nempel nyala':'Nempel mati'}</button>
 <button id="tglGuide">${guide?'Garis bantu nyala':'Garis bantu mati'}</button><button id="tglLetters">${letters?'Huruf nyala':'Huruf mati'}</button>
 <button id="undo" ${history.length?'':'disabled'}>↩ Urung</button><button id="redo" ${future.length?'':'disabled'}>↪ Ulang</button><button id="newPiece">+ Pola baru</button><button id="tglKampuh">${kampuhOn?'Kampuh nyala':'Kampuh mati'}</button><button id="kampuhCm">Kampuh ${kampuhCm} cm</button><button id="kampuhBawahBtn">Kampuh bawah ${kampuhBawah} cm</button><button id="resetMeja">↺ Pola awal</button>${selected()&&selected().grup?'<button id="lepasKunci">🔓 Lepas kunci</button>':''}`;
 document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;render()});
 $('hint').textContent=HINTS[tool];
 board.setAttribute('viewBox',`${360-360/zoom} ${260-260/zoom} ${720/zoom} ${520/zoom}`);
 document.querySelector('.boardWrap').classList.toggle('nogrid',!grid);
 board.innerHTML='<defs>'+pieces.filter(p=>p.visible&&clipsOf(p).length).map(p=>`<clipPath id="clip-${p.id}"><polygon points="${clipPoly(p)}"/></clipPath>`).join('')+'</defs>'+pieces.filter(p=>p.visible).map(p=>`
  <g class="piece ${p.id===sel?'sel':''}" data-id="${p.id}" transform="translate(${p.x},${p.y}) rotate(${p.rot} 70 215) scale(${p.scale})">
   <g ${clipsOf(p).length?`clip-path="url(#clip-${p.id})"`:``}>${kampuhOn?`<path d="${shape(p)}" fill="none" stroke="rgba(217,119,6,.45)" stroke-width="${kampuhCm*8}" stroke-linejoin="round"/>`:``}<path class="outline" d="${shape(p)}" fill="${p.kind==='back'?'rgba(120,180,190,.55)':p.kind==='front'?'rgba(240,180,140,.65)':'rgba(180,210,160,.6)'}" stroke="#2b2118" stroke-width="1.6"/>
   ${kampuhOn?kampuhBawahSVG(p):''}${guide?guides(p):''}
   ${darts(p,'kupnad')}${darts(p,'lipit')}
   ${letters?lettersSVG(p):''}${p.kind==='comp'?`<text x="6" y="-6" font-size="11" font-weight="700" fill="#2b2118">${p.name}</text>`:''}
  </g>${p.id===sel?`<line x1="70" y1="0" x2="70" y2="-34" stroke="#c62f22" stroke-dasharray="4 3"/><g class="rotHandle" data-id="${p.id}" style="cursor:grab"><circle cx="70" cy="-46" r="16" fill="#fff" stroke="#c62f22" stroke-width="2"/><text x="70" y="-40" text-anchor="middle" font-size="18" fill="#c62f22">↻</text></g><g><rect x="22" y="-92" width="96" height="26" rx="13" fill="#c62f22"/><text x="70" y="-74" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">↻ ${p.rot.toFixed(1)}°</text></g>`:''}
  </g>`).join('')+jarakSVG()+cutSVG()+(()=>{const s=selected();return s?`<g><rect x="12" y="12" width="230" height="30" rx="15" fill="#2b2118"/><text x="127" y="32" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${s.name}${s.grup?' 🔒 terkunci':''} · miring ${s.rot.toFixed(1)}°</text></g>`:''})();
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
 $('newPiece').onclick=()=>addComponent('Pola baru'); const lk=$('lepasKunci');if(lk)lk.onclick=()=>{snapshot();lepasGrup(selected());render()}; $('resetMeja').onclick=()=>{if(confirm('Balikin meja ke pola depan & belakang awal?')){localStorage.removeItem('pattern-jadi');location.reload()}}; $('kampuhBawahBtn').onclick=()=>{const v=parseFloat(prompt('Lebar kampuh bawah (cm):',kampuhBawah));if(v>=0)kampuhBawah=v;render()}; $('tglKampuh').onclick=()=>{kampuhOn=!kampuhOn;render()}; $('kampuhCm').onclick=()=>{const v=parseFloat(prompt('Lebar kampuh (cm):',kampuhCm));if(v>0)kampuhCm=v;render()};
 const c=$('cutNow'); if(c)c.onclick=potongSekarang;
}
function gabung(list){
 if(list.length<2){alert('Centang dulu minimal 2 potongan yang mau dikunci jaraknya bro.');return}
 const gid='g'+Date.now();
 list.forEach(p=>{p.grup=gid;p.checked=false});
 sel=list[0].id;render();
}
function lepasGrup(p){if(p.grup)pieces.forEach(q=>{if(q.grup===p.grup)delete q.grup})}
function addComponent(name){snapshot();const p={id:nid(),name,kind:'comp',x:60+Math.random()*180,y:60+Math.random()*60,rot:0,scale:1,visible:true,checked:false,kupnad:[],lipit:[]};pieces.push(p);sel=p.id;render()}
$('components').innerHTML=COMPONENTS.map(n=>`<button>+ ${n}</button>`).join('');
[...$('components').children].forEach((b,i)=>b.onclick=()=>addComponent(COMPONENTS[i]));
$('addKup').onclick=()=>{snapshot();selected().kupnad.push({id:nid(),x:65,length:52,width:2,angle:90});render()};
$('addLip').onclick=()=>{snapshot();selected().lipit.push({id:nid(),x:65,length:152,width:2,angle:91.7});render()};
$('mergeChecked').onclick=()=>{snapshot();gabung(pieces.filter(p=>p.checked))};
$('mergeVisible').onclick=()=>{snapshot();gabung(pieces.filter(p=>p.visible&&clipsOf(p).length&&(p.asal||p.kind)===(selected().asal||selected().kind)))};
$('save').onclick=()=>{localStorage.setItem('pattern-jadi',JSON.stringify(pieces));$('save').textContent='✓ Tersimpan';setTimeout(()=>$('save').textContent='▣ Simpan',1200)};
try{const s=JSON.parse(localStorage.getItem('pattern-jadi'));
 if(Array.isArray(s)&&s.length){
  const bersih=s.filter(p=>p&&p.kind&&isFinite(p.x)&&isFinite(p.y)&&p.x>-250&&p.x<850&&p.y>-250&&p.y<650)
   .map(p=>({kupnad:[],lipit:[],rot:0,scale:1,visible:true,checked:false,...p}));
  if(bersih.length&&bersih.some(p=>p.visible))pieces=bersih;
  else localStorage.removeItem('pattern-jadi');
 }}catch(e){localStorage.removeItem('pattern-jadi')}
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
   if(tool==='Potong'){sel=p.id;render();return}
   if(tool==='Kupnad'||tool==='Lipit'){const type=tool==='Kupnad'?'kupnad':'lipit';
     p[type].push({id:nid(),x:Math.max(15,Math.min(120,start.x-p.x)),length:type==='lipit'?152:52,width:2,angle:p.kind==='front'?91.7:90});render();return}
   const cx=p.x+70,cy=p.y+215,a0=Math.atan2(start.y-cy,start.x-cx)*180/Math.PI;const anggota=p.grup?pieces.filter(q=>q.grup===p.grup).map(q=>({q,x:q.x,y:q.y,rot:q.rot})):null;const move=ev=>{const q=pos(ev);if(tool==='Putar'){let r=or+Math.atan2(q.y-cy,q.x-cx)*180/Math.PI-a0;if(snap)r=Math.round(r/15)*15;const d=((r-or+180)%360+360)%360-180;if(anggota){const a=d*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);anggota.forEach(m=>{const dx=m.x+70-cx,dy=m.y+215-cy;m.q.x=cx+dx*cs-dy*sn-70;m.q.y=cy+dx*sn+dy*cs-215;m.q.rot=m.rot+d})}else p.rot=((r+180)%360+360)%360-180}else{let nx=ox+q.x-start.x,ny=oy+q.y-start.y;if(snap){nx=Math.round(nx/8)*8;ny=Math.round(ny/8)*8}if(anggota)anggota.forEach(m=>{m.q.x=m.x+nx-ox;m.q.y=m.y+ny-oy});else{p.x=nx;p.y=ny}}render()};
   const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up)};
   addEventListener('pointermove',move);addEventListener('pointerup',up);render()};
 });

 const cl=document.getElementById('cutLine');
 if(cl)cl.onpointerdown=e=>{e.preventDefault();e.stopPropagation();const s=pos(e),ox=cut.x,oy=cut.y;
  const move=ev=>{const q=pos(ev);cut.x=ox+q.x-s.x;cut.y=oy+q.y-s.y;render()};
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up)};
  addEventListener('pointermove',move);addEventListener('pointerup',up)};
 document.querySelectorAll('.cutEnd').forEach(el=>{el.onpointerdown=e=>{e.preventDefault();e.stopPropagation();
  const move=ev=>{const q=pos(ev);let ang=Math.atan2(q.y-cut.y,q.x-cut.x)*180/Math.PI;
   if(el.dataset.end==='1')ang+=180;
   if(snap)ang=Math.round(ang/5)*5;
   cut.ang=((ang+90)%180+180)%180-90;render()};
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up)};
  addEventListener('pointermove',move);addEventListener('pointerup',up)}});
 board.ondblclick=()=>{zoom=zoom>=2?1:zoom+0.4;render()};
 board.onwheel=e=>{e.preventDefault();zoom=Math.max(.5,Math.min(2.5,zoom+(e.deltaY<0?.1:-.1)));render()};
}
render();