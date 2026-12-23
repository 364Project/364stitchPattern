// Bagian 3: file .json + halaman 1 Pola & Ukuran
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
  return `<g transform="translate(80,8) scale(0.95)"><path d="${shape(front)}" fill="rgba(240,180,140,.65)" stroke="#2b2118" stroke-width="1.6"/>${darts(front,'lipit')}<text x="45" y="230" font-weight="700">DEPAN</text></g><g transform="translate(395,8) scale(0.95)"><path d="${shape(back)}" fill="rgba(120,180,190,.55)" stroke="#2563a8" stroke-width="1.6"/>${darts(back,'kupnad')}<text x="45" y="230" font-weight="700">BELAKANG</text></g>`;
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
 return `<g transform="translate(235,28) scale(0.85)">${g.slice(1,Math.min(step,10)+1).join('')}</g>`;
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