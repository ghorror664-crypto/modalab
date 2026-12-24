'use strict';
const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q));
const board=$('#board'),ctx=board.getContext('2d'),pop=$('#pop'),KEY='moda.studio.v1',BOX=KEY+'.saved';
const names=['Sut rang','Qum','Gulobi','G‘isht','Bordo','Qora','Kulrang','Moviy','Ko‘k','Mavrak','Yashil'];
const colors=['#fffefa','#e2ceae','#dfa5b6','#bf6847','#7a2035','#28282c','#959599','#a7bed6','#283f68','#adb5a3','#214b40'];
const fresh=()=>({
  model:0,body:colors[0],trim:colors[0],link:true,fit:1,width:100,len:60,arm:33,
  pat:0,patternColor:colors[5],spacing:25,strength:32,pocket:0,neck:0,ink:colors[4],
  brush:5,stroke:0,mirrorInk:false,note:'',
  sides:[0,1].map(i=>({
    motif:i?1:0,url:'',xp:50,yp:41,scale:34,turn:0,mask:0,flip:false,
    letter:'',face:0,typeink:colors[5],size:6,ypos:66,tx:50,textTurn:0,outline:false,marks:[]
  }))
});
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))||f}catch{return f}};
function migrate(saved){
  const def=fresh();
  if(!saved?.sides?.[1])return def;
  const sides=def.sides.map((b,i)=>({...b,...saved.sides[i]}));
  if(saved.pat&&!saved.patternColor&&parseInt(saved.body.slice(1,3),16)<90)def.patternColor=colors[0];
  return {...def,...saved,sides};
}
// A snapshot keeps image data URLs by reference. Existing strokes are
// immutable once the pointer lifts. Erasing adds a reversible mask stroke.
function snapshot(d){return {...d,sides:d.sides.map(t=>({...t,marks:t.marks.slice()}))}}
let s=migrate(get(KEY,null));
const q=()=>s.sides[side],painted=new Map(),historyBack=[],historyNext=[],files=new Map();
let side=0,pane=0,eraser=0,zoom=1,ready=false,notifyTime,storeTime,storeWarn=false;
let is3d=true, tailoring=false, orbitMode=false, spinning=false, wide=false;
const iconNames=['Futbolka','Hudi'];
function note(t){$('#status').hidden=false;$('#status').textContent=t;clearTimeout(notifyTime);notifyTime=setTimeout(()=>$('#status').hidden=true,2600)}
const select=(el,v)=>Array.from(el.querySelectorAll('button')).forEach((b,i)=>pressed(b,i===v));
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(!!on));
const wire=(el,fn)=>Array.from(el.querySelectorAll('button')).forEach((b,i)=>b.onclick=()=>fn(i,b));
const cnv=n=>{let c=document.createElement('canvas');c.width=c.height=n;return c};
function readImg(url){
  if(files.has(url))return files.get(url);
  if(files.size>=9)files.delete(files.keys().next().value);
  let im=new Image();im.src=url;files.set(url,im);return im;
}
const cloth=readImg('models.webp'),poppy=readImg('poppy.webp');
const choice=(k)=>$('.choices[data-k="'+k+'"]').children[s[k]].textContent;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const shade=(c,f)=>'#'+c.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*f).toString(16).padStart(2,'0')).join('');
const fitScale=()=>[.84,.955,1][s.fit];
const cutScale=()=>fitScale()*s.width/100;
const maxWidth=()=>Math.min(110,Math.floor(101/fitScale()));
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(s))}
  catch{if(!storeWarn){storeWarn=true;note('Brauzer xotirasi yetmadi. Eskizni PNG qilib yuklang.')}}
}
function remember(){historyBack.push(snapshot(s));if(historyBack.length>34)historyBack.shift();historyNext.length=0}
function change(fn){remember();fn();sync()}
function restore(from,to){if(!from.length)return;stopSpin();to.push(snapshot(s));s=from.pop();sync()}
$('#undo').onclick=()=>restore(historyBack,historyNext);
$('#redo').onclick=()=>restore(historyNext,historyBack);
document.addEventListener('keydown',e=>{
  if(pop.open||['TEXTAREA','INPUT'].includes(e.target.tagName))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}
  if(e.key==='Escape'){if(wide)setWide(false);else if(tailoring)toggleSize(false);else stopSpin()}
});
function fabricPattern(g){
  const step=s.spacing;
  g.save();
  g.globalAlpha=s.strength/100;g.strokeStyle=g.fillStyle=s.patternColor;
  g.lineWidth=Math.max(1.6,step/12);
  g.beginPath();
  for(let i=0;i<670;i+=step){
    if(s.pat===1||s.pat===2){g.moveTo(0,i);g.lineTo(630,i)}
    if(s.pat===2||s.pat===5){g.moveTo(i,0);g.lineTo(i,630)}
    if(s.pat===3){
      for(let j=0;j<670;j+=step){
        let x=j+(i/step%2)*step/2;
        g.moveTo(x+step*.15,i);g.arc(x,i,step*.15,0,Math.PI*2);
      }
    }
  }
  if(s.pat===4){
    for(let i=-640;i<1300;i+=step*1.42){
      g.moveTo(i,0);g.lineTo(i+640,640);g.moveTo(i,0);g.lineTo(i-640,640);
    }
  }
  if(s.pat===3)g.fill();else g.stroke();
  g.restore();
}


