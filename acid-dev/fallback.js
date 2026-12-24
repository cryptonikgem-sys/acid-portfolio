// Render the same animated meshes on devices without WebGL.
function software3D(surface,model){
 const size=540;
 surface.width=surface.height=size;
 const ctx=surface.getContext('2d'),image=ctx.createImageData(size,size),rgba=image.data,depth=new Float32Array(size*size);
 const N=Math.max(...model.parts.map(p=>p.n));
 const x=new Float32Array(N),y=x.slice(),z=x.slice(),r=x.slice(),g=x.slice(),b=x.slice();
 const parts=model.parts.slice().sort((a,b)=>a.add-b.add);
 const root=new THREE.Matrix4(),mat=new THREE.Matrix4();
 return function(yaw,pitch,roll,lift){
 root.makeRotationFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ'));root.elements[13]=lift;
 depth.fill(-20);rgba.fill(0);
 for(const part of parts){
  const {pos,norm,n,frame:f,sky,add,rgb,indices:ids,shine}=part;
  mat.set(f[0],f[1],f[2],f[3],f[4],f[5],f[6],f[7],f[8],f[9],f[10],f[11],0,0,0,1);
  if(!sky)mat.premultiply(root);
  const m=mat.elements;
  for(let i=0,k=0;i<n;i++,k+=3){
   let px=pos[k],py=pos[k+1],pz=pos[k+2];
   x[i]=(px*m[0]+py*m[4]+pz*m[8]+m[12]+3.28)*(size/6.56);
   y[i]=(3.525-px*m[1]-py*m[5]-pz*m[9]-m[13])*(size/6.56);
   z[i]=px*m[2]+py*m[6]+pz*m[10]+m[14];
   if(shine[i]<0){r[i]=rgb[k]*255;g[i]=rgb[k+1]*255;b[i]=rgb[k+2]*255;continue}
   let nx=norm[k]/127,ny=norm[k+1]/127,nz=norm[k+2]/127;
   let X=nx*m[0]+ny*m[4]+nz*m[8],Y=nx*m[1]+ny*m[5]+nz*m[9],Z=nx*m[2]+ny*m[6]+nz*m[10];
   let l=Math.max(0,-X*.424+Y*.707+Z*.565),s=Math.max(0,X*.87+Y*.218+Z*.437);
   let spec=Math.pow(Math.max(0,-X*.239+Y*.4+Z*.884),28)*shine[i],edge=(1-Math.abs(Z))**3;
   r[i]=255*(rgb[k]*(.824+.27*l+.09*s+.05*Y)+spec+edge*.145);
   g[i]=255*(rgb[k+1]*(.732+.247*l+.112*s+.05*Y)+spec*.89+edge*.076);
   b[i]=255*(rgb[k+2]*(.755+.199*l+.20*s+.05*Y)+spec*.94+edge*.133)
  }
  for(let k=0;k<ids.length;k+=3){
   let a=ids[k],d=ids[k+1],e=ids[k+2],x0=x[a],y0=y[a],x1=x[d],y1=y[d],x2=x[e],y2=y[e],h=x1-x0,l=y1-y0,p=x2-x0,q=y2-y0,det=h*q-p*l;
   if(Math.abs(det)<.001)continue;
   const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(size-1,Math.max(x0,x1,x2)),bottom=Math.min(size-1,Math.max(y0,y1,y2));
   for(let j=Math.max(0,Math.ceil(Math.min(y0,y1,y2)));j<=bottom;j++)for(let i=left;i<=right;i++){
    let u=((i-x0)*q-(j-y0)*p)/det,v=((j-y0)*h-(i-x0)*l)/det,w=1-u-v;
    if(u<0||v<0||w<0)continue;
    let at=j*size+i,zz=w*z[a]+u*z[d]+v*z[e];
    if(zz<=depth[at])continue;
    if(!add)depth[at]=zz;
    let red=w*r[a]+u*r[d]+v*r[e],green=w*g[a]+u*g[d]+v*g[e],blue=w*b[a]+u*b[d]+v*b[e];
    at*=4;
    if(add){
     const alpha=Math.min(255,rgba[at+3]+Math.max(red,green,blue));
     if(alpha<1)continue;
     const old=rgba[at+3]/255;
     rgba[at]=(rgba[at]*old+red)*255/alpha;rgba[at+1]=(rgba[at+1]*old+green)*255/alpha;
     rgba[at+2]=(rgba[at+2]*old+blue)*255/alpha;rgba[at+3]=alpha
    }else{rgba[at]=red;rgba[at+1]=green;rgba[at+2]=blue;rgba[at+3]=255}
   }
  }
 }
 ctx.putImageData(image,0,0)
 }
}
