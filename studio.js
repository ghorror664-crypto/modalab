"use strict";
const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q));
const board=$('#board'),ctx=board.getContext('2d'),pop=$('#pop'),KEY='moda.studio.v1',BOX=KEY+'.saved';
const names=['Sut rang','Qum','Gulobi','G‘isht','Bordo','Qora','Kulrang','Moviy','Ko‘k','Mavrak','Yashil'];
const colors=['#fffefa','#e2ceae','#dfa5b6','#bf6847','#7a2035','#28282c','#959599','#a7bed6','#283f68','#adb5a3','#214b40'];
const fresh=()=>({model:0,body:colors[0],trim:colors[0],link:true,fit:1,len:60,arm:33,pat:0,pocket:0,neck:0,ink:colors[4],brush:5,note:'',sides:[0,1].map(i=>({motif:i?1:0,url:'',xp:50,yp:41,scale:34,letter:'',face:0,typeink:colors[5],size:6,ypos:66,tx:50,marks:[]}))});
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))||f}catch{return f}};
let s=get(KEY,null);if(!s?.sides?.[1])s=fresh();
const q=()=>s.sides[side],painted=new Map(),historyBack=[],historyNext=[],files=new Map();
let side=0,pane=0,eraser=0,zoom=1,held=null,current=null,ready=false,drawId=0,notifyTime,storeTime,storeWarn=false;
const iconNames=['Futbolka','Hudi'];
function note(t){$('#status').hidden=false;$('#status').textContent=t;clearTimeout(notifyTime);notifyTime=setTimeout(()=>$('#status').hidden=true,3600)}
const select=(el,v)=>Array.from(el.querySelectorAll('button')).forEach((b,i)=>b.setAttribute('aria-pressed',i===v?'true':'false'));
const wire=(el,fn)=>Array.from(el.querySelectorAll('button')).forEach((b,i)=>b.onclick=()=>fn(i,b));
const cnv=n=>{let c=document.createElement('canvas');c.width=c.height=n;return c};
function readImg(url){if(files.has(url))return files.get(url);let im=new Image();im.src=url;files.set(url,im);return im}
const cloth=readImg('models.webp'),poppy=readImg('poppy.webp');
const choice=(k)=>$('.choices[data-k="'+k+'"]').children[s[k]].textContent;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const shade=(c,f)=>'#'+c.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*f).toString(16).padStart(2,'0')).join('');
function persist(){try{localStorage.setItem(KEY,JSON.stringify(s))}catch{if(!storeWarn){storeWarn=true;note('Brauzer xotirasi yetmadi. Eskizni PNG qilib yuklang.')}}}
function remember(){historyBack.push(JSON.stringify(s));if(historyBack.length>34)historyBack.shift();historyNext.length=0}
function change(fn){remember();fn();sync()}
function restore(from,to){if(!from.length)return;to.push(JSON.stringify(s));s=JSON.parse(from.pop());sync()}
$('#undo').onclick=()=>restore(historyBack,historyNext);
$('#redo').onclick=()=>restore(historyNext,historyBack);
document.addEventListener('keydown',e=>{if(pop.open||['TEXTAREA','INPUT'].includes(e.target.tagName))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}});
function shape(index){
 const hoodie=s.model===1,xsz=[.84,.955,1][s.fit],ysz=.79+.0026*s.len;
 const id=[index,s.model,s.body,s.trim,s.pat,s.fit,s.len,s.arm,s.pocket,s.neck].join('/');
 if(painted.has(id))return painted.get(id);
 if(painted.size>=4)painted.delete(painted.keys().next().value);
 const product=cnv(1080),g=product.getContext('2d'),img=cnv(1080),fabric=img.getContext('2d');
 const shift=540-540*xsz,top=(1-ysz)*540;
 fabric.setTransform(1080/627*xsz,0,0,1080/627*ysz,shift,top);
 const part=cnv(627),pg=part.getContext('2d');
 pg.drawImage(cloth,index*627,hoodie?627:0,627,627,0,0,627,627);
 if(hoodie||s.arm===33){fabric.drawImage(part,0,0)}
 else{
  for(let x=0;x<627;x++){
   let edge=clamp((Math.abs(x-313)-134)/46,0,1);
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
 if(s.pat){
  g.save();g.globalAlpha=.32;g.strokeStyle=parseInt(s.body.slice(1,3),16)<90?colors[0]:colors[5];g.lineWidth=2;
  for(let i=0;i<671;i+=25){g.beginPath();g.moveTo(0,i);g.lineTo(630,i);if(s.pat===2){g.moveTo(i,0);g.lineTo(i,660)}g.stroke()}
  g.restore()
 }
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
function render(i,dest){
 const t=s.sides[i],{product,img}=shape(i);
 dest.resetTransform();dest.clearRect(0,0,1080,1080);dest.globalCompositeOperation='source-over';dest.drawImage(product,0,0);
 const overlay=cnv(1080),g=overlay.getContext('2d'),scale=t.scale*10.8;
 const pic=t.motif===0?poppy:t.motif===2?readImg(t.url):null;
 if(pic&&pic.complete&&pic.naturalWidth){let f=scale/Math.max(pic.naturalWidth,pic.naturalHeight),w=f*pic.naturalWidth,h=f*pic.naturalHeight;g.drawImage(pic,10.8*t.xp-w/2,10.8*t.yp-h/2,w,h)}
 if(t.letter){
  g.font=(t.face===2?'bold ':'')+t.size*10.8+'px '+(t.face===0?'Moda, Georgia, serif':'Studio, Arial, sans-serif');
  g.fillStyle=t.typeink;g.textAlign='center';g.textBaseline='middle';g.fillText(t.letter,t.tx*10.8,t.ypos*10.8,555)
 }
 const layer=cnv(1080),ink=layer.getContext('2d');ink.lineCap=ink.lineJoin='round';
 for(const mark of t.marks){ink.lineWidth=mark.width;ink.strokeStyle=mark.c;ink.globalCompositeOperation=mark.erase?'destination-out':'source-over';ink.stroke(new Path2D(mark.path))}
 g.drawImage(layer,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=.7;g.globalCompositeOperation='multiply';const art=cnv(1080);art.getContext('2d').drawImage(overlay,0,0);
 g.drawImage(img,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(art,0,0);g.drawImage(img,0,0);dest.drawImage(overlay,0,0)
}
function redraw(){cancelAnimationFrame(drawId);if(ready)drawId=requestAnimationFrame(()=>render(side,ctx))}
function togglePane(ix){
 pane=ix;select($('#tabs'),ix);all('#panes section').forEach((p,i)=>p.hidden=i!==ix);
 board.classList.toggle('pencil',ix===4);board.style.cursor=ix===4?'crosshair':ix===2||ix===3?'grab':'default';
}
function sync(){
 select($('#model'),s.model);select($('#sides'),side);select($('#tools'),eraser);select($('#motifs'),q().motif);
 $('#extra').hidden=!!s.model;
 all('[data-k]').forEach(g=>select(g,s[g.dataset.k]));
 all('[data-each]').forEach(g=>select(g,q()[g.dataset.each]));
 all('.sideLabel').forEach(el=>el.textContent=side?'Orqa tomoni':'Old tomoni');
 all('.swatches').forEach(g=>{let k=g.dataset.color,c=k==='typeink'?q().typeink:s[k];select(g,colors.indexOf(c));g.querySelector('input').value=c});
 $('#colorname').textContent=names[colors.indexOf(s.body)]||s.body;
 $('#armout').textContent=s.arm<32?'Qisqa':s.arm<68?'O‘rtacha':'Uzun';
 $('#lenout').textContent=s.len<38?'Qisqa':s.len<76?'Oddiy':'Uzun';
 $('#brushout').textContent=s.brush+' px';
 for(let k of ['arm','len','brush','note'])if($('#'+k).value!==String(s[k]))$('#'+k).value=s[k];
 for(let k of ['xp','yp','scale','ypos','size','letter'])if($('#'+k).value!==String(q()[k]))$('#'+k).value=q()[k];
 $('#clean').disabled=!q().marks.length;
 $('#adjust').hidden=q().motif===1;
 $('#undo').disabled=!historyBack.length;$('#redo').disabled=!historyNext.length;
 if(q().url){let im=readImg(q().url);if(!im.complete)im.onload=redraw}
 clearTimeout(storeTime);storeTime=setTimeout(persist,200);redraw()
}
function bind(el,set){
 let first=true;
 el.oninput=()=>{if(first)remember();first=false;set(el.value);sync()};
 el.onblur=el.onchange=()=>{first=true}
}
wire($('#model'),i=>{if(i!==s.model)change(()=>{s.model=i;side=0})});
wire($('#tabs'),i=>{togglePane(i);let u=new URL(location.href);u.hash=['kiyim','rang','bezak','yozuv','chizish','izoh'][i];try{history.replaceState(null,'',u)}catch{}});
wire($('#sides'),i=>{side=i;sync()});
wire($('#tools'),i=>{eraser=i;sync()});
wire($('#motifs'),i=>change(()=>{q().motif=i;if(i===0)Object.assign(q(),{xp:50,yp:41,scale:34})}));
all('[data-k]').forEach(el=>wire(el,i=>change(()=>{s[el.dataset.k]=i;if(['neck','pocket'].includes(el.dataset.k))side=0})));
all('[data-each]').forEach(el=>wire(el,i=>change(()=>q()[el.dataset.each]=i)));
for(let k of ['arm','len','brush','note'])bind($('#'+k),v=>s[k]=k==='note'?v:+v);
for(let k of ['scale','xp','yp','ypos','size','letter'])bind($('#'+k),v=>q()[k]=k==='letter'?v:+v);
for(const well of all('.swatches')){
 let key=well.dataset.color;
 let pick=c=>{if(key==='typeink')q().typeink=c;else{s[key]=c;if(key==='body'&&s.link)s.trim=c;if(key==='trim')s.link=false;if(key==='ink')eraser=0}};
 colors.forEach((color,i)=>{let b=document.createElement('button');b.style.setProperty('--dye',color);b.setAttribute('aria-label',names[i]);b.title=names[i];b.onclick=()=>change(()=>pick(color));well.appendChild(b)});
 let c=document.createElement('input');c.type='color';c.title='Boshqa rang';c.setAttribute('aria-label',c.title);well.appendChild(c);bind(c,pick)
}
$('#unify').onclick=()=>change(()=>{s.link=true;s.trim=s.body});
$('#clean').onclick=()=>change(()=>q().marks=[]);
$('#reset').onclick=()=>change(()=>{s=fresh();s.sides[0].motif=1;s.sides[0].url='';side=0;setZoom(1);togglePane(0)});
function setZoom(n){zoom=clamp(n,.65,2);board.style.transform='scale('+zoom+')';$('#ratio').textContent=Math.round(zoom*100)+'%';$('#out').disabled=zoom<=.65;$('#in').disabled=zoom>=2}
$('#in').onclick=()=>setZoom(zoom+.15);$('#out').onclick=()=>setZoom(zoom-.15);$('#ratio').onclick=()=>setZoom(1);
function point(e){let r=board.getBoundingClientRect();return [Math.round((e.clientX-r.left)*1080/r.width),Math.round((e.clientY-r.top)*1080/r.height)]}
board.onpointerdown=e=>{
 if(held||!ready||e.button!==0||![2,3,4].includes(pane))return;
 if((pane===2&&q().motif===1)||(pane===3&&!q().letter))return;
 e.preventDefault();let [x,y]=point(e);board.setPointerCapture(e.pointerId);remember();
 held={mode:pane,id:e.pointerId,x,y,ox:pane===2?q().xp:q().tx,oy:pane===2?q().yp:q().ypos};
 if(pane===4){current={width:eraser?Math.max(30,s.brush*3):s.brush*2,c:s.ink,erase:eraser,path:'M'+x+' '+y+'l.1 0'};q().marks.push(current)}redraw()
};
board.onpointermove=e=>{
 if(!held||held.id!==e.pointerId)return;let [x,y]=point(e);
 if(held.mode===4){current.path+='L'+x+' '+y}else{let a=Math.round(held.ox+(x-held.x)/10.8),b=Math.round(held.oy+(y-held.y)/10.8);if(held.mode===2){q().xp=clamp(a,12,88);q().yp=clamp(b,14,90)}else{q().tx=clamp(a,12,88);q().ypos=clamp(b,15,92)}}redraw()
};
board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{if(held?.id===e.pointerId){held=null;current=null;sync()}};
$('#choose').onclick=()=>$('#upload').click();
$('#upload').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return;
 if(!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>15*1024*1024){note('15 MB gacha PNG, JPG yoki WebP tanlang.');return}
 const url=URL.createObjectURL(f);try{
 const im=new Image();im.src=url;await im.decode();let scale=Math.min(1,900/Math.max(im.naturalWidth,im.naturalHeight)),c=cnv(1);c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 let src=c.toDataURL('image/webp',.9);await readImg(src).decode();change(()=>{Object.assign(q(),{url:src,motif:2,scale:36,xp:50,yp:42})});note('Rasm qo‘shildi. Uni barmoq bilan suring.')
 }catch{note('Bu rasmni ochib bo‘lmadi. Boshqa fayl tanlang.')}finally{URL.revokeObjectURL(url)}
};
function modal(which,title){
 $('#heading').textContent=title;
 for(let key of ['export','saved','guide'])$('#'+key).hidden=which!==key;
 if(!pop.open)pop.showModal()
}
$('#help').onclick=()=>modal('guide','Qo‘llanma');
$('#close').onclick=()=>pop.close();
pop.addEventListener('click',e=>{if(e.target===pop){let r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pop.close()}});
let pngURL;
$('#save').onclick=async()=>{
 if(!ready)return;
 const btn=$('#save');btn.disabled=true;btn.setAttribute('aria-busy','true');
 try{
  await Promise.all(s.sides.filter(t=>t.motif===2).map(t=>readImg(t.url).decode()));
  const cv=$('#result'),d=cv.getContext('2d'),a=cnv(1080);d.fillStyle='#f9f7f2';d.fillRect(0,0,2000,1480);d.fillStyle='#261f1c';d.font='72px Moda,serif';d.textAlign='left';d.fillText('ModaLab',82,111);
  d.textAlign='right';d.font='38px Studio,Arial';d.fillText(iconNames[s.model],1910,100);
  for(let i=0;i<2;i++){render(i,a.getContext('2d'));d.drawImage(a,60+965*i,138,910,910);d.textAlign='center';d.fillText(i?'Orqasi':'Oldi',515+i*965,1098)}
  d.fillRect(80,1141,1840,2);d.textAlign='left';d.font='35px Studio,Arial';
  const ds=[choice('fit')+' bichim',s.body,s.link?'':'Yeng '+s.trim,choice('pat'),s.model?'':choice('neck')+' yoqa'];
  d.fillText(ds.filter(Boolean).join('    /    '),80,1210,1840);d.font='32px Studio,Arial';
  let line='',y=1274;
  for(let w of s.note.trim().split(/\s+/)){let t=(line+' '+w).trim();if(d.measureText(t).width>1820&&line){d.fillText(line,80,y,1820);y+=43;line=w}else line=t}d.fillText(line,80,y,1820);
  d.fillStyle='#67635d';d.font='28px Studio,Arial';d.fillText('Eskiz asosida mato va aniq o‘lchamlarni tikuvchi bilan kelishing.',80,1432);
  if(pngURL)URL.revokeObjectURL(pngURL);const png=await new Promise(r=>cv.toBlob(r,'image/png'));if(!png)throw Error('export');
  pngURL=URL.createObjectURL(png);$('#png').href=pngURL;$('#savedtext').textContent='PNG faylida old va orqa ko‘rinish hamda izoh saqlanadi.';$('#keepsake').disabled=false;
  modal('export','Eskiz tayyor')
 }catch{note('Rasmni saqlashda xatolik. Sahifani yangilab qayta urining.')}
 finally{btn.setAttribute('aria-busy','false');btn.disabled=false}
};
$('#keepsake').onclick=()=>{
 try{const cv=cnv(288);cv.getContext('2d').drawImage(board,0,0,288,288);let arr=get(BOX,[]);
 const item={state:s,preview:cv.toDataURL('image/webp',.78),side};
 arr.unshift(item);localStorage.setItem(BOX,JSON.stringify(arr));$('#savedtext').textContent='Eskiz shu qurilmadagi «Eskizlarim» bo‘limiga saqlandi.';$('#keepsake').disabled=true}
 catch{$('#savedtext').textContent='Brauzerda bo‘sh joy yetarli emas. PNG faylini yuklab oling.'}
};
$('#gallery').onclick=()=>{
 const arr=get(BOX,[]),box=$('#saved');box.replaceChildren();
 if(!arr.length){let p=document.createElement('p');p.textContent='Hali eskiz saqlanmadi. «Saqlash» tugmasi orqali shu yerga eskiz qo‘sha olasiz.';box.append(p)}
 arr.forEach((rec,i)=>{let b=document.createElement('button'),pic=readImg(rec.preview);pic.alt='';b.append(pic.cloneNode(),document.createTextNode(iconNames[rec.state.model]+' '+(arr.length-i)));b.onclick=()=>{pop.close();change(()=>{s=JSON.parse(JSON.stringify(rec.state));side=rec.side;togglePane(0);setZoom(1)})};box.appendChild(b)});
 modal('saved','Eskizlarim')
};
window.addEventListener('pagehide',persist);
togglePane(Math.max(0,['kiyim','rang','bezak','yozuv','chizish','izoh'].indexOf(location.hash.slice(1))));
sync();$('#save').disabled=true;
Promise.all([cloth.decode(),poppy.decode(),document.fonts.ready]).then(()=>{
 ready=true;$('#loading').hidden=true;$('#save').disabled=false;sync()
}).catch(()=>{$('#loading').textContent='Kiyim yuklanmadi. Sahifani qayta oching.'});