function shape(index){
 const hoodie=s.model===1,xsz=cutScale(),ysz=.79+.0026*s.len;
 const id=[index,s.model,s.body,s.trim,s.pat,s.fit,s.len,s.arm,s.pocket,s.neck,s.width,s.patternColor,s.spacing,s.strength].join('/');
 if(painted.has(id))return painted.get(id);
 if(painted.size>=2)painted.delete(painted.keys().next().value);
 const product=cnv(1080),g=product.getContext('2d'),img=cnv(1080),fabric=img.getContext('2d');
 const shift=540-540*xsz,top=(1-ysz)*540;
 fabric.setTransform(1080/627*xsz,0,0,1080/627*ysz,shift,top);
 const part=cnv(627),pg=part.getContext('2d');
 pg.drawImage(cloth,index*627,hoodie?627:0,627,627,0,0,627,627);
 if(hoodie||s.arm===33){fabric.drawImage(part,0,0)}
 else{
  for(let x=0;x<627;x++){
   let edge=clamp((Math.abs(x-313)-173)/41,0,1);
   let f=1+(s.arm-33)*.0052*edge;
   fabric.drawImage(part,x,0,1,627,x,133*(1-f),1,627*f)
  }
 }
 g.setTransform(1080/627*xsz,0,0,1080/627*ysz,shift,top);
 g.fillStyle=s.body;g.fillRect(-120,-110,900,900);
 if(s.trim!==s.body){
  g.fillStyle=s.trim;
  for(let i=0;i<2;i++){
   g.save();if(i){g.translate(627,0);g.scale(-1,1)}
   const seam=hoodie?'M0 130 L90 213 Q185 267 168 363 Q136 517 165 624 L0 624Z':'M0 80 L97 157 Q172 176 166 331 L148 425 L0 490Z';
   g.fill(new Path2D(seam));g.restore()
  }
 }
 if(s.pat)fabricPattern(g);
 if(!hoodie){
  if(s.neck&&index===0){
   g.save();g.fillStyle=shade(s.body,.69);
   g.fill(new Path2D('M247 42 Q312 64 380 41 L316 133Z'));
   g.strokeStyle=shade(s.trim,.79);g.lineWidth=13;g.stroke(new Path2D('M243 40 L315 130 L382 40'));
   if(s.neck===2){
    g.fillStyle=shade(s.trim,.89);g.fillRect(303,105,22,95);
    for(let k=0;k<2;k++){g.save();if(k){g.translate(627,0);g.scale(-1,1)}g.fillStyle=shade(s.trim,.94);g.shadowColor='rgba(10,8,8,.35)';g.shadowBlur=6;g.shadowOffsetY=4;g.fill(new Path2D('M252 29 Q220 41 215 47 L231 146 L312 98 Q271 78 252 29Z'));g.restore()}
    for(let y of [132,164,189]){g.fillStyle=shade(s.trim,.68);g.beginPath();g.arc(314,y,4,0,7);g.fill()}
   }
   g.restore()
  }
  if(s.pocket&&!index){
   g.save();g.translate(s.pocket===1?361:187,208);
   g.strokeStyle=shade(s.body,.7);g.fillStyle=s.body;g.shadowColor='rgba(0,0,0,.2)';g.shadowOffsetY=2;g.shadowBlur=4;
   let p=new Path2D('M0 0H79V79L41 91 0 79Z');g.fill(p);g.stroke(p);g.setLineDash([3,2]);g.stroke(new Path2D('M4 9H75V76L41 87 4 76Z'));g.restore()
  }
 }
 g.resetTransform();g.globalCompositeOperation='multiply';g.drawImage(img,0,0);g.globalCompositeOperation='destination-in';g.drawImage(img,0,0);
 const value={product,img};painted.set(id,value);return value
}


// Reuse the buffers while painting. The camera redraws independently of
// fabric and art so a turn never re-decodes an upload or rebuilds a texture.
const overlay=cnv(1080),layer=cnv(1080),mask=cnv(1080);
const sheets=[cnv(1080),cnv(1080)];
const view=window.createStudioView($('#model3d'));
const stage=$('#stage'),object=$('#object');
let dirty=3,queued=0,settle=0,gesture=null,lastSpin=0;
function drawDecal(g,t,pic){
  if(!pic||!pic.complete||!pic.naturalWidth)return;
  g.save();
  const w=pic.naturalWidth,h=pic.naturalHeight;
  const diameter=t.scale*10.8,cut=t.motif===2?t.mask:0;
  g.translate(10.8*t.xp,10.8*t.yp);g.rotate(t.turn*Math.PI/180);
  if(t.flip)g.scale(-1,1);
  let f=diameter/Math.max(w,h);
  if(cut){
    const r=diameter*.5;
    g.beginPath();
    if(cut===1){g.arc(0,0,r,0,Math.PI*2);f=diameter/Math.min(w,h)}
    else{
      g.arc(0,-diameter*.10,diameter*.40,Math.PI,2*Math.PI);
      g.lineTo(diameter*.40,r);g.lineTo(-diameter*.40,r);g.closePath();
      f=Math.max(.8*diameter/w,diameter/h);
    }
    g.clip();
  }
  g.drawImage(pic,-w*f/2,-h*f/2,w*f,h*f);g.restore();
}
function render(i,dest){
  const t=s.sides[i],{product,img}=shape(i);
  dest.resetTransform();dest.clearRect(0,0,1080,1080);
  dest.globalCompositeOperation='source-over';dest.drawImage(product,0,0);
  const g=overlay.getContext('2d'),ink=layer.getContext('2d');
  g.save();g.clearRect(0,0,1080,1080);
  const pic=t.motif===0?poppy:t.motif===2?readImg(t.url):null;
  drawDecal(g,t,pic);
  if(t.letter){
    g.save();g.translate(t.tx*10.8,t.ypos*10.8);g.rotate(t.textTurn*Math.PI/180);
    g.font=(t.face===2?'bold ':'')+t.size*10.8+'px '+(t.face===0?'Moda, Georgia, serif':'Studio, Arial, sans-serif');
    g.textAlign='center';g.textBaseline='middle';
    if(t.outline){
      g.lineJoin='round';g.lineWidth=Math.max(2,t.size*.72);
      g.strokeStyle=parseInt(t.typeink.slice(1,3),16)>145?colors[5]:colors[0];
      g.strokeText(t.letter,0,0,560);
    }
    g.fillStyle=t.typeink;g.fillText(t.letter,0,0,560);g.restore();
  }
  ink.clearRect(0,0,1080,1080);
  for(const mark of t.marks){
    ink.save();ink.lineCap=ink.lineJoin='round';
    ink.lineWidth=mark.width;ink.strokeStyle=mark.c;
    ink.globalCompositeOperation=mark.erase?'destination-out':'source-over';
    if(!mark.erase&&mark.kind===1){ink.globalAlpha=.46;ink.lineWidth*=2.2}
    if(!mark.erase&&mark.kind===2)ink.setLineDash([ink.lineWidth*2,ink.lineWidth*1.8]);
    const stroke=new Path2D(mark.path);ink.stroke(stroke);
    if(mark.reflect){ink.translate(1080,0);ink.scale(-1,1);ink.stroke(stroke)}
    ink.restore();
  }
  g.drawImage(layer,0,0);
  const m=mask.getContext('2d');m.clearRect(0,0,1080,1080);m.drawImage(overlay,0,0);
  g.globalAlpha=.69;g.globalCompositeOperation='multiply';g.drawImage(img,0,0);
  g.globalAlpha=1;g.globalCompositeOperation='destination-in';
  g.drawImage(mask,0,0);g.drawImage(img,0,0);g.restore();
  dest.drawImage(overlay,0,0);
}
function redraw(bits=3){
  dirty|=bits;
  if(ready&&!queued)queued=requestAnimationFrame(flush);
}
function refreshMaps(){
  view.setShape(s);
  for(let i=0;i<2;i++)if(dirty&(1<<i)){
    render(i,sheets[i].getContext('2d'));
    view.texture(i,sheets[i]);
  }
  dirty=0;
}
function flush(now) {
  queued=0;
  if(spinning){
    view.angle(view.yaw+Math.min(50,now-lastSpin)*.00058,view.pitch);
    lastSpin=now;updateFacing();
  }
  if(is3d){
    if(dirty)refreshMaps();
    view.draw(spinning||!!gesture);
  }else if(dirty){render(side,ctx);dirty=0}
  if(spinning&&!document.hidden)redraw(0);
}
view.canvas.addEventListener('studio-ready',()=>redraw());
view.canvas.addEventListener('webglcontextlost',()=>{setView(false);note('2D rejimi yoqildi. Eskizingiz saqlandi.')});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSpin();persist()}});



