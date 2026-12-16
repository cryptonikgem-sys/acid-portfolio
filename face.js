const expressionMap=new THREE.TextureLoader().load(window.nekoExpressions)
expressionMap.colorSpace=THREE.SRGBColorSpace
function nekoFace(T,head,atlas){
 const uniforms={ear:{value:0},tint:{value:0},portrait:{value:atlas},smile:{value:expressionMap},look:{value:new T.Vector2()},mood:{value:new T.Vector3()},sway:{value:0}}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
 vertexShader:`
 varying vec2 coord;
 uniform float sway,ear;
 void main(){
  coord=vec2(uv.x*830.,(1.-uv.y)*887.);
  vec3 p=position;
  float side=smoothstep(60.,195.,abs(coord.x-420.));
  float locks=side*smoothstep(490.,880.,coord.y);
  float bang=exp(-pow(abs(coord.x-395.)/56.,2.))*smoothstep(180.,530.,coord.y)*(1.-smoothstep(530.,590.,coord.y));
  p.x+=sway*(locks*205.+bang*46.);
  float tip=(1.-smoothstep(42.,242.,coord.y))*smoothstep(70.,230.,abs(coord.x-420.));
  p.x+=sign(coord.x-420.)*tip*ear*17.;
  p.y+=tip*ear*(coord.x<420.?14.:-10.);
  p.z+=84.*(1.-smoothstep(0.,420.,length(coord-vec2(420.,455.))))-locks*42.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec2 coord;
 uniform sampler2D portrait,smile;
 uniform vec2 look;
 uniform vec3 mood;
 uniform float tint;
 void main(){
  vec2 p=coord;
  float left=1.-smoothstep(.72,1.,length((p-vec2(300.,473.))/vec2(111.,74.)));
  float right=1.-smoothstep(.72,1.,length((p-vec2(540.,473.))/vec2(111.,74.)));
  float mouth=1.-smoothstep(.65,1.,length((p-vec2(420.,621.))/vec2(83.,57.)));
  vec2 delta=(p-vec2(p.x<420.?321.:520.,487.))/vec2(58.,34.);
  float iris=1.-smoothstep(.45,1.15,length(delta));
  vec2 size=vec2(1774.,887.);
  vec2 at=vec2(p.x,887.-p.y);
  vec4 a=texture2D(portrait,(at-iris*look*vec2(11.,-5.))/size);
  vec4 b=texture2D(smile,at/size);
  gl_FragColor=mix(a,b,clamp(dot(vec3(left,right,mouth),mood),0.,1.));
  float cheek=length((vec2(abs(p.x-420.),p.y)-vec2(123.,547.))/vec2(62.,33.));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.12,.23),tint*.38*(1.-smoothstep(.0,1.,cheek)));
  #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(539.5,576.55,70,78),mat)
 mesh.position.set(-3,147,1);mesh.renderOrder=5;head.add(mesh)
 // Closed lids, smile, blush, horizontal and vertical glance, ear tilt.
 const moods=[
  [0,1,1,.4,0,0,1],[1,1,1,.65,0,0,-1],[1,0,.7,.25,0,0,-.8],
  [0,0,1,.1,0,-.55,.65],[1,1,0,.9,0,0,.25],[0,0,.1,.95,.8,.55,-.45],
  [0,0,.7,0,-.95,0,1],[0,1,0,.8,-.4,0,-1],[0,0,.2,.1,0,-1,.3],
  [1,0,1,.8,.4,0,1],[1,1,.6,0,0,.7,-.4],[0,0,.55,.95,0,0,.9]
 ]
 let next=performance.now()+2150,mode=-1,until=0,lip=0
 function react(kind){
  mode=({kira:5,play:1,track:9,idle:10,night:10,hello:0,neko:11,style:7})[kind]??(mode+1)%moods.length
  until=performance.now()+1750
 }
 function draw(t,x,y,swing,sleep,soft){
  if(t>next+165)next=t+2250+Math.random()*2900
  const blink=T.MathUtils.smoothstep(85-Math.abs(t-next-80),0,42)
  const a=T.MathUtils.smoothstep(Math.min(until-t,1750-until+t),0,160)
  const [l,r,m,b,g,h,ear]=moods[Math.max(0,mode)]
  const voice=nekoLive.lips()
  lip+=(Math.max(0,voice)-lip)*.55
  uniforms.look.value.set(x*(1-a)+g*a,y*(1-a)+h*a)
  uniforms.sway.value=swing
  uniforms.ear.value=soft?0:ear*a+.48*Math.sin(t*.023)*Math.pow(Math.max(0,Math.sin(t*.0016)),12)+swing*2
  uniforms.tint.value=b*a
  uniforms.mood.value.set(Math.max(blink,l*a,sleep),Math.max(blink,r*a,sleep),voice>=0?lip:m*a)
 }
 return {draw,react}
}
