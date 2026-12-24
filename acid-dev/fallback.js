// Software triangle renderer for browsers without accelerated WebGL.
function software3D(surface,{N,groups,positions,normals,uv,occlusion,ids,colors,eye,skin}){
 const size=512;
 surface.width=surface.height=size;
 const ctx=surface.getContext('2d'),image=ctx.createImageData(size,size),rgba=image.data,depth=new Float32Array(size*size);
 function sample(img){
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const g=c.getContext('2d');g.drawImage(img,0,0);
  return {pixels:g.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height}
 }
 const maps={14:sample(eye),20:sample(skin)};
 const x=new Float32Array(N),y=x.slice(),z=x.slice(),r=x.slice(),g=x.slice(),b=x.slice();
 return function(t,yaw,pitch,roll,lift,shut,wink){
 const rot=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ')).elements;
 depth.fill(-1);rgba.fill(0);
 for(const [part,m,start,count,base,len] of groups){
  let mat=colors[m],map=maps[m],cr=mat>>16,cg=mat>>8&255,cb=mat&255;
  let lid=(part===3||part===4)&&[14,15,16,18].includes(m)?Math.max(.025,1-(part===4?Math.max(wink,shut):shut)):1;
  if(lid<.12&&m!==15&&m!==16)continue;
  for(let i=base;i<base+len;i++){
   let k=i*3,px=positions[k],py=(positions[k+1]+.024)*lid-.024,pz=positions[k+2];
   x[i]=(px*rot[0]+py*rot[4]+pz*rot[8])*(size/.48)+size/2;
   y[i]=size/2-(px*rot[1]+py*rot[5]+pz*rot[9]+lift)*(size/.48);
   z[i]=px*rot[2]+py*rot[6]+pz*rot[10];
   let nx=normals[k],ny=normals[k+1],nz=normals[k+2];
   let X=nx*rot[0]+ny*rot[4]+nz*rot[8],Y=nx*rot[1]+ny*rot[5]+nz*rot[9],Z=nx*rot[2]+ny*rot[6]+nz*rot[10];
   let light=Math.max(0,-X*.424+Y*.707+Z*.565),fill=Math.max(0,X*.87+Y*.218+Z*.437);
   let spec= Math.pow(Math.max(0,-X*.239+Y*.4+Z*.884),30)*(m===12||m===4?52:17);
   let ao=Math.pow(occlusion[i],m===14?.11:m===20?.32:.54);
   let diffuse=.766+.235*light+.124*fill+.08*Y;
   if(m===14||m===11||m===6)diffuse+=.12;
   r[i]=ao*diffuse;g[i]=ao*(diffuse-.039-.036*fill);b[i]=Math.pow(ao,.66)*(diffuse+.015+.064*fill);
   if(!map){r[i]=cr*r[i]+spec;g[i]=cg*g[i]+spec;b[i]=cb*b[i]+spec}
  }
  for(let k=start;k<start+count;k+=3){
   let a=ids[k],d=ids[k+1],e=ids[k+2],x0=x[a],y0=y[a],x1=x[d],y1=y[d],x2=x[e],y2=y[e],h=x1-x0,l=y1-y0,p=x2-x0,q=y2-y0,det=h*q-p*l;
   if(Math.abs(det)<.01)continue;
   const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(size-1,Math.max(x0,x1,x2)),bottom=Math.min(size-1,Math.max(y0,y1,y2));
   for(let j=Math.max(0,Math.ceil(Math.min(y0,y1,y2)));j<=bottom;j++)for(let i=left;i<=right;i++){
    let u=((i-x0)*q-(j-y0)*p)/det,v=((j-y0)*h-(i-x0)*l)/det,w=1-u-v;
    if(u<0||v<0||w<0)continue;
    let at=j*size+i,zz=w*z[a]+u*z[d]+v*z[e];
    if(zz<=depth[at])continue;
    depth[at]=zz;
    let red=w*r[a]+u*r[d]+v*r[e],green=w*g[a]+u*g[d]+v*g[e],blue=w*b[a]+u*b[d]+v*b[e];
    if(map){
     let tx=(w*uv[2*a]+u*uv[2*d]+v*uv[2*e])*(map.w-1),ty=(w*uv[2*a+1]+u*uv[2*d+1]+v*uv[2*e+1])*(map.h-1);
     let n=4*((ty|0)*map.w+(tx|0)),ar=map.pixels;
     red*=ar[n+(m===14?2:0)];green*=ar[n+(m===14?0:1)];blue*=ar[n+(m===14?1:2)]
    }
    at*=4;rgba[at]=red;rgba[at+1]=green;rgba[at+2]=blue;rgba[at+3]=255
   }
  }
 }
 ctx.putImageData(image,0,0)
 }
}