const editing=()=>pane===2||pane===3||pane===4;
const hasSubject=()=>pane===4||(pane===2&&q().motif!==1)||(pane===3&&!!q().letter);
function togglePane(ix,byTap=false){
  const again=ix===pane;
  if(again&&byTap&&phone.matches){chooseSheet(true,true);return}
  stopSpin();if(tailoring) setZoom(1,0,0);
  tailoring=false;orbitMode=false;
  pane=ix;select($('#tabs'),ix);all('#panes section').forEach((p,i)=>p.hidden=i!==ix);
  all('.paneTitle').forEach((el,i)=>el.hidden=i!==ix);
  chooseSheet(again,byTap);
  updateTools();
}
function updateTools(){
  const tools=editing()&&hasSubject(),turning=orbitMode||!tools;
  stage.closest('.workspace').classList.toggle('edit',tools);
  stage.querySelector('canvas:not([hidden])')?.setAttribute('title',turning?(is3d?'Aylantirish uchun suring':'Suring yoki kattalashtiring'):pane===4?'Mato ustiga chizing':'Surib joylashtiring');
  stage.dataset.tool=turning?'turn':pane===4?'ink':'move';
  $('#orbit').hidden=$('#editMode').hidden=!tools;
  $('#orbit span').textContent=is3d?'Aylantirish':'Ko‘rinish';
  $('#editMode span').textContent=pane===4?(eraser?'O‘chirish':'Chizish'):pane===2?'Bezak':'Yozuv';
  pressed($('#orbit'),turning);pressed($('#editMode'),!turning);
  $('#hint').textContent=tools?'':tailoring?'Tutqichlarni torting':spinning?'To‘xtatish uchun teging':zoom>1.05?
    'Ikki barmoq bilan suring':is3d?'Aylantirish uchun suring':'Ikki barmoq bilan kattalashtiring';
  $('#handles').hidden=$('#manualSize').hidden=!tailoring;
  pressed($('#sizeMode'),tailoring);
  $('#sizeMode').lastChild.nodeValue=tailoring?'Tayyor':'Qo‘lda sozlash';
  if(tailoring)placeHandles();
}
function sync(bits=3){
  select($('#model'),s.model);select($('#sides'),side);select($('#tools'),eraser);select($('#motifs'),q().motif);
  $('#extra').hidden=!!s.model;
  all('[data-k]').forEach(g=>select(g,s[g.dataset.k]));
  all('[data-each]').forEach(g=>select(g,q()[g.dataset.each]));
  all('.sideLabel').forEach(el=>el.textContent=side?'Orqa tomoni':'Old tomoni');
  all('.swatches').forEach(g=>{
    let k=g.dataset.color,c=k==='typeink'?q().typeink:s[k];select(g,colors.indexOf(c));
    g.querySelector('input').value=c;
    g.querySelector('.custom').classList.toggle('picked',!colors.includes(c));
    g.querySelector(".custom").style.setProperty("--custom-dye",colors.includes(c)?"var(--surface)":c);
  });
  $('#colorname').textContent=names[colors.indexOf(s.body)]||s.body;
  $('#armout').textContent=s.arm<32?'Qisqa':s.arm<68?'O‘rtacha':'Uzun';
  $('#lenout').textContent=s.len<38?'Qisqa':s.len<76?'Oddiy':'Uzun';
  $('#brushout').textContent=s.brush+' px';
  $('#width').max=maxWidth();s.width=clamp(s.width,78,maxWidth());$('#widthout').textContent=s.width+'%';
  for(let k of ['arm','len','brush','note','width','spacing','strength'])if($('#'+k).value!==String(s[k]))$('#'+k).value=s[k];
  for(let k of ['xp','yp','scale','ypos','size','letter','turn','textTurn'])if($('#'+k).value!==String(q()[k]))$('#'+k).value=q()[k];
  $('#turnout').textContent=q().turn+'°';$('#textTurnout').textContent=q().textTurn+'°';
  pressed($('#mirrorInk'),s.mirrorInk);pressed($('#flip'),q().flip);pressed($('#outline'),q().outline);
  $('#patternOptions').hidden=!s.pat;$('#clean').disabled=!q().marks.length;
  $('#adjust').hidden=q().motif===1;$('#masks').hidden=q().motif!==2;
  all('.copySide').forEach(btn=>btn.disabled=!hasSubject()||pane===4&&!q().marks.length);
  $('#undo').disabled=!historyBack.length;$('#redo').disabled=!historyNext.length;
  for(const t of s.sides)if(t.motif===2&&t.url){let im=readImg(t.url);if(!im.complete)im.onload=()=>redraw()}
  renderFields();updateTools();
  clearTimeout(storeTime);storeTime=setTimeout(persist,260);
  if(bits)redraw(bits);
}
function bind(el,set){
  let first=true;
  el.oninput=()=>{stopSpin();if(first)remember();first=false;set(el.value);sync()};
  el.onblur=el.onchange=()=>{first=true};
}
wire($('#model'),i=>{if(i!==s.model)change(()=>{s.model=i;side=0;if(tailoring)faceTo(0);else resetView()})});
wire($('#tabs'),i=>{
  togglePane(i,true);sync(0);
  let u=new URL(location.href);u.hash=['kiyim','rang','bezak','yozuv','chizish','izoh'][i];
  try{history.replaceState(null,'',u)}catch{}

});
wire($('#views'),i=>setView(!!i));
wire($('#sides'),i=>{faceTo(i);sync(is3d?0:3)});
wire($('#tools'),i=>{eraser=i;startEditing();sync(0)});
wire($('#motifs'),i=>change(()=>{startEditing();q().motif=i;if(i===0)Object.assign(q(),{xp:50,yp:41,scale:34,turn:0,flip:false})}));
all('[data-k]').forEach(el=>wire(el,i=>change(()=>{
  const k=el.dataset.k;
  s[k]=i;
  if(k==='fit')s.width=100;
  if(k==='stroke'){eraser=0;startEditing()}
  if(k==='neck'||k==='pocket')faceTo(0);
})));
all('[data-each]').forEach(el=>wire(el,i=>change(()=>{startEditing();q()[el.dataset.each]=i})));
for(let k of ['arm','len','brush','note','width','spacing','strength'])bind($('#'+k),v=>s[k]=k==='note'?v:+v);
for(let k of ['scale','xp','yp','ypos','size','letter','turn','textTurn'])bind($('#'+k),v=>{startEditing();q()[k]=k==='letter'?v:+v});
for(const well of all('.swatches')){
  let key=well.dataset.color;
  let pick=c=>{
    if(key==='typeink')q().typeink=c;
    else{s[key]=c;if(key==='body'&&s.link)s.trim=c;if(key==='trim')s.link=false;if(key==='ink'){eraser=0;startEditing()}}
  };
  colors.forEach((color,i)=>{
    let b=document.createElement('button');b.style.setProperty('--dye',color);
    b.setAttribute('aria-label',names[i]);b.title=names[i];b.onclick=()=>change(()=>pick(color));well.appendChild(b);
  });
  let c=document.createElement('input');c.type='color';c.title='Boshqa rang';c.setAttribute('aria-label',c.title);const custom=document.createElement('span');custom.className='custom';custom.append(c);well.appendChild(custom);bind(c,pick);
}
$('#unify').onclick=()=>change(()=>{s.link=true;s.trim=s.body});
$('#clean').onclick=()=>change(()=>q().marks=[]);
$('#reset').onclick=()=>change(()=>{
  s=fresh();s.sides[0].motif=1;eraser=0;side=0;resetView();togglePane(0);
  note('Yangi eskiz ochildi. Ortga qaytarish mumkin.');
});
$('#motifCenter').onclick=()=>change(()=>Object.assign(q(),{xp:50,yp:45,turn:0}));
$('#textCenter').onclick=()=>change(()=>Object.assign(q(),{tx:50,ypos:50,textTurn:0}));
$('#flip').onclick=()=>change(()=>q().flip=!q().flip);
$('#outline').onclick=()=>change(()=>q().outline=!q().outline);
$('#mirrorInk').onclick=()=>change(()=>{s.mirrorInk=!s.mirrorInk;startEditing()});
all('.copySide').forEach(el=>el.onclick=()=>change(()=>{
  const other=s.sides[1-side],t=q();
  const keys=pane===2?['motif','url','xp','yp','scale','turn','mask','flip']:
    pane===3?['letter','tx','ypos','size','face','typeink','textTurn','outline']:['marks'];
  for(let k of keys)other[k]=k==='marks'?t[k].slice():t[k];
  faceTo(1-side);
  note('Nusxa qo‘shildi. Ortga qaytarish mumkin.');
}));
function startEditing(){stopSpin();orbitMode=false;updateTools()}
$('#editMode').onclick=startEditing;
$('#orbit').onclick=()=>{orbitMode=true;updateTools()};
function placeHandles(){
  let w=cutScale(),h=.79+.0026*s.len;
  const at=(key,x,y)=>{
    const el=$('[data-axis="'+key+'"]');
    el.hidden=key==='arm'&&!!s.model;
    el.style.left=(50+100*x*w/627)+'%';el.style.top=clamp(50+(y-311)*h*100/627,5,94)+'%';
  };
  at('width',-153,398);at('len',0,575);
  at('arm',231,133+211*(1+(s.arm-33)*.0052));
}
function toggleSize(on){
  stopSpin();tailoring=on;
  if(on){faceTo(0);setZoom(.93,0,0)}else setZoom(1,0,0);
  sync(is3d?0:3);
}
$('#sizeMode').onclick=()=>toggleSize(!tailoring);
let panX=0,panY=0;
function setZoom(n,x=panX,y=panY){
  zoom=clamp(n,.60,3.2);
  stage.classList.toggle('magnified',zoom>1.05||Math.abs(y)>.04);
  const lim=Math.max(0,(zoom-1)*.5+.17);
  panX=clamp(x,-lim,lim);panY=clamp(y,-lim,lim);
  object.style.transform='translate('+100*panX+'%,'+100*panY+'%) scale('+zoom+')';
  $('#ratio').textContent=Math.round(zoom*100)+'%';
  $('#zoomMenu').setAttribute('aria-label','Masshtab '+$('#ratio').textContent);
  $('#out').disabled=zoom<=.60;$('#in').disabled=zoom>=3.2;
  updateTools();
}
$('#in').onclick=()=>setZoom(zoom+.15);
$('#out').onclick=()=>setZoom(zoom-.15);
$('#ratio').onclick=()=>setZoom(1,0,0);
$('#recenter').onclick=resetView;
function updateFacing(){
  let visible=Number(Math.cos(view.yaw)<0);
  if(side!==visible){side=visible;sync(0)}
}
function faceTo(i){
  stopSpin();side=i;
  view.angle(i*Math.PI,0);
  if(is3d)redraw(0);else redraw(3);
  select($('#sides'),i);
}
function setView(on){
  stopSpin();is3d=on;board.hidden=on;view.canvas.hidden=!on;
  select($('#views'),on?1:0);$('#spin').disabled=!on;
  if(on&&Number(Math.cos(view.yaw)<0)!==side)view.angle(side*Math.PI,0);
  setZoom(tailoring?.93:1,0,0);redraw();
}
function setWide(on){
  wide=on;document.body.classList.toggle('wide',wide);
  pressed($('#expand'),wide);
  $('#expand').title=wide?'To‘liq ekrandan chiqish':'To‘liq ekran';
  $('#expand').setAttribute('aria-label',$('#expand').title);
  for(const el of [$('.inspector'),$('header')])el.inert=on;
  if(on) setLens(false);
  $('#expand').focus({preventScroll:true});
}
$('#expand').onclick=()=>setWide(!wide);
function stopSpin(){
  if(!spinning)return;
  spinning=false;pressed($('#spin'),false);$('#spin').title='Avtomatik aylantirish';
  $('#spin').setAttribute('aria-label',$('#spin').title);updateTools();redraw(0);
}
$('#spin').onclick=()=>{
  if(spinning){stopSpin();return}
  if(!ready||!is3d)return;
  if(tailoring)toggleSize(false);
  lastSpin=performance.now();spinning=true;orbitMode=true;
  pressed($('#spin'),true);$('#spin').title='Aylanishni to‘xtatish';
  $('#spin').setAttribute('aria-label',$('#spin').title);updateTools();redraw(0);
};
function resetView(){
  stopSpin();tailoring=false;setZoom(1,0,0);view.angle(side*Math.PI-(is3d?.32:0),is3d?-.085:0);
  redraw(0);
}
view.canvas.addEventListener('keydown',e=>{
  if(e.key.startsWith('Arrow')){
    e.preventDefault();stopSpin();tailoring=false;
    view.angle(view.yaw+(e.key==='ArrowLeft'?-.18:e.key==='ArrowRight'?.18:0),
      view.pitch+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0));
    updateFacing();updateTools();redraw(0);
  }
});



