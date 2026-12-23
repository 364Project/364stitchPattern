// Bagian 1: ukuran, rumus, bentuk pola
// ===== Ukuran awal (sambungkan ke halaman 1 di sini) =====
let M={Sl:103,Is:81,Hg:98,Wbg:88,Hw:44,lipit:2,kup1:2,kup2:2.5};
let uid=10; const nid=()=>'p'+(++uid);
let pieces=[
 {id:'back',name:'Celana Belakang',kind:'back',x:390,y:35,rot:0,scale:1,visible:true,checked:false,kupnad:[{id:nid(),x:52,length:52,width:M.kup1,angle:90},{id:nid(),x:82,length:52,width:M.kup2,angle:90}],lipit:[]},
 {id:'front',name:'Celana Depan',kind:'front',x:90,y:35,rot:0,scale:1,visible:true,checked:false,kupnad:[],lipit:[{id:nid(),x:62,length:150,width:M.lipit,angle:91.7}]}
];
const COMPONENTS=['Kantong Saku Depan Bawah','Kantong Saku Depan Atas','Kantong Saku Belakang Bobok','Lapisan Saku Depan Bobok','Lapisan Saku Depan Atas','Lapisan Golbi','Ban Pinggang Kanan','Lapisan Golbi','Ban Pinggang Kiri','Kolong Sabuk','Lapisan Bobok','Bobok','Golbi'];
let tool='Geser',sel='front',zoom=1,grid=true,guide=true,letters=true,snap=true,cut={x:360,y:270,ang:0},history=[],future=[];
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

 if(p.kind==='comp'){
  const n=(p.name||'').toLowerCase(),W=M.Wbg;
  if(n.includes('ban pinggang'))return `M2,2 H${W*2+8} V34 H2 Z M2,18 H${W*2+8}`;
  if(n.includes('kolong'))return `M2,2 H162 V18 H2 Z M42,2 V18 M82,2 V18 M122,2 V18`;
  if(n.includes('golbi')&&n.includes('lapisan'))return `M2,2 H26 V88 Q26,104 12,104 H2 Z`;
  if(n.includes('golbi'))return `M2,2 H30 V84 Q30,104 14,104 H2 Z`;
  if(n.includes('bobok')&&!n.includes('kantong')&&!n.includes('lapisan'))return `M2,2 H62 V18 H2 Z`;
  if(n.includes('lapisan')&&n.includes('depan'))return `M16,2 H82 V126 Q82,142 64,142 H46 Q28,142 28,124 V82 L60,36 Q46,16 16,8 Z M34,80 L64,38`;
  if(n.includes('lapisan saku')||n.includes('lapisan bobok'))return `M2,2 H74 V42 H2 Z`;
  if(n.includes('kantong')&&n.includes('atas'))return `M14,2 H86 V104 Q86,132 50,132 Q14,132 14,104 Z`;
  if(n.includes('kantong'))return `M2,2 H74 V108 Q74,136 38,136 Q2,136 2,108 Z`;
  return `M5,5 H95 V75 Q95,105 60,105 H5 Z`;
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