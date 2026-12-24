'use strict';

// Coordinates follow the 627-unit patterns. The two UV charts stay in the
// same space as the saved artwork, even at a different fit or a new angle.
window.buildGarment = function buildGarment(d) {
  const {sin, cos, abs, PI, hypot, exp, max, min} = Math;
  const hoodie = d.model === 1, data = [], indices = [];
  const width = [.84,.955,1][d.fit] * ((d.width ?? 100)/100);
  const height = .79 + d.len * .0026;
  const clamp01 = t => min(1,max(0,t));
  const mix = (x,y,t) => x+(y-x)*t;
  const smooth = (x,y,t) => {t=clamp01((t-x)/(y-x));return t*t*(3-2*t)};
  const bump = (x,b,r) => exp(-(((x-b)/r)**2));
  const pow = (n,k) => Math.sign(n)*abs(n)**k;

  // The photo masks and sewing pattern differ by a few pixels at the
  // hems. Steer boundary UVs to the nearest visible swatch, not to the
  // transparent margin. A small distance field suffices for both patterns.
  const textile = d.fabricImage;
  const N=160;
  function makeLookup(side) {
    if(!textile)return (x,y)=>[x,y];
    const tmp=document.createElement('canvas');tmp.width=tmp.height=N;
    const ct=tmp.getContext('2d');
    ct.drawImage(textile,side*627,hoodie?627:0,627,627,0,0,N,N);
    const mask=ct.getImageData(0,0,N,N).data, pos=new Int32Array(N*N),queue=[];
    pos.fill(-1);
    for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
      let i=x+y*N;
      if(mask[i*4+3]<245)continue;
      if([1,-1,N,-N,1+N,1-N,N-1,-N-1].every(delta=>mask[(i+delta)*4+3]>236)){
        pos[i]=i;queue.push(i);
      }
    }
    for(let j=0;j<queue.length;j++){
      const i=queue[j];
      for(let k of [i-1,i+1,i+N,i-N,i-1+N,i+1+N,i-1-N,i+1-N]){
        if(pos[k]===-1&&abs(k%N-i%N)<2){pos[k]=pos[i];queue.push(k)}
      }
    }
    return (x,y)=>{
      let i=min(N-2,max(1,Math.floor(x*N/627)))+N*min(N-2,max(1,Math.floor(y*N/627)));
      if(pos[i]===i)return[x,y];
      let sx=0,sy=0;
      for(let k of [i,i-1,i+1,i-N,i+N]){sx+=pos[k]%N;sy+=Math.floor(pos[k]/N)}
      return [(sx/5+.5)*627/N,(sy/5+.5)*627/N];
    }
  }
  const charts=[makeLookup(0),makeLookup(1)];

  // Sweep a section around a centreline. Duplicate the two seam columns
  // so neither a back print nor a pen stroke is mirrored onto the front.
  function sweep(point, rings, slices, piece, shadow=()=>1) {
    for(let face=0;face<2;face++) {
      const start = data.length/13;
      for (let i=0;i<=rings;i++) {
        const t=i/rings;
        for(let j=0;j<=slices;j++){
          const a=(j/slices-.5+face)*PI;
          const [x,y,z]=point(a,t);
          let l=point(a-.002,t),r=point(a+.002,t);
          let b=point(a,max(0,t-.001)),c=point(a,min(1,t+.001));
          const dx=r[0]-l[0],dy=r[1]-l[1],dz=r[2]-l[2];
          const ex=c[0]-b[0],ey=c[1]-b[1],ez=c[2]-b[2];
          let nx=(dy*ez-dz*ey)/width, ny=(dz*ex-dx*ez)/height,nz=dx*ey-dy*ex;
          let n=hypot(nx,ny,nz) || 1;
          let u=(face?-x:x)+(face&&hoodie?313:311), v=y;
          if(face && hoodie && piece===2)v+=12*(1-t);
          if(face && hoodie && piece===1)v-=5*smooth(480,600,y);
          if(face && hoodie && piece===0)v-=5*smooth(480,580,y);
          if(!hoodie && d.arm!==33) {
            v+=(v-133)*(d.arm-33)*.0052*clamp01((abs(u-313)-173)/41);
          }
          // Use the same sleeve extension as the design sheet.
          let py=y;
          if(!hoodie)py+=(y-133)*(d.arm-33)*.0052*clamp01((abs(x)-173)/41);
          let ao=shadow(a,t,x,y,z);
          [u,v]=charts[face](u,v);
          const near=1-face;
          let u2=(near?-x:x)+(near&&hoodie?313:311),v2=y;
          if(near&&hoodie)v2+=piece===2?12*(1-t):-5*smooth(480,590,y);
          [u2,v2]=charts[near](u2,v2);
          const crossfade=.5*(1-smooth(0,.27,abs(cos(a))));
          data.push(x*width, (py-311)*height, z*(.85+width*.15),
            nx/n,ny/n,nz/n, .5+(u/627-.5)*width,.5+(v/627-.5)*height,face,ao,u2/627,v2/627,crossfade);
          if(i&&j){
            const k=start+i*(slices+1)+j;
            indices.push(k-slices-2,k-slices-1,k,k-slices-2,k,k-1);
          }
        }
      }
    }
  }

  // Soft shoulder yoke, open neckline, a flared hem and the ribbed waistband.
  function body(a,t) {
    const u=sin(a),v=cos(a),front=max(v,0);
    let x,y,z;
    const neck = hoodie ? 84 : d.neck===1 ? 68 : 57;
    const sy = hoodie ? 129 : 26 + (d.neck===1 ? 95*max(0,1-abs(u)) : 54*front**2) + 10*max(0,-v)**2;
    const ey = hoodie? 589-6*u*u:592-10*u*u;
    const h=smooth(0,.178,t);
    const slope=hoodie?1.35:2.65;
    const first=hoodie?.14:.17;
    y = t<first?mix(sy,hoodie?175:130,t/first):mix(hoodie?175:130,ey,(t-first)/(1-first));
    let radius=hoodie ?
      148-9*bump(y,308,90)+13*bump(y,506,63)-14*smooth(521,552,y) :
      148+7*bump(y,214,61)+21*smooth(302,581,y);
    let rz=hoodie? 99-9*bump(y,308,90)+6*bump(y,474,65)-12*smooth(528,554,y) :
      90+4*bump(y,165,65)-18*smooth(196,570,y);
    const ease=clamp01(1-(1-clamp01(t/first))**slope);
    const f = smooth(0,.26,t);
    x=mix(neck,radius,ease)*pow(u,1-.15*f);
    z=mix(hoodie?58:43,rz,ease)*pow(v,1-.24*f);
    if(!hoodie){
      const ring=bump(t,.009,.012)+.44*bump(t,.055,.007);
      z+=v*ring*3;y-=ring*2;
    }
    const fall=smooth(100,225,y)*(1-.8*smooth(510,585,y));
    // The separate front and back panels have different lengthwise folds.
    z+=v*fall*(3.8*sin(x*.075+y*.014+v*2.1)+3.3*sin(x*.047-y*.029+v)
       +7*bump(y,.54*x+431,20)-6*bump(y,.54*x+450,17)
       +3*sin(y*.11+x*.051)*bump(y,500,60));
    x+=2.6*fall*sin(y*.042+u*2.1);
    if(hoodie){
      const pocket=smooth(373,384,y)*(1-smooth(519,535,y))*(1-smooth(82,100,abs(x)-(y-375)*.34));
      z+=front*pocket*8;
      z+=v*(bump(y,533,3)*3-2*bump(y,544,5));
    }
    y+=2*h*sin(5*a+1.2)+1.5*sin(9*a-.55)*smooth(429,580,y);
    return [x,y,z];
  }
  sweep(body,53,46,0,(a,t,x,y)=>1-.18*bump(abs(x),149,22)*bump(y,264,112)
    -(hoodie?.14*bump(y,138,28)*bump(x,0,95):0));

  // Sleeves are separate, hollow, tapered tubes. Each profile is described
  // by the outer edge, inner edge and radius across the arm in millimetre-like
  // pattern units. Interpolation leaves a curved cuff and rounded elbow.
  const profile=hoodie?[
    [94,108,60,142,23],[142,144,77,174,54],[181,203,92,234,70],
    [215,268,106,289,76],[245,339,122,352,76],[270,402,139,417,73],
    [290,471,153,470,75],[287,510,168,512,68],[280,544,178,544,58],
    [266,561,194,560,42],[260,567,199,569,34],[258,602,204,606,33]
  ]:[
    [84,59,55,101,14],[143,79,70,140,43],[178,111,83,192,64],
    [213,159,103,236,73],[254,226,130,306,75],
    [291,289,157,366,78],[302,309,173,386,77]
  ];
  function section(k,t){
    const u=t*(profile.length-1),i=Math.floor(u),f=u-i;
    const v=(a)=>profile[min(profile.length-1,max(0,i+a))][k];
    const l=v(-1),a=v(0),b=v(1),r=v(2);
    return a+.5*f*(b-l+f*(2*l-5*a+4*b-r+f*(3*(a-b)+r-l)));
  }
  for(const sign of [-1,1]){
    sweep((a,t)=>{
      const u=sin(a)*sign,v=cos(a),f=.5+.5*u;
      let x=mix(section(2,t),section(0,t),f),y=mix(section(3,t),section(1,t),f);
      let z=v*section(4,t);
      const soft=hoodie?bump(y,466,83):bump(y,246,80)*.4;
      const wave=soft*(5*sin(y*.095+x*.033+v)+3.5*sin(y*.168-x*.055-2*v));
      x+=u*wave*.65;
      z+=v*(wave+3.7*sin(x*.115-y*.021)*sin(t*PI))+8*t*t;
      if(hoodie)z+=v*2*bump(y,565,2.8);
      return [x*sign,y,z];
    },hoodie?52:32,30,1,(a,t,x,y)=>1-.27*bump(abs(x),141,37)*bump(y,304,147));
  }

  // The hood has its own rim and an open cavity. It falls behind the
  // shoulders, overlaps the yoke in front and tapers to a point at the back.
  if(hoodie) {
    const hood=(a,t)=>{
      const u=sin(a),v=cos(a),f=max(v,0),b=max(-v,0);
      let top=31+90*f**3-16*b*b;
      let bot=121+19*f*f+80*b*b;
      let x=pow(u,.94)*(89+30*sin(t*2.35)-24*smooth(.76,1,t));
      let y=mix(top,bot,t);
      let z=pow(v,.92)*(86+32*sin(t*1.66))-8+10*t+3.8*v*bump(t,.04,.07);
      z+=4*sin(a*8+.8)*sin(t*PI);
      x+=3.3*sin(t*PI)*sin(5*t+a);
      return[x,y,z];
    };
    sweep(hood,34,52,2,(a,t)=>1-.11*bump(t,.92,.07));
  }
  return {vertices:new Float32Array(data), triangles:new Uint16Array(indices)};
};