// Pointer states are exclusive. A second finger upgrades the current
// interaction into one pinch without creating a phantom dot or undo step.
const touches=new Map();
const deltaAngle=rad=>Math.atan2(Math.sin(rad),Math.cos(rad));
const degree=a=>Math.round(deltaAngle(a*Math.PI/180)*180/Math.PI);
let prevTap=null;
function inkPoint(e){
  const r=object.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  if(x<0||x>1||y<0||y>1)return null;
  const h=is3d?view.pick(x,y):{side,x:1080*x,y:1080*y};
  if(!h)return null;
  h.x=Math.round(h.x);h.y=Math.round(h.y);return h;
}
function pinchInfo(){
  const [p,q]=touches.values(),dx=q.x-p.x,dy=q.y-p.y;
  return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,dist:Math.max(12,Math.hypot(dx,dy)),theta:Math.atan2(dy,dx)};
}
function beginPinch(){
  const old=gesture,kind=old?.kind==='move'?'pinch-art':'pinch-camera';
  if(old?.kind==='ink'&&old.start&&!old.moved){
    s.sides[old.face].marks.pop();historyBack.pop();redraw(1<<old.face);
  }
  const a=pinchInfo(),r=object.getBoundingClientRect(),k=r.width/zoom;
  const t=q();
  gesture={kind,a,k,z:zoom,px:panX,py:panY,
    dx:(a.x-r.left-r.width/2)/k,dy:(a.y-r.top-r.height/2)/k,
    scale:pane===2?t.scale:t.size,rotation:pane===2?t.turn:t.textTurn,
    x:pane===2?t.xp:t.tx,y:pane===2?t.yp:t.ypos,
    saved:kind==='pinch-art'&&old.saved};
  prevTap=null;
}
function startMark(g,h){
  if(!h)return;
  if(!g.start){
    g.face=h.side;g.start=true;remember();
    g.mark={width:eraser?Math.max(30,s.brush*3):s.brush*2,c:s.ink,erase:eraser,kind:s.stroke,reflect:s.mirrorInk,path:''};
    s.sides[g.face].marks.push(g.mark);
  }
  if(h.side!==g.face){g.prev=null;return}
  const separate=!g.prev||Math.hypot(g.prev.x-h.x,g.prev.y-h.y)>210;
  g.mark.path+=(separate?'M':'L')+h.x+' '+h.y+(separate?'l.1 0':'');
  g.prev=h;redraw(1<<g.face);
}
stage.addEventListener('pointerdown',e=>{
  if(!ready||e.button!==0||touches.size>=2)return;
  e.preventDefault();
  stopSpin();
  stage.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touches.size===2){beginPinch();return}
  const axis=e.target.closest('[data-axis]')?.dataset.axis;
  const r=object.getBoundingClientRect(),want=stage.dataset.tool;
  const kind=axis?'tailor':e.shiftKey?'pan':want==='turn'?(is3d?'turn':'pan'):want;
  const t=q(),g=gesture={kind,axis,id:e.pointerId,x:e.clientX,y:e.clientY,begin:performance.now(),
    k:r.width,px:panX,py:panY,yaw:view.yaw,pitch:view.pitch,size:s[axis],moved:false,
    ax:pane===2?t.xp:t.tx,ay:pane===2?t.yp:t.ypos};
  if(kind==='ink')startMark(g,inkPoint(e));
  if(kind==='move')g.hit=inkPoint(e);
  if(kind==='turn'||kind==='pan')stage.classList.add('grabbed');
});
stage.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId)||!gesture)return;
  const g=gesture;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touches.size===2){
    const a=pinchInfo(),ratio=a.dist/g.a.dist,dx=(a.x-g.a.x)/g.k,dy=(a.y-g.a.y)/g.k;
    if(g.kind==='pinch-art'){
      if(!g.saved){remember();g.saved=true}
      const t=q(),ang=degree(g.rotation+deltaAngle(a.theta-g.a.theta)*180/Math.PI);
      if(pane===2){t.scale=clamp(Math.round(g.scale*ratio),8,78);t.turn=ang}
      else{t.size=clamp(Math.round(g.scale*ratio),2,18);t.textTurn=ang}
      moveArt(g.x+dx*100/zoom,g.y+dy*100/zoom);
    }else{
      const scale=clamp(g.z*ratio,.6,3.2);
      setZoom(scale,g.px+dx+g.dx*(1-scale/g.z),g.py+dy+g.dy*(1-scale/g.z));
    }
    return;
  }
  if(g.id!==e.pointerId)return;
  let dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.moved&&Math.hypot(dx,dy)<2)return;
  g.moved=true;
  if(g.kind==='turn'){
    if(tailoring){tailoring=false;updateTools()}
    view.angle(g.yaw+dx*4.7/g.k,g.pitch-dy*3.2/g.k);
    updateFacing();redraw(0);
  }else if(g.kind==='pan'){
    setZoom(zoom,g.px+zoom*dx/g.k,g.py+zoom*dy/g.k);
  }else if(g.kind==='tailor'){
    if(!g.saved){remember();g.saved=true}
    if(g.axis==='width')s.width=clamp(Math.round(g.size-dx/g.k*410/fitScale()),78,maxWidth());
    if(g.axis==='len')s.len=clamp(Math.round(g.size+dy/g.k*900),0,100);
    if(g.axis==='arm')s.arm=clamp(Math.round(g.size+dy/g.k*570),0,100);
    placeHandles();redraw(3);
  }else if(g.kind==='ink'){
    const h=inkPoint(e);
    if(h)startMark(g,h);else g.prev=null;
  }else if(g.kind==='move'){
    if(!g.saved){remember();g.saved=true}
    const h=inkPoint(e);
    if(h&&g.hit&&h.side===side&&g.hit.side===side){
      dx=(h.x-g.hit.x)*g.k/1080;dy=(h.y-g.hit.y)*g.k/1080;
    }
    moveArt(g.ax+100*dx/g.k,g.ay+100*dy/g.k);
  }
});
function moveArt(x,y){
  const t=q(),u=clamp(Math.round(x),12,88);
  if(pane===2){t.xp=u;t.yp=clamp(Math.round(y),14,90)}
  else{t.tx=u;t.ypos=clamp(Math.round(y),15,92)}
  redraw(1<<side);
}
function lift(e){
  if(!touches.delete(e.pointerId))return;
  const g=gesture;
  if(!g)return;
  if(touches.size){
    // Require a new touch after pinch. A stray remaining finger must not
    // turn the model or draw a line across the design.
    if(g.kind==='pinch-art'||g.kind==='pinch-camera')gesture={kind:'wait'};
    sync();return;
  }
  gesture=null;stage.classList.remove('grabbed');
  if(g.kind==='turn'||g.kind==='pan'){
    if(!g.moved&&e.type==='pointerup'&&performance.now()-g.begin<300){
      if(prevTap&&performance.now()-prevTap.t<310&&Math.hypot(g.x-prevTap.x,g.y-prevTap.y)<32){
        resetView();prevTap=null;
      }else prevTap={x:g.x,y:g.y,t:performance.now()};
    }else prevTap=null;
    redraw(0);
  }else sync();
}
for(const k of ['pointerup','lostpointercapture','pointercancel'])stage.addEventListener(k,lift);
stage.addEventListener('wheel',e=>{
  if(!ready||tailoring)return;
  e.preventDefault();
  const r=object.getBoundingClientRect(),rel=zoom/r.width,z=clamp(zoom*Math.exp(-e.deltaY*.0015),.6,3.2);
  setZoom(z,panX+(e.clientX-r.left-r.width/2)*rel*(1-z/zoom),panY+(e.clientY-r.top-r.height/2)*rel*(1-z/zoom));
},{passive:false});
for(const handle of all('[data-axis]')){
  handle.addEventListener('keydown',e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    const key=handle.dataset.axis,d=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
    change(()=>s[key]=clamp(s[key]+d*(key==='width'?1:4),key==='width'?78:0,key==='width'?maxWidth():100));
  });
}


