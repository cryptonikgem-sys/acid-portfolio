const expressionMap=new THREE.TextureLoader().load(window.nekoExpressions)
expressionMap.colorSpace=THREE.SRGBColorSpace
function nekoFace(T,head,atlas){
 const uniforms={portrait:{value:atlas},smile:{value:expressionMap},look:{value:new T.Vector2()},mood:{value:new T.Vector3()},sway:{value:0}}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
 vertexShader:`
 varying vec2 coord;
 uniform float sway;
 void main(){
  coord=vec2(uv.x*830.,(1.-uv.y)*887.);
  vec3 p=position;
  float side=smoothstep(60.,195.,abs(coord.x-420.));
  float locks=side*smoothstep(490.,880.,coord.y);
  float bang=exp(-pow(abs(coord.x-395.)/56.,2.))*smoothstep(180.,530.,coord.y)*(1.-smoothstep(530.,590.,coord.y));
  p.x+=sway*(locks*205.+bang*46.);
  p.z+=84.*(1.-smoothstep(0.,420.,length(coord-vec2(420.,455.))))-locks*42.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec2 coord;
 uniform sampler2D portrait,smile;
 uniform vec2 look;
 uniform vec3 mood;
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
  #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(539.5,576.55,70,78),mat)
 mesh.position.set(-3,147,1);mesh.renderOrder=5;head.add(mesh)
 let next=performance.now()+2150,mode=0,until=0
 function react(){mode=mode%4+1;until=performance.now()+1450}
 function draw(t,x,y,swing){
  if(t>next+165)next=t+2250+Math.random()*2900
  const blink=T.MathUtils.smoothstep(85-Math.abs(t-next-80),0,42)
  const amount=T.MathUtils.smoothstep(Math.min(until-t,1450-until+t),0,115)
  uniforms.look.value.set(x,y)
  uniforms.sway.value=swing
  uniforms.mood.value.set(Math.max(blink,mode===2||mode===4?amount:0),Math.max(blink,mode===1||mode===2?amount:0),amount)
 }
 return {draw,react}
}
