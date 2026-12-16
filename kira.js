(()=>{
let stop
window.kiraRain=()=>{
 stop?.()
 const dialog=document.querySelector('dialog'),host=dialog.open?dialog:document.body
 const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:9999;touch-action:none;cursor:pointer'
 layer.setAttribute('role','status')
 host.append(layer)
 const soft=matchMedia('(prefers-reduced-motion: reduce)').matches
 const colors=['#ff2665','#ff608a','#ffbad5','#ff4081','#ff87ab','#d81659','#fff0f8']
 const sprites=colors.map(color=>{
  const c=document.createElement('canvas')
  c.width=c.height=112
  const p=c.getContext('2d')
  p.translate(56,52)
  const gradient=p.createLinearGradient(-24,-40,20,45)
  gradient.addColorStop(0,'#fff6fa');gradient.addColorStop(.24,color);gradient.addColorStop(1,'#a40646')
  p.fillStyle=gradient;p.shadowColor='#740527aa';p.shadowBlur=6;p.shadowOffsetY=3
  p.fill(new Path2D('M0 49 C-14 37 -50 12 -50 -15 C-50 -43 -19 -54 0 -29 C19 -54 50 -43 50 -15 C50 12 14 37 0 49'))
  p.shadowBlur=0;p.fillStyle='#ffffff99';p.beginPath();p.ellipse(-31,-28,9,4,-.6,0,Math.PI*2);p.fill()
  return c
 })
 const random=Math.random,clamp=x=>Math.min(1,Math.max(0,x))
 let w,h,hearts,frame,start=performance.now()
 function resize(){
  w=innerWidth;h=innerHeight
  const ratio=Math.min(2,devicePixelRatio)
  layer.width=w*ratio;layer.height=h*ratio
  ctx.setTransform(ratio,0,0,ratio,0,0)
  const step=Math.max(22,Math.sqrt(w*h/1000))
  hearts=[]
  for(let row=0;row<h/step+2;row++)for(let col=-1;col<w/step+1;col++){
   const x=(col+(row%2)*.5+random()*.32)*step,y=h-(row+random()*.36)*step
   hearts.push({x,y,size:step*(1.9+random()*.85),image:sprites[Math.floor(random()*sprites.length)],
    spin:random()-.5,land:.95+3.45*(1-y/h)+random()*.48,duration:.55+.36*y/h+random()*.3,
    direction:Math.atan2(y-h/2,x-w/2)+(random()-.5)*.8,speed:Math.hypot(w,h)*(.33+random()*.68)})
  }
 }
 function close(){
  cancelAnimationFrame(frame);layer.remove();stop=null
  removeEventListener('keydown',key,true);removeEventListener('resize',resize)
  dialog.removeEventListener('close',close)
 }
 function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}}
 function draw(now){
  const t=(now-start)/1000,burst=t-5.15
  if(t>10){close();return}
  layer.style.opacity=clamp(10-t)
  ctx.globalAlpha=1
  ctx.clearRect(0,0,w,h)
  ctx.fillStyle='rgba(15,2,13,'+(.94*clamp(t/1.6))+')';ctx.fillRect(0,0,w,h)
  for(const a of hearts){
   let x=a.x,y=a.y,size=a.size,r=a.spin*.65
   if(soft){ctx.globalAlpha=.35*clamp(t-a.land)}
   else if(burst<0){
    const u=(t-a.land)/a.duration+1
    if(u<0)continue
    if(u<1){
     y=-size+(y+size)*u*u
     x+=Math.sin(u*5+a.spin*12)*size*.38*(1-u)
     r+=a.spin*(1-u)*5
    }else y-=size*.16*Math.sin(Math.PI*clamp((u-1)*6))
   }else{
    const b=1-Math.exp(-burst*2.7)
    x+=Math.cos(a.direction)*a.speed*b
    y+=Math.sin(a.direction)*a.speed*b+h*.15*burst*burst
    size*=1-.88*b;r+=burst*a.spin*13
    ctx.globalAlpha=clamp(1.7-burst)
    if(ctx.globalAlpha===0)break
   }
   if(x<-size||x>w+size||y>h+size)continue
   ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.drawImage(a.image,-size/2,-size/2,size,size);ctx.restore()
  }
  ctx.globalAlpha=1
  if(burst>=0){
   if(!soft){
    ctx.fillStyle='rgba(255,199,225,'+.66*Math.exp(-burst*7)+')';ctx.fillRect(0,0,w,h)
    for(let i=0;i<220;i++){
     const rad=Math.min(w,h)*(.14+((i*37)%109)/90)*(1-Math.exp(-burst*2))
     ctx.fillStyle=colors[i%colors.length];ctx.globalAlpha=clamp(1-burst/(1+i%4))
     ctx.beginPath();ctx.arc(w/2+rad*Math.sin(i*2.4),h/2+rad*Math.cos(i*2.4)+burst*burst*24,1+i%3,0,Math.PI*2);ctx.fill()
    }
   }
   if(!layer.textContent)layer.textContent='ЛЮБЛЮ.'
   ctx.save();ctx.globalAlpha=clamp(burst*3)
   ctx.translate(w/2,h/2)
   const scale=soft?1:1-.4*Math.exp(-burst*6)+.02*Math.sin(burst*5)
   ctx.scale(scale,scale);ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='italic 900 '+Math.min(w*.19,h*.38)+'px Arial'
   ctx.fillStyle='#fff4f9';ctx.shadowColor='#ff176d';ctx.shadowBlur=35
   ctx.fillText('ЛЮБЛЮ.',0,0,w*.88);ctx.restore()
  }
  frame=requestAnimationFrame(draw)
 }
 stop=close;layer.onclick=close
 addEventListener('keydown',key,true);addEventListener('resize',resize)
 dialog.addEventListener('close',close)
 resize();frame=requestAnimationFrame(draw)
}
})()