$('#choose').onclick=()=>$('#upload').click();
$('#upload').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return;
 if(!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>15*1024*1024){note('15 MB gacha PNG, JPG yoki WebP tanlang.');return}
 const url=URL.createObjectURL(f);try{
 const im=new Image();im.src=url;await im.decode();let scale=Math.min(1,900/Math.max(im.naturalWidth,im.naturalHeight)),c=cnv(1);c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 let src=c.toDataURL('image/webp',.9);await readImg(src).decode();change(()=>{startEditing();Object.assign(q(),{url:src,motif:2,scale:36,xp:50,yp:42,turn:0,mask:0,flip:false})});note('Rasm qo‘shildi. Uni barmoq bilan suring.')
 }catch{note('Bu rasmni ochib bo‘lmadi. Boshqa fayl tanlang.')}finally{URL.revokeObjectURL(url)}
};
function modal(which,title){
 stopSpin();
 $('#heading').textContent=title;
 for(let key of ['export','saved','guide'])$('#'+key).hidden=which!==key;
 if(!pop.open)pop.showModal()
}
$('#help').onclick=()=>modal('guide','Qo‘llanma');
$('#close').onclick=()=>pop.close();
pop.addEventListener('click',e=>{if(e.target===pop){let r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pop.close()}});


let pngURL=null,exportId=0;
function sheetOutput(cv){
  cv.width=2000;cv.height=1480;
  const d=cv.getContext('2d');
  d.fillStyle='#f9f7f2';d.fillRect(0,0,2000,1480);d.fillStyle='#261f1c';
  d.font='72px Moda,serif';d.textAlign='left';d.fillText('ModaLab',82,111);
  d.textAlign='right';d.font='38px Studio,Arial';d.fillText(iconNames[s.model],1910,100);
  for(let i=0;i<2;i++){
    d.drawImage(sheets[i],60+965*i,138,910,910);
    d.textAlign='center';d.fillText(i?'Orqasi':'Oldi',515+i*965,1098);
  }
  d.fillRect(80,1141,1840,2);d.textAlign='left';d.font='35px Studio,Arial';
  const ds=[choice('fit')+' bichim',s.body,s.link?'':'Yeng '+s.trim,choice('pat'),s.model?'':choice('neck')+' yoqa'];
  d.fillText(ds.filter(Boolean).join('    /    '),80,1210,1840);d.font='32px Studio,Arial';
  let line='',y=1274;
  for(let w of s.note.trim().split(/\s+/)){
    let t=(line+' '+w).trim();
    if(d.measureText(t).width>1820&&line){d.fillText(line,80,y,1820);y+=43;line=w}else line=t;
  }
  d.fillText(line,80,y,1820);
  d.fillStyle='#67635d';d.font='28px Studio,Arial';
  d.fillText('Eskiz asosida mato va aniq o‘lchamlarni tikuvchi bilan kelishing.',80,1432);
}
function renderOutput(cv){
  cv.width=cv.height=1600;
  const d=cv.getContext('2d');
  view.draw(false,1520);
  d.fillStyle='#ece9e3';d.fillRect(0,0,1600,1600);
  d.shadowColor='#493e3633';d.shadowBlur=44;d.shadowOffsetY=25;
  d.drawImage(view.canvas,60,60,1480,1480);
  view.draw();
}
async function savePicture(which){
  const id=++exportId,link=$('#png'),status=$('#savedtext'),cv=$('#result');
  select($('#formats'),which);
  cv.setAttribute('aria-label',which?'Tanlangan burchakdan 3D tasvir':'Kiyimning old va orqa ko‘rinishi');
  link.removeAttribute('href');link.setAttribute('aria-disabled','true');status.textContent='Rasm tayyorlanmoqda…';
  if(which)renderOutput(cv);else sheetOutput(cv);
  const png=await new Promise(r=>cv.toBlob(r,'image/png'));
  if(id!==exportId)return;
  if(!png)throw Error('export');
  if(pngURL)URL.revokeObjectURL(pngURL);
  pngURL=URL.createObjectURL(png);
  link.download=which?'ModaLab-3D.png':'ModaLab-eskiz.png';
  link.href=pngURL;link.removeAttribute('aria-disabled');
  status.textContent=which?'Tanlangan burchakdan 3D ko‘rinish. PNG, 1600 × 1600.':'Oldi, orqasi va izoh birga saqlanadi. PNG, 2000 × 1480.';
}
wire($('#formats'),i=>savePicture(i).catch(()=>$('#savedtext').textContent='Rasmni tayyorlab bo‘lmadi. Boshqa ko‘rinishni tanlang.'));
$('#save').onclick=async()=>{
  if(!ready)return;
  stopSpin();
  const btn=$('#save');btn.disabled=true;btn.setAttribute('aria-busy','true');
  try{
    await Promise.all(s.sides.filter(t=>t.motif===2).map(t=>readImg(t.url).decode()));
    dirty=3;refreshMaps();if(is3d)view.draw();
    $('#keepsake').disabled=false;await savePicture(0);
    modal('export','Eskiz tayyor');
  }catch{note('Rasmni saqlashda xatolik. Sahifani yangilab qayta urining.')}
  finally{btn.setAttribute('aria-busy','false');btn.disabled=false}
};
$('#keepsake').onclick=()=>{
  try{
    const cv=cnv(288);cv.getContext('2d').drawImage(is3d?view.canvas:board,0,0,288,288);
    const arr=get(BOX,[]);
    const item={state:s,preview:cv.toDataURL('image/webp',.78),side,is3d,yaw:view.yaw,pitch:view.pitch};
    arr.unshift(item);localStorage.setItem(BOX,JSON.stringify(arr));
    $('#savedtext').textContent='Eskiz shu qurilmadagi «Eskizlarim» bo‘limiga saqlandi.';
    $('#keepsake').disabled=true;
  }catch{$('#savedtext').textContent='Brauzerda bo‘sh joy yetarli emas. PNG faylini yuklab oling.'}
};
$('#gallery').onclick=()=>{
  const arr=get(BOX,[]),box=$('#saved');box.replaceChildren();
  if(!arr.length){
    let p=document.createElement('p');
    p.textContent='Hali eskiz saqlanmadi. «Saqlash» tugmasi orqali shu yerga eskiz qo‘sha olasiz.';box.append(p);
  }
  arr.forEach((rec,i)=>{
    const b=document.createElement('button'),pic=new Image();pic.src=rec.preview;pic.alt='';
    b.append(pic,document.createTextNode(iconNames[rec.state.model]+' '+(arr.length-i)));
    b.onclick=()=>{pop.close();change(()=>{
      s=migrate(rec.state);side=rec.side||0;togglePane(0);
      view.angle(rec.yaw??(side*Math.PI-.32),rec.pitch??-.085);setView(rec.is3d??true);
    })};
    box.appendChild(b);
  });
  modal('saved','Eskizlarim');
};

