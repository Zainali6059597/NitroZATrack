import * as THREE from 'three'

const CARS = [
  {name:'911 CARRERA S',brand:'PORSCHE',model:'CARRERA S',class:'SPORTS COUPE',power:443,top:308,accel:12.8,mass:1.0,color:0xcbd2db,shape:'coupe'},
  {name:'REVUELTO',brand:'LAMBORGHINI',model:'REVUELTO',class:'HYBRID SUPERSPORT',power:1001,top:350,accel:17.2,mass:.94,color:0xe8b52e,shape:'wedge'},
  {name:'720S',brand:'MCLAREN',model:'720S',class:'SUPERCAR',power:710,top:341,accel:16.2,mass:.92,color:0xb8c6d3,shape:'wedge'},
  {name:'911 GT3 RS',brand:'PORSCHE',model:'GT3 RS',class:'TRACK WEAPON',power:518,top:296,accel:13.4,mass:.98,color:0xd9dce1,shape:'track'},
  {name:'DEFENDER',brand:'LAND ROVER',model:'DEFENDER 110',class:'PERFORMANCE SUV',power:395,top:210,accel:7.2,mass:1.28,color:0x6d8276,shape:'suv'},
  {name:'AMG GT',brand:'MERCEDES-AMG',model:'GT 63',class:'GRAND TOURER',power:577,top:315,accel:10.8,mass:1.12,color:0x202a38,shape:'gt'},
  {name:'G-WAGON',brand:'MERCEDES-BENZ',model:'G 63',class:'LUXURY 4X4',power:577,top:240,accel:8.2,mass:1.42,color:0x7b1f2a,shape:'box'}
]
const $=id=>document.getElementById(id)
const scene=new THREE.Scene()
scene.background=new THREE.Color(0x9db4c8)
scene.fog=new THREE.Fog(0x9db4c8,100,520)
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,900)
const renderer=new THREE.WebGLRenderer({canvas:$('drive-world'),antialias:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
renderer.setSize(innerWidth,innerHeight)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=THREE.PCFSoftShadowMap
renderer.outputColorSpace=THREE.SRGBColorSpace
renderer.toneMapping=THREE.ACESFilmicToneMapping
renderer.toneMappingExposure=1.08
scene.add(new THREE.HemisphereLight(0xddeaff,0x34404a,2.0))
const sun=new THREE.DirectionalLight(0xffe4c2,3.1);sun.position.set(-65,100,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun)
const mat=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
const roadMat=mat(0x252a31,.95), lineMat=mat(0xe9edf0,.6), grassMat=mat(0x465c4a,1), barrierMat=mat(0x87919a,.72,.45)
// A continuous ribbon road follows a broad S-curve through the mountain pass.
const roadCenterX=z=>22*Math.sin(z*Math.PI*2/1800)+7*Math.sin(z*Math.PI*4/1800)
const roadHeight=z=>.65*Math.sin(z*Math.PI*2/1800)+.22*Math.sin(z*Math.PI*4/1800)
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1900,2100),grassMat);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.2,-820);ground.receiveShadow=true;scene.add(ground)
const roadGroup=new THREE.Group();scene.add(roadGroup)
const roadVertices=[],roadIndices=[],edgePoints=[[],[]]
const roadSteps=420,roadStart=24,roadEnd=-1800,roadWidth=15
for(let i=0;i<=roadSteps;i++){
  const z=roadStart+(roadEnd-roadStart)*i/roadSteps,x=roadCenterX(z),y=roadHeight(z)
  roadVertices.push(x-roadWidth/2,y,z,x+roadWidth/2,y,z)
  edgePoints[0].push(new THREE.Vector3(x-roadWidth/2,y+.035,z))
  edgePoints[1].push(new THREE.Vector3(x+roadWidth/2,y+.035,z))
  if(i<roadSteps){const a=i*2;roadIndices.push(a,a+1,a+2,a+1,a+3,a+2)}
}
const roadGeometry=new THREE.BufferGeometry()
roadGeometry.setAttribute('position',new THREE.Float32BufferAttribute(roadVertices,3))
roadGeometry.setIndex(roadIndices);roadGeometry.computeVertexNormals()
const road=new THREE.Mesh(roadGeometry,roadMat);road.receiveShadow=true;roadGroup.add(road)
for(const points of edgePoints){
  const edgeCurve=new THREE.CatmullRomCurve3(points)
  const edge=new THREE.Mesh(new THREE.TubeGeometry(edgeCurve,roadSteps,.065,6,false),lineMat)
  roadGroup.add(edge)
}
const rails=[]
for(const side of [-1,1]){
  const points=edgePoints[side===-1?0:1].map(p=>new THREE.Vector3(p.x+side*.68,p.y+.65,p.z))
  const rail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),roadSteps,.13,7,false),barrierMat)
  rail.castShadow=true;roadGroup.add(rail);rails.push(rail)
}
const dashes=[]
for(let z=-20;z>-1780;z-=18){
  const d=new THREE.Mesh(new THREE.BoxGeometry(.14,.035,7),lineMat)
  d.position.set(roadCenterX(z),roadHeight(z)+.035,z)
  d.rotation.y=Math.atan2(roadCenterX(z+1)-roadCenterX(z-1),2)
  scene.add(d);dashes.push(d)
}
const mountainMat=[mat(0x52636c,1),mat(0x65746d,1),mat(0x46575d,1)]
for(let i=0;i<90;i++){
  const side=i%2?1:-1, z=-35-(i*37)%1660, x=side*(34+(i*29)%110), h=18+(i*17)%76, r=18+(i*11)%43
  const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,5+(i%3)),mountainMat[i%3]);m.position.set(x,h/2-1,z);m.rotation.y=(i%7)*.3;m.castShadow=true;scene.add(m)
}
// Low-poly alpine pines and roadside rock formations add depth without heavy assets.
const sceneryGroup=new THREE.Group();scene.add(sceneryGroup)
const pineTrunk=mat(0x493b30,.98),pineDark=mat(0x203b35,1),pineLight=mat(0x345247,1),rockMat=mat(0x626b70,1)
const trunkGeo=new THREE.CylinderGeometry(.16,.23,1.8,6)
const pineGeoA=new THREE.ConeGeometry(1.55,3.4,6),pineGeoB=new THREE.ConeGeometry(1.18,2.8,6),pineGeoC=new THREE.ConeGeometry(.82,2.2,6)
const rockGeo=new THREE.IcosahedronGeometry(1,0)
for(let i=0;i<78;i++){
  const side=i%2?1:-1,z=-42-(i*43)%1710
  const offset=20+(i*19)%38,x=roadCenterX(z)+side*offset
  const tree=new THREE.Group()
  const trunk=new THREE.Mesh(trunkGeo,pineTrunk);trunk.position.y=.9;tree.add(trunk)
  const a=new THREE.Mesh(pineGeoA,i%3===0?pineLight:pineDark);a.position.y=2.65;tree.add(a)
  const b=new THREE.Mesh(pineGeoB,pineDark);b.position.y=4.05;tree.add(b)
  const c=new THREE.Mesh(pineGeoC,pineLight);c.position.y=5.15;tree.add(c)
  tree.position.set(x,roadHeight(z)-.1,z);tree.rotation.y=(i*1.7)%6.28
  tree.scale.setScalar(.78+(i%5)*.12);tree.userData.side=side;tree.userData.offset=offset
  sceneryGroup.add(tree)
}
for(let i=0;i<52;i++){
  const side=i%2?1:-1,z=-65-(i*61)%1690,offset=13+(i*13)%16
  const rock=new THREE.Mesh(rockGeo,rockMat)
  rock.position.set(roadCenterX(z)+side*offset,roadHeight(z)+.1,z)
  rock.scale.set(1.2+(i%4)*.5,.7+(i%3)*.35,1.5+(i%5)*.35)
  rock.rotation.set(i*.31,i*.73,i*.19);rock.userData.side=side;rock.userData.offset=offset
  sceneryGroup.add(rock)
}
const roadside=[]
for(let i=0;i<100;i++){
  const side=i%2?1:-1,z=-24-i*17,x=roadCenterX(z)+side*(9.2+(i%5)*.25)
  const post=new THREE.Group()
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.08,1.2,6),barrierMat);pole.position.y=.6;post.add(pole)
  const cap=new THREE.Mesh(new THREE.BoxGeometry(.24,.13,.14),mat(0xe5e8eb));cap.position.y=1.15;post.add(cap)
  post.position.set(x,roadHeight(z),z);post.userData.side=side;scene.add(post);roadside.push(post)
}
function makeCar(spec){
  const root=new THREE.Group(), paint=mat(spec.color,.24,.68), dark=mat(0x10151c,.32,.2), glass= new THREE.MeshPhysicalMaterial({color:0x172c3c,roughness:.13,metalness:.38,transparent:true,opacity:.9}), rubber=mat(0x090b0e,.95), rim=mat(0x9aa4ad,.22,.85), lamp=new THREE.MeshStandardMaterial({color:0xddeeff,emissive:0xa6cfff,emissiveIntensity:1.7})
  const add=(geo,material,x,y,z,cast=true)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;root.add(m);return m}
  const suv=spec.shape==='suv'||spec.shape==='box', length=suv?4.55:4.35,width=suv?1.92:1.96,height=suv?1.15:.67
  const base=add(new THREE.BoxGeometry(width,height,length),paint,0,.72,0)
  base.scale.z=1
  if(!suv){
    const hood=add(new THREE.BoxGeometry(width*.94,.19,length*.34),paint,0,1.05,-length*.3)
    hood.rotation.x=-.025
    const cabinGeo=new THREE.CylinderGeometry(width*.39,width*.49,suv?1.2:.88,4,1,false,0,Math.PI)
    const cabin=add(new THREE.BoxGeometry(width*.78,.72,length*.47),glass,0,1.37,.05);cabin.scale.set(1,1,.96)
    const roof=add(new THREE.BoxGeometry(width*.7,.1,length*.36),paint,0,1.77,.12)
  }else{
    add(new THREE.BoxGeometry(width*.83,.92,length*.48),glass,0,1.72,.08)
    add(new THREE.BoxGeometry(width*.82,.12,length*.45),paint,0,2.22,.08)
  }
  add(new THREE.BoxGeometry(width*.98,.16,.22),dark,0,.48,-length*.48)
  add(new THREE.BoxGeometry(width*.98,.13,.2),dark,0,.48,length*.48)
  for(const side of [-1,1]){
    add(new THREE.BoxGeometry(.07,.13,.52),lamp,side*(width*.42),.82,-length*.49)
    add(new THREE.BoxGeometry(.07,.13,.48),mat(0xe22b35,.4),side*(width*.42),.8,length*.49)
    for(const z of [-length*.32,length*.32]){
      const wheel=new THREE.Group();wheel.position.set(side*(width*.51),.48,z);wheel.userData.front=z<0;root.add(wheel)
      const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.27,24),rubber);tire.rotation.z=Math.PI/2;wheel.add(tire)
      const disc=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.282,20),rim);disc.rotation.z=Math.PI/2;wheel.add(disc)
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.29,16),dark);hub.rotation.z=Math.PI/2;wheel.add(hub)
      wheel.userData.spin=true
    }
  }
  // Model-specific exterior details: aero, lighting, glass and trim.
  const frontZ=-length*.5, rearZ=length*.5
  add(new THREE.BoxGeometry(width*.58,.22,.10),dark,0,.62,frontZ-.035)
  add(new THREE.BoxGeometry(width*.72,.10,.12),dark,0,.52,rearZ+.025)
  for(const side of [-1,1]){
    add(new THREE.BoxGeometry(.13,.16,length*.58),dark,side*(width*.49),.48,0)
    const mirror=add(new THREE.BoxGeometry(.20,.12,.25),paint,side*(width*.51),1.43,-.52)
    mirror.rotation.y=side*.16
    add(new THREE.BoxGeometry(.025,.045,.17),lamp,side*(width*.615),1.44,-.52,false)
    // Side glass inserts make the cabin read as a designed vehicle rather than a single block.
    if(!suv){
      const sideGlass=add(new THREE.BoxGeometry(.025,.35,length*.30),glass,side*(width*.397),1.39,.12,false)
      sideGlass.rotation.z=side*.035
    }
  }
  // Front lighting and rear light bar are deliberately separate from the body paint.
  for(const side of [-1,1]){
    const head=add(new THREE.BoxGeometry(.34,.075,.045),lamp,side*width*.30,.91,frontZ-.075,false)
    head.rotation.y=side*.08
    add(new THREE.BoxGeometry(.30,.09,.055),mat(0xff2637,.35),side*width*.31,.88,rearZ+.075,false)
    add(new THREE.CylinderGeometry(.075,.075,.16,12),dark,side*.48,.43,rearZ+.09)
  }
  if(spec.shape==='wedge'){
    add(new THREE.BoxGeometry(width*.78,.11,.72),paint,0,1.08,-.72)
    add(new THREE.BoxGeometry(width*.72,.08,.28),dark,0,.47,frontZ-.12)
    for(const side of [-1,1]) add(new THREE.BoxGeometry(.10,.22,.52),dark,side*.76,.62,-.55)
  } else if(spec.shape==='track'){
    add(new THREE.BoxGeometry(width*.82,.13,.82),paint,0,1.08,-.72)
    add(new THREE.BoxGeometry(width*.9,.12,.42),dark,0,.49,frontZ-.12)
    for(const side of [-1,1]) add(new THREE.BoxGeometry(.12,.28,.68),dark,side*.82,.62,-.5)
  } else if(spec.shape==='suv'||spec.shape==='box'){
    add(new THREE.BoxGeometry(width*.72,.12,.12),dark,0,1.24,frontZ-.06)
    add(new THREE.BoxGeometry(width*.82,.14,.16),dark,0,.45,rearZ+.05)
  }
    if(spec.shape==='track'||spec.shape==='gt'){
    const wing=add(new THREE.BoxGeometry(width*.8,.08,.32),dark,0,1.5,length*.48)
    const a=add(new THREE.BoxGeometry(.07,.55,.07),dark,-width*.32,1.25,length*.4)
    const b=a.clone();b.position.x=width*.32;root.add(b)
  }
  root.userData.wheels=root.children.filter(x=>x.userData.spin)
  root.userData.paint=paint
  return root
}
const carAnchor=new THREE.Group();scene.add(carAnchor)
let selected=0,carMesh=null,driving=false,paused=false,speed=0,positionX=0,steer=0,distance=0,cameraMode=0,boostCharge=100
const keys=new Set(),touch={left:false,right:false,gas:false,brake:false,boost:false}
function selectCar(index){selected=index;const spec=CARS[index];if(carMesh)carAnchor.remove(carMesh);carMesh=makeCar(spec);carAnchor.add(carMesh);$('hud-model').textContent=spec.name;document.querySelectorAll('.car-card').forEach((c,i)=>c.classList.toggle('selected',i===index));$('start-drive').disabled=false;$('start-drive').textContent='START DRIVE';}
CARS.forEach((c,i)=>{const b=document.createElement('button');b.className='car-card'+(i===0?' selected':'');b.innerHTML='<span class="car-number">0'+(i+1)+'</span><span class="car-swatch" style="--paint:#'+c.color.toString(16).padStart(6,'0')+'"></span><span class="car-info"><b>'+c.name+'</b><small>'+c.brand+' · '+c.class+'</small><small>'+c.power+' HP · '+c.top+' KM/H</small></span><span class="car-arrow">↗</span>';b.addEventListener('click',()=>selectCar(i));$('car-list').append(b)})
selectCar(0)
function start(){driving=true;paused=false;$('garage-screen').classList.add('hidden');$('pause-screen').classList.add('hidden');$('hud').classList.remove('hidden');if(matchMedia('(pointer:coarse)').matches)$('touch-controls').classList.remove('hidden');toast('Drive safe. Find your line.')}
$('start-drive').addEventListener('click',start)
$('resume-drive').addEventListener('click',()=>{paused=false;$('pause-screen').classList.add('hidden');$('hud').classList.remove('hidden')})
$('back-garage').addEventListener('click',()=>{paused=false;driving=false;$('pause-screen').classList.add('hidden');$('hud').classList.add('hidden');$('touch-controls').classList.add('hidden');$('garage-screen').classList.remove('hidden')})
function pause(){if(!driving)return;paused=!paused;$('pause-screen').classList.toggle('hidden',!paused);$('hud').classList.toggle('hidden',paused)}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1900)}
function reset(){speed=0;positionX=0;distance=0;carAnchor.position.x=0;toast('Vehicle reset')}
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Escape')pause();if(e.code==='KeyC'){cameraMode=(cameraMode+1)%3;toast(['CHASE CAMERA','HOOD CAMERA','FAR CHASE'][cameraMode])}if(e.code==='KeyR')reset()})
addEventListener('keyup',e=>keys.delete(e.code))
document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;const down=e=>{e.preventDefault();touch[k]=true},up=e=>{e.preventDefault();touch[k]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)})
function controls(){
  let pad=null;try{pad=navigator.getGamepads?.().find(p=>p?.connected)}catch{}
  return {gas:keys.has('KeyW')||keys.has('ArrowUp')||touch.gas||(pad?.buttons[7]?.value||0),brake:keys.has('KeyS')||keys.has('ArrowDown')||touch.brake||(pad?.buttons[6]?.value||0),left:keys.has('KeyA')||keys.has('ArrowLeft')||touch.left||(pad?.axes[0]||0)<-.15,right:keys.has('KeyD')||keys.has('ArrowRight')||touch.right||(pad?.axes[0]||0)>.15,hand:keys.has('Space')||(pad?.buttons[0]?.pressed||false),boost:keys.has('ShiftLeft')||keys.has('ShiftRight')||touch.boost||(pad?.buttons[1]?.pressed||false)}
}
function update(dt){
 if(!driving||paused)return
 const c=controls(),spec=CARS[selected],gas=!!c.gas,brake=!!c.brake
 const boosting=!!c.boost&&boostCharge>0&&gas
 if(boosting)boostCharge=Math.max(0,boostCharge-24*dt);else boostCharge=Math.min(100,boostCharge+9*dt)
 const boostPower=boosting?1.32:1
 speed+=((gas?spec.accel*3.15*boostPower:0)-(brake?31:0)-(speed>0?1.1+speed*.022:0))*dt
 speed=THREE.MathUtils.clamp(speed,0,spec.top*(boosting?1.12:1))
 $('boost-fill').style.width=boostCharge+'%'
 $('boost-label').textContent=boosting?'BOOST ACTIVE':'BOOST'
 const turn=(c.left?-1:0)+(c.right?1:0)
 steer=THREE.MathUtils.damp(steer,turn,turn?5.5:3.1,dt)
 const speedFactor=.2+.8*Math.min(speed/110,1)
 positionX+=steer*speedFactor*(3.2/spec.mass)*dt
 if(c.hand)positionX+=steer*speedFactor*dt*.65
 positionX=THREE.MathUtils.clamp(positionX,-7.1,7.1)
 const roadOffset=distance%1800,trackZ=-roadOffset
 roadGroup.position.z=roadOffset
 sceneryGroup.position.z=roadOffset
 ground.position.z=roadOffset-820
 carAnchor.position.x=roadCenterX(trackZ)+positionX
 carAnchor.position.y=roadHeight(trackZ)+Math.sin(distance*.14)*.018*(speed/100)
 const curveHeading=-Math.atan2(roadCenterX(trackZ-1)-roadCenterX(trackZ+1),2)
 carAnchor.rotation.y=curveHeading-steer*.065*speedFactor
 carAnchor.rotation.z=-steer*.035*speedFactor
 carMesh.userData.wheels.forEach(w=>{w.rotation.x-=speed*dt*1.65;if(w.userData.front)w.rotation.y=steer*.32})
 distance+=speed*dt/3.6
 dashes.forEach(d=>{d.position.z+=speed*dt/3.6;if(d.position.z>12)d.position.z-=1800;const trackZ=d.position.z-roadOffset;d.position.x=roadCenterX(trackZ);d.position.y=roadHeight(trackZ)+.035;d.rotation.y=Math.atan2(roadCenterX(trackZ+1)-roadCenterX(trackZ-1),2)})
 roadside.forEach(p=>{p.position.z+=speed*dt/3.6;if(p.position.z>20)p.position.z-=1800;const trackZ=p.position.z-roadOffset;p.position.x=roadCenterX(trackZ)+p.userData.side*9.5;p.position.y=roadHeight(trackZ)})
 $('speed').textContent=String(Math.round(speed)).padStart(3,'0')
 $('gear').textContent=speed<1?'N':speed<45?'1':speed<85?'2':speed<135?'3':speed<190?'4':speed<245?'5':'6'
}
function cameraUpdate(dt){
 const target=new THREE.Vector3(carAnchor.position.x,carAnchor.position.y+1.0,0)
 const modes=[new THREE.Vector3(0,4.2,9.7),new THREE.Vector3(0,1.48,-.72),new THREE.Vector3(0,6.2,15)]
 camera.position.lerp(target.clone().add(modes[cameraMode]),1-Math.exp(-dt*(cameraMode===1?7:3.2)))
 const lookZ=cameraMode===1?-35:-9
 camera.lookAt(target.x, cameraMode===1?carAnchor.position.y+1.35:carAnchor.position.y+1.0, lookZ)
}
let last=performance.now()
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;update(dt);cameraUpdate(dt);renderer.render(scene,camera)}
requestAnimationFrame(frame)
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))})
$('garage-screen').classList.remove('hidden')
