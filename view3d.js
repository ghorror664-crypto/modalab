'use strict';

window.createStudioView=function createStudioView(canvas){
  // Orthographic view. A shared projection for drawing and picking keeps
  // the stylus aligned at any zoom, camera pitch and viewport density.
  const cache=new Map(), pixels=[null,null], stride=13;
  let gl, gpu, mesh, screen, stamp='', size=0, fallback;
  let yaw=-.32, pitch=-.085, didProject=false, base;
  const {sin,cos,min,max,abs}=Math;
  const vshader=`
  attribute vec3 aPos, aNorm;
  attribute vec4 aMaterial;
  attribute vec3 aEdge;
  uniform vec4 uAngle;
  varying vec4 uv;
  varying float inner;
  varying float back,illum;
  vec3 turn(vec3 p) {
    float z=p.z*uAngle.x-p.x*uAngle.y;
    return vec3(p.x*uAngle.x+p.z*uAngle.y,p.y*uAngle.z-z*uAngle.w,
                p.y*uAngle.w+z*uAngle.z);
  }
  void main(){
    vec3 p=turn(aPos), n=normalize(turn(aNorm));
    gl_Position=vec4(p.x/313.5,-p.y/313.5,-p.z/580.,1.);
    uv=aMaterial.z>.5 ? vec4(aEdge.xy,aMaterial.xy) : vec4(aMaterial.xy,aEdge.xy);
    back=mix(aMaterial.z,1.-aMaterial.z,aEdge.z);
    float light=dot(n,vec3(-.49,-.57,.66));
    illum=(.765+.295*max(light,0.)+.058*abs(n.z)+.058*pow(1.-min(1.,abs(n.z)),3.))*aMaterial.w;
    inner=1.-smoothstep(-.21,.04,n.z);
  }`;
  const fshader=`
  precision mediump float;
  uniform sampler2D uFront, uRear;
  uniform vec3 uCloth;
  varying vec4 uv;
  varying float inner;
  varying float back,illum;
  void main(){
    vec4 c=mix(texture2D(uFront,uv.xy),texture2D(uRear,uv.zw),back);
    gl_FragColor=vec4(mix(mix(uCloth,c.rgb,c.a)*illum,mix(uCloth,c.rgb,.63*c.a)*(.34+.68*illum),inner),1.);
  }`;
  function makeGL(){
    gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
    if(!gl)return;
    const shader=(kind,src)=>{
      const obj=gl.createShader(kind);
      gl.shaderSource(obj,src);gl.compileShader(obj);
      if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj));
      return obj;
    };
    const pr=gl.createProgram();
    for(let sh of [shader(gl.VERTEX_SHADER,vshader),shader(gl.FRAGMENT_SHADER,fshader)]){
      gl.attachShader(pr,sh);gl.deleteShader(sh);
    }
    gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    for(const [key,n,offset] of [['aPos',3,0],['aNorm',3,3],['aMaterial',4,6],['aEdge',3,10]]){
      const att=gl.getAttribLocation(pr,key);
      gl.enableVertexAttribArray(att);
      gl.vertexAttribPointer(att,n,gl.FLOAT,false,stride*4,offset*4);
    }
    for(let face=0;face<2;face++){
      gl.activeTexture(gl.TEXTURE0+face);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
      for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(pr,face?'uRear':'uFront'),face);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    gpu={angles:gl.getUniformLocation(pr,'uAngle'),base:gl.getUniformLocation(pr,'uCloth')};
  }
  try{makeGL()}catch(err){console.warn('WebGL',err)}
  if(!gpu) {
    if(gl){const other=canvas.cloneNode();canvas.replaceWith(other);canvas=other}
    fallback=canvas.getContext('2d');
  }
  // Mesh construction is paid once per pattern. Sizing only transforms
  // positions and their UVs, without rebuilding the topology while dragging.
  function setShape(d) {
    const key=[d.model,d.model?0:d.neck,d.fit,d.len,d.arm,d.width].join('|');
    base=d.body.slice(1).match(/../g).map(c=>parseInt(c,16)/255*.829);
    if(key===stamp)return;
    const style=d.model?'hood':d.neck===1?'vee':'round';
    if(!cache.has(style))cache.set(style,window.buildGarment({...d,arm:33,fit:2,width:100,len:60,fabricImage:cloth}));
    const raw=cache.get(style);
    const v=raw.vertices.slice(),sx=[.84,.955,1][d.fit]*(d.width??100)/100,sy=.79+d.len*.0026;
    for(let i=0;i<v.length;i+=stride){
      const u=(v[i+6]-.5)*627, y=v[i+1]/.946+311;
      const arm=d.model?0:(d.arm-33)*.0052;
      let f=arm*min(1,max(0,(abs(v[i])-173)/41));
      v[i]*=sx;
      v[i+1]=((y-133)*(1+f)+133-311)*sy;
      v[i+2]*=.85+sx*.15;
      v[i+3]/=sx;
      v[i+4]*=.946/sy;
      v[i+6]=.5+u*sx/627;
      let vv=313.5+(v[i+7]-.5)*627/.946;
      vv+=(vv-133)*arm*min(1,max(0,(abs(u+.5)-173)/41));
      v[i+7]=.5+(vv/627-.5)*sy;
      v[i+10]=.5+(v[i+10]-.5)*sx;
      let edge=v[i+11]*627;
      edge+=(edge-133)*arm*min(1,max(0,(abs(u+.5)-173)/41));
      v[i+11]=.5+(edge/627-.5)*sy;
    }
    mesh={vertices:v,triangles:raw.triangles};
    stamp=key;
    didProject=false;
    if(screen?.length!==v.length)screen=new Float32Array(v.length);
    if(gpu){
      gl.bufferData(gl.ARRAY_BUFFER,v,gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.triangles,gl.STATIC_DRAW);
    }
  }
  function texture(face,src) {
    pixels[face]=src;
    if(gpu){
      gl.activeTexture(gl.TEXTURE0+face);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    }else pixels[face]=src.getContext('2d').getImageData(0,0,src.width,src.height);

  }
  function project(){
    if(didProject)return;
    const c=cos(yaw),s=sin(yaw),u=cos(pitch),h=sin(pitch);
    const v=mesh.vertices;
    for(let i=0;i<v.length;i+=stride){
      const z=v[i+2]*c-v[i]*s;
      screen[i]=.5+(v[i]*c+v[i+2]*s)/627;
      screen[i+1]=.5+(v[i+1]*u-z*h)/627;
      screen[i+2]=v[i+1]*h+z*u;
      if(!gpu) {
        const a=v[i+3],b=v[i+4],d=v[i+5],k=1/(Math.hypot(a,b,d)||1);
        const nz=d*c-a*s,x=(a*c+d*s)*k,y=(b*u-nz*h)*k,w=(b*h+nz*u)*k;
        screen[i+3]=(.765+.295*max(-.49*x-.57*y+.66*w,0)+.058*abs(w)+.058*(1-abs(w))**3)*v[i+9]*(w<-.01?.79:1);
      }
    }
    didProject=true;
  }
  function pick(x,y){
    if(!mesh)return null;
    project();
    const p=screen, v=mesh.vertices,idx=mesh.triangles;
    let nearest=-Infinity,hit=null;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*stride,b=idx[i+1]*stride,c=idx[i+2]*stride;
      if(x<min(p[a],p[b],p[c])||x>max(p[a],p[b],p[c])||
         y<min(p[a+1],p[b+1],p[c+1])||y>max(p[a+1],p[b+1],p[c+1]))continue;
      const ax=p[a],ay=p[a+1],bx=p[b]-ax,by=p[b+1]-ay,cx=p[c]-ax,cy=p[c+1]-ay;
      const det=bx*cy-by*cx;if(abs(det)<1e-11)continue;
      const s=((x-ax)*cy-(y-ay)*cx)/det,t=((y-ay)*bx-(x-ax)*by)/det,r=1-s-t;
      if(s<-.00001||t<-.00001||r<-.00001)continue;
      const depth=r*p[a+2]+s*p[b+2]+t*p[c+2];
      if(depth<=nearest)continue;
      nearest=depth;
      hit={side:v[a+8],x:1080*(r*v[a+6]+s*v[b+6]+t*v[c+6]),y:1080*(r*v[a+7]+s*v[b+7]+t*v[c+7])};
    }
    return hit;
  }

  // A small z-buffer renderer keeps the same mesh and gestures available
  // on Android WebViews with GPU acceleration turned off.
  let frame,depth;
  function software(){
    project();
    const p=screen, v=mesh.vertices,idx=mesh.triangles,N=size;
    if(frame?.width!==N){frame=fallback.createImageData(N,N);depth=new Float32Array(N*N)}
    const rgba=frame.data;rgba.fill(0);depth.fill(-Infinity);
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*stride,b=idx[i+1]*stride,c=idx[i+2]*stride;
      const A=p[a]*N,B=p[a+1]*N,C=p[b]*N,D=p[b+1]*N,E=p[c]*N,F=p[c+1]*N;
      const xx=max(0,Math.ceil(min(A,C,E)-.5)),xx1=min(N-1,max(A,C,E)-.5);
      const yy=max(0,Math.ceil(min(B,D,F)-.5)),yy1=min(N-1,max(B,D,F)-.5);
      const det=(C-A)*(F-B)-(E-A)*(D-B);
      if(abs(det)<1e-6)continue;
      const pic=pixels[v[a+8]],data=pic.data,W=pic.width;
      const seam=v[a+12]+v[b+12]+v[c+12]>0,opposite=pixels[1-v[a+8]].data;
      for(let y=yy;y<=yy1;y++)for(let x=xx;x<=xx1;x++){
        const X=x+.5-A,Y=y+.5-B,s=(X*(F-B)-Y*(E-A))/det,t=(Y*(C-A)-X*(D-B))/det,r=1-s-t;
        if(s<-.00001||t<-.00001||r<-.00001)continue;
        const k=y*N+x,z=r*p[a+2]+s*p[b+2]+t*p[c+2];if(z<=depth[k])continue;
        depth[k]=z;
        const u=min(W-1,max(0,(W*(r*v[a+6]+s*v[b+6]+t*v[c+6]))|0));
        const w=min(W-1,max(0,(W*(r*v[a+7]+s*v[b+7]+t*v[c+7]))|0));
        const j=(w*W+u)*4,al=data[j+3]/255,light=r*p[a+3]+s*p[b+3]+t*p[c+3];
        // Match the WebGL seam blend only where the two UV charts meet.
        if(seam){
          const fade=r*v[a+12]+s*v[b+12]+t*v[c+12];
          const ox=min(W-1,max(0,(W*(r*v[a+10]+s*v[b+10]+t*v[c+10]))|0));
          const oy=min(W-1,max(0,(W*(r*v[a+11]+s*v[b+11]+t*v[c+11]))|0));
          const o=(oy*W+ox)*4, main=al*(1-fade), back=opposite[o+3]*fade/255;
          for(let n=0;n<3;n++)rgba[k*4+n]=(data[j+n]*main+opposite[o+n]*back+base[n]*255*(1-main-back))*light;
        }else{
          for(let n=0;n<3;n++)rgba[k*4+n]=(data[j+n]*al+base[n]*255*(1-al))*light;
        }
        rgba[k*4+3]=255;
      }
    }
    fallback.putImageData(frame,0,0);
  }
  function draw(active=false,quality=0){
    if(!mesh||!pixels[0]||!pixels[1])return;
    const dim=quality||(gpu?(active?650:1080):(active?380:840));
    if(dim!==size){size=dim;canvas.width=canvas.height=dim}
    if(gpu){
      gl.viewport(0,0,size,size);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(gpu.angles,cos(yaw),sin(yaw),cos(pitch),sin(pitch));
      gl.uniform3fv(gpu.base,base);
      gl.drawElements(gl.TRIANGLES,mesh.triangles.length,gl.UNSIGNED_SHORT,0);
    }else software();

  }
  function angle(y,p){yaw=y;pitch=max(-1.18,min(1.18,p));didProject=false}
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{
    makeGL();stamp='';pixels.forEach((img,i)=>{if(img)texture(i,img)});
    canvas.dispatchEvent(new Event('studio-ready'));
  });
  return {get canvas(){return canvas},get yaw(){return yaw},get pitch(){return pitch},
    get accelerated(){return !!gpu},angle,setShape,texture,pick,draw};
};