// The canvas and the settings scroll independently. The same six panels
// and the same live design remain mounted across device rotations.
const phone=matchMedia('(max-width:52rem) and (orientation:portrait), (max-width:42rem)');
const shell=$('main'),panel=$('#panes'),pull=$('#pull'),lens=$('#zoomMenu');
let sheet='normal',lastSheet='normal',dragBar=null,skipTap=false;
const toolsNav=all('#tabs button');
toolsNav.forEach((tab,i)=>{
  const target=all('#panes section')[i];
  target.id='panel-'+i;tab.setAttribute('aria-controls',target.id);
});
function sizeSheet(val){
  sheet=val;
  const mobile=phone.matches, folded=mobile&&sheet==='folded';
  if(!folded&&mobile)lastSheet=sheet;
  shell.dataset.sheet=mobile?sheet:'normal';
  panel.inert=folded;
  pull.title=sheet==='tall'?'Panelni kichraytirish':'Panelni kengaytirish';
  pull.setAttribute('aria-label',pull.title);
  toolsNav.forEach((tab,i)=>{
    tab.setAttribute('aria-expanded',String(i===pane&&!folded));
    pressed(tab,i===pane);
  });
  if(folded&&document.activeElement===pull)toolsNav[pane].focus({preventScroll:true});
}
function chooseSheet(again,byTap){
  setLens(false);
  if(phone.matches&&byTap&&again&&sheet!=='folded'){
    sizeSheet('folded');return;
  }
  if(!again||!byTap)panel.scrollTop=0;
  sizeSheet(byTap&&phone.matches?lastSheet:'normal');
}
pull.onclick=e=>{
  if(skipTap&&e.detail){skipTap=false;return}
  sizeSheet(sheet==='tall'?'normal':'tall');
};
pull.addEventListener('pointerdown',e=>{
  if(e.button||!phone.matches)return;
  skipTap=false;
  pull.setPointerCapture(e.pointerId);
  dragBar={id:e.pointerId,y:e.clientY,height:$('.inspector').offsetHeight};
});
pull.addEventListener('pointermove',e=>{
  if(!dragBar||e.pointerId!==dragBar.id)return;
  const change=dragBar.y-e.clientY;
  if(!skipTap&&Math.abs(change)<5)return;
  skipTap=true;
  const px=clamp(dragBar.height+change,40,shell.clientHeight*.62);
  shell.style.setProperty('--pulled',px+'px');
});
function finishPull(e){
  if(!dragBar||e.pointerId!==dragBar.id)return;
  const dy=dragBar.y-e.clientY;dragBar=null;
  shell.style.removeProperty('--pulled');
  if(e.type==='pointerup'&&skipTap&&Math.abs(dy)>24){
    sizeSheet(dy>0?'tall':sheet==='tall'&&-dy<shell.clientHeight*.31?'normal':'folded');
  }
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])pull.addEventListener(k,finishPull);
pull.addEventListener('keydown',e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault();sizeSheet(e.key==='ArrowUp'?'tall':'normal');
  }
});
function setLens(on){
  lens.setAttribute('aria-expanded',String(on));
  $('.bottomtools').classList.toggle('opened',on);
}
lens.onclick=()=>setLens(lens.getAttribute('aria-expanded')!=='true');
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.bottomtools')&&lens.getAttribute('aria-expanded')==='true')setLens(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('.bottomtools'))setLens(false)});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||pop.open)return;
  if(lens.getAttribute('aria-expanded')==='true'){setLens(false);lens.focus();e.stopImmediatePropagation()}
  else if(!wide&&!tailoring&&!spinning&&phone.matches&&sheet!=='folded'){sizeSheet('folded');toolsNav[pane].focus()}
},true);
phone.addEventListener('change',()=>{setLens(false);sizeSheet('normal')});
// A slim progress mark shows that below-the-fold controls are available,
 // including inside mobile webviews which suppress native scrollbars.
const inspector=panel.parentElement;
function markScroll(){
  const h=panel.clientHeight,n=panel.scrollHeight;
  if(!phone.matches||h<30||n-h<2){inspector.style.removeProperty('--thumb-h');return}
  const length=Math.max(20,(h-8)*h/n);
  const position=panel.offsetTop+4+Math.min(1,Math.max(0,panel.scrollTop/(n-h)))*(h-8-length);
  inspector.style.setProperty('--thumb-y',position.toFixed(1)+'px');
  inspector.style.setProperty('--thumb-h',length.toFixed(1)+'px');
}
panel.addEventListener('scroll',markScroll,{passive:true});
if('ResizeObserver' in window){
  const observeControls=new ResizeObserver(markScroll);
  observeControls.observe(panel);
  for(const el of all('#panes section'))observeControls.observe(el);
}
const ranges=all('input[type=range]');
function renderFields(){
  for(const el of ranges){
    const percent=100*(+el.value-Number(el.min))/(Number(el.max)-Number(el.min));
    el.style.setProperty('--fill',percent+'%');
  }
  $('.history').classList.toggle('empty',!historyBack.length&&!historyNext.length);
}
$('#extra').addEventListener('toggle',()=>{
  if($('#extra').open&&pane===0)$('#extra').scrollIntoView({block:'nearest',inline:'nearest'});
});
panel.addEventListener('focusin',e=>{
  if(!phone.matches||!e.target.matches('textarea,input[type=text]'))return;
  if(window.visualViewport&&window.visualViewport.height<570)sizeSheet('tall');
  e.target.scrollIntoView({block:'nearest',inline:'nearest'});
});
if(window.visualViewport){
  const trackKeyboard=()=>{
    const editingField=document.activeElement?.matches('textarea,input[type=text]');
    const small=editingField&&visualViewport.height<window.innerHeight*.8;
    if(small)document.body.style.setProperty('--available',visualViewport.height+'px');
    else document.body.style.removeProperty('--available');
    if(editingField&&phone.matches)document.activeElement.scrollIntoView({block:'nearest',inline:'nearest'});
  };
  visualViewport.addEventListener('resize',trackKeyboard);
  panel.addEventListener('focusout',()=>document.body.style.removeProperty('--available'));
}


window.addEventListener('pagehide',persist);
togglePane(Math.max(0,['kiyim','rang','bezak','yozuv','chizish','izoh'].indexOf(location.hash.slice(1))));
sync(0);$('#save').disabled=true;
Promise.all([cloth.decode(),poppy.decode(),document.fonts.ready]).then(()=>{
  ready=true;$('#loading').hidden=true;$('#save').disabled=false;sync();
}).catch(()=>{$('#loading').textContent='Kiyim yuklanmadi. Sahifani qayta oching.'});

