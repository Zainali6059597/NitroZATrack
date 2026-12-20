import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { screenScale as stradaScreenScale } from './strada-fidelity.js'
import { StradaCompatibilityAdapter } from './strada-compat.js'
import { splitInstancedMeshByZ, updateChunkVisibility } from './strada-streaming.js'

const CARS = [
  {name:'911 CARRERA S',brand:'PORSCHE',model:'CARRERA S',class:'SPORTS COUPE',power:443,top:308,accel:12.8,mass:1.0,grip:1.08,wheelbase:2.45,stance:1.92,ride:0.04,steer:1.04,stability:1.12,brake:1.02,offroad:0.92,spring:1.02,damping:1.08,roll:1.0,steerRate:5.5,color:0xcbd2db,asset:'./assets/cars/rear-engine-sports-coupe.glb'},
  {name:'REVUELTO',brand:'LAMBORGHINI',model:'REVUELTO',class:'HYBRID SUPERSPORT',power:1001,top:350,accel:17.2,mass:.94,grip:1.02,wheelbase:2.62,stance:2.04,ride:0.02,steer:1.10,stability:.98,brake:1.06,offroad:.72,spring:1.18,damping:1.16,roll:.82,steerRate:6.2,color:0xe8b52e,asset:'./assets/cars/mid-engine-supercar.glb'},
  {name:'720S',brand:'MCLAREN',model:'720S',class:'SUPERCAR',power:710,top:341,accel:16.2,mass:.92,grip:1.04,wheelbase:2.58,stance:2.00,ride:0.015,steer:1.08,stability:1.02,brake:1.08,offroad:.74,spring:1.2,damping:1.18,roll:.78,steerRate:6.4,color:0xb8c6d3,asset:'./assets/cars/hypercar.glb'},
  {name:'911 GT3 RS',brand:'PORSCHE',model:'GT3 RS',class:'TRACK WEAPON',power:518,top:296,accel:13.4,mass:.98,grip:1.16,wheelbase:2.48,stance:2.02,ride:0.01,steer:1.12,stability:1.16,brake:1.14,offroad:.68,spring:1.24,damping:1.22,roll:.72,steerRate:6.6,color:0xd9dce1,asset:'./assets/cars/track-day-coupe.glb'},
  {name:'DEFENDER',brand:'LAND ROVER',model:'DEFENDER 110',class:'PERFORMANCE SUV',power:395,top:210,accel:7.2,mass:1.28,grip:.84,wheelbase:2.78,stance:1.98,ride:0.16,steer:.82,stability:1.28,brake:.92,offroad:1.28,spring:.78,damping:.92,roll:1.3,steerRate:4.2,color:0x6d8276,asset:'./assets/cars/boxy-off-roader.glb'},
  {name:'AMG GT',brand:'MERCEDES-AMG',model:'GT 63',class:'GRAND TOURER',power:577,top:315,accel:10.8,mass:1.12,grip:.98,wheelbase:2.70,stance:2.00,ride:0.07,steer:.94,stability:1.18,brake:1.02,offroad:.92,spring:.94,damping:1.12,roll:1.08,steerRate:4.8,color:0x202a38,asset:'./assets/cars/grand-tourer.glb'},
  {name:'G-WAGON',brand:'MERCEDES-BENZ',model:'G 63',class:'LUXURY 4X4',power:577,top:240,accel:8.2,mass:1.42,grip:.78,wheelbase:2.85,stance:2.02,ride:0.19,steer:.76,stability:1.34,brake:.88,offroad:1.42,spring:.72,damping:.88,roll:1.38,steerRate:4.0,color:0x7b1f2a,asset:'./assets/cars/ranger-4x4.glb'}
]
const $=id=>document.getElementById(id)
const scene=new THREE.Scene()
scene.background=new THREE.Color(0x9db4c8)
scene.fog=new THREE.Fog(0x9db4c8,100,520)
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,900)
const mobileRender=matchMedia('(pointer:coarse)').matches
let driveCanvas=$('drive-world')
driveCanvas.tabIndex=0
let rendererInitError=null
let renderer
try{renderer=new THREE.WebGLRenderer({canvas:driveCanvas,antialias:false,powerPreference:'default',failIfMajorPerformanceCaveat:false,stencil:false,depth:true,preserveDrawingBuffer:false})}catch(error){rendererInitError=String(error?.message||error);driveCanvas.dataset.zaRendererError=rendererInitError;console.error('ZA renderer initialization failed:',error);const failure=document.createElement('div');failure.id='za-render-fatal';failure.style.cssText='position:fixed;z-index:99999;inset:16px auto auto 16px;max-width:calc(100vw - 32px);padding:14px 16px;background:#260d12;color:#ffe6e8;border:1px solid #e34b5a;border-radius:8px;font:12px/1.5 ui-monospace,monospace';failure.textContent='ZA RACING · WEBGL INITIALIZATION FAILED · '+rendererInitError;document.body.append(failure);throw error}
const renderPixelRatio=stradaScreenScale(innerWidth,innerHeight,devicePixelRatio,mobileRender?.82:1,520000)
renderer.setPixelRatio(Math.max(.65,renderPixelRatio))
renderer.setSize(innerWidth,innerHeight,false)
const modelPreviewDiagnostics={state:'idle',requestedAsset:null,loadedAsset:null,loadStartedAt:null,loadFinishedAt:null,loadDurationMs:null,lastError:null,meshCount:0,visibleMeshCount:0,materialCount:0,triangleEstimate:0,worldBounds:null,inCameraFrustum:false,selectionIndex:null,selectionName:null}
const renderDiagnostics={rendererReady:true,contextLost:false,contextLossCount:0,contextLostAt:null,contextRestoredAt:null,contextLossStatusMessage:null,contextRestorationCount:0,recoveryStage:'IDLE',shaderCompileError:null,contextAttributes:renderer.getContext().getContextAttributes(),gpuRenderer:(()=>{const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)})(),rendererGeneration:1,rebuildAttempts:0,rebuildSucceeded:0,frameCount:0,lastRenderAt:0,lastRenderError:null,canvasWidth:0,canvasHeight:0,drawCalls:0,triangles:0,gpuGeometries:0,gpuTextures:0,visibleMeshes:0,totalMeshes:0,roadVisible:false,showroomVisible:true,vehicleLoaded:false,vehicleVisible:false,vehicleBounds:null,cameraPosition:null,cameraDirection:null,fps:0}
let diagnosticFrameWindow=performance.now(),diagnosticFrameCount=0
function inspectRenderState(now){
 const gl=renderer.getContext(),rect=driveCanvas.getBoundingClientRect();let totalMeshes=0,visibleMeshes=0
 scene.traverse(node=>{if(node.isMesh){totalMeshes++;let visible=node.visible,parent=node.parent;while(visible&&parent){visible=parent.visible;parent=parent.parent}if(visible)visibleMeshes++}})
 const direction=new THREE.Vector3();camera.getWorldDirection(direction);camera.updateMatrixWorld(true)
 let vehicleBounds=null,vehicleVisible=!!carMesh&&carMesh.visible,carMeshCount=0,carVisibleMeshCount=0
 if(carMesh){const bounds=new THREE.Box3().setFromObject(carMesh);const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());const frustum=new THREE.Frustum();frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const finite=[center.x,center.y,center.z,size.x,size.y,size.z].every(Number.isFinite);const inCameraFrustum=finite&&frustum.intersectsBox(bounds);carMesh.traverse(node=>{if(node.isMesh){carMeshCount++;let visible=node.visible,parent=node.parent;while(visible&&parent){visible=parent.visible;parent=parent.parent}if(visible)carVisibleMeshCount++}});vehicleBounds={center:center.toArray().map(v=>+v.toFixed(2)),size:size.toArray().map(v=>+v.toFixed(2)),finite,inCameraFrustum};Object.assign(modelPreviewDiagnostics,{meshCount:carMeshCount,visibleMeshCount:carVisibleMeshCount,worldBounds:vehicleBounds,inCameraFrustum});if(typeof window!=='undefined')window.__ZA_MODEL_PREVIEW_DIAGNOSTICS__=JSON.parse(JSON.stringify(modelPreviewDiagnostics))}
 const elapsed=now-diagnosticFrameWindow
 if(elapsed>=1000){renderDiagnostics.fps=+(diagnosticFrameCount*1000/elapsed).toFixed(1);diagnosticFrameCount=0;diagnosticFrameWindow=now}
 Object.assign(renderDiagnostics,{rendererReady:!!renderer,contextLost:gl.isContextLost(),canvasWidth:driveCanvas.width,canvasHeight:driveCanvas.height,cssWidth:+rect.width.toFixed(1),cssHeight:+rect.height.toFixed(1),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,gpuGeometries:renderer.info.memory.geometries,gpuTextures:renderer.info.memory.textures,visibleMeshes,totalMeshes,roadVisible:roadGroup.visible&&road.visible,showroomVisible:showroom.visible,vehicleLoaded:!!carMesh,vehicleVisible,vehicleBounds,cameraPosition:camera.position.toArray().map(v=>+v.toFixed(2)),cameraDirection:direction.toArray().map(v=>+v.toFixed(3)),frameCount:renderDiagnostics.frameCount,lastRenderAt:+now.toFixed(1)})
 const status=renderDiagnostics.lastRenderError?'RENDER ERROR':renderDiagnostics.contextLost?'WEBGL CONTEXT LOST':renderDiagnostics.canvasWidth>0&&renderDiagnostics.canvasHeight>0&&renderDiagnostics.drawCalls>0&&renderDiagnostics.visibleMeshes>0?'RENDER PASS':'RENDER CHECK'
 const el=document.getElementById('za-render-diagnostics');if(el)el.textContent='MODEL '+modelPreviewDiagnostics.state.toUpperCase()+' · '+(modelPreviewDiagnostics.loadedAsset||modelPreviewDiagnostics.requestedAsset||'no asset')+' · CAR MESH '+carVisibleMeshCount+'/'+carMeshCount+' · FRUSTUM '+(modelPreviewDiagnostics.inCameraFrustum?'IN':'OUT')+' · '+status+' · '+renderDiagnostics.canvasWidth+'×'+renderDiagnostics.canvasHeight+' · last submit '+renderDiagnostics.drawCalls+' calls / '+renderDiagnostics.triangles+' tris · '+renderDiagnostics.visibleMeshes+'/'+renderDiagnostics.totalMeshes+' meshes · '+(renderDiagnostics.vehicleVisible?'CAR VISIBLE':'CAR NOT VISIBLE')+' · '+(renderDiagnostics.roadVisible?'ROAD ON':'ROAD OFF')+' · '+renderDiagnostics.fps+' FPS · frames '+renderDiagnostics.frameCount+' · GEOM '+renderDiagnostics.gpuGeometries+' · TEX '+renderDiagnostics.gpuTextures+' · GEN '+renderDiagnostics.rendererGeneration+' · rebuild '+renderDiagnostics.rebuildSucceeded+'/'+renderDiagnostics.rebuildAttempts+' · losses '+renderDiagnostics.contextLossCount+' · restores '+renderDiagnostics.contextRestorationCount+' · RECOVERY '+renderDiagnostics.recoveryStage+' · GPU '+renderDiagnostics.gpuRenderer+' · ATTR '+JSON.stringify(renderDiagnostics.contextAttributes)+' · LOSS '+(renderDiagnostics.contextLossStatusMessage||'none')+(renderDiagnostics.shaderCompileError?' · SHADER '+renderDiagnostics.shaderCompileError:'')+(renderDiagnostics.lastRenderError?' · '+renderDiagnostics.lastRenderError:'')
 if(typeof window!=='undefined')window.__ZA_RENDER_DIAGNOSTICS__=JSON.parse(JSON.stringify(renderDiagnostics))
}
function runMinimalWebGLProbe(onReleased){
 let result={testedAt:new Date().toISOString(),supported:false,contextType:null,version:null,maxTextureSize:null,clearPixel:null,clearSucceeded:false,contextReleased:false,error:null}
 const probeCanvas=document.createElement('canvas');probeCanvas.width=probeCanvas.height=16
 let released=false
 const publish=()=>{if(typeof window!=='undefined')window.__ZA_WEBGL_PROBE__=result;const panel=document.getElementById('za-webgl-probe');if(panel)panel.textContent='FRESH CONTEXT PROBE · '+(result.clearSucceeded?'PASS':'FAIL')+' · '+(result.contextType||'none')+' · '+(result.version||result.error||'no details')+' · MAX TEX '+(result.maxTextureSize||'—')+' · GPU '+(result.renderer||'unknown')+' · PIXEL '+(result.clearPixel||'—')+' · RELEASE '+(result.contextReleased?'YES':'PENDING')}
 const finish=()=>{if(released)return;released=true;result.contextReleased=true;probeCanvas.remove();publish();if(typeof onReleased==='function')onReleased()}
 try{
  const contextOptions={alpha:false,antialias:false,depth:true,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'default',failIfMajorPerformanceCaveat:false}
  const gl=probeCanvas.getContext('webgl2',contextOptions)
  if(!gl)throw new Error('Fresh WebGL context creation returned null')
  result.supported=true;result.contextType=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext?'webgl2':'webgl'
  result.version=gl.getParameter(gl.VERSION);result.maxTextureSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);result.contextAttributes=gl.getContextAttributes();const debugInfo=gl.getExtension('WEBGL_debug_renderer_info');result.renderer=debugInfo?gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);result.vendor=debugInfo?gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR)
  gl.viewport(0,0,16,16);gl.clearColor(.2,.4,.6,1);gl.clear(gl.COLOR_BUFFER_BIT)
  const pixel=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
  result.clearPixel=Array.from(pixel);result.clearSucceeded=pixel[0]>=48&&pixel[0]<=55&&pixel[1]>=99&&pixel[1]<=107&&pixel[2]>=150&&pixel[2]<=158&&gl.getError()===gl.NO_ERROR
  const lose=gl.getExtension('WEBGL_lose_context')
  if(lose){probeCanvas.addEventListener('webglcontextlost',finish,{once:true});publish();lose.loseContext();setTimeout(finish,1200)}
  else finish()
 }catch(error){result.error=String(error?.message||error);finish()}
 publish();return result
}
function configureRenderer(target){
 target.setPixelRatio(Math.max(.65,stradaScreenScale(innerWidth,innerHeight,devicePixelRatio,mobileRender?.82:1,520000)))
 target.setSize(innerWidth,innerHeight,false)
 target.shadowMap.enabled=false;target.shadowMap.autoUpdate=false;target.info.autoReset=true
 target.outputColorSpace=THREE.SRGBColorSpace;target.toneMapping=THREE.ACESFilmicToneMapping;target.toneMappingExposure=1.08
 if(target.debug){target.debug.checkShaderErrors=true;target.debug.onShaderError=(gl,program,vertexShader,fragmentShader)=>{renderDiagnostics.shaderCompileError='VERTEX '+(gl.getShaderInfoLog(vertexShader)||'OK')+' · FRAGMENT '+(gl.getShaderInfoLog(fragmentShader)||'OK');console.error('ZA Racing shader compile failure:',renderDiagnostics.shaderCompileError)}}
}
let rendererRecoveryInFlight=false
function rebuildRenderer(lostCanvas){
 if(lostCanvas!==driveCanvas||rendererRecoveryInFlight)return
 rendererRecoveryInFlight=true
 renderDiagnostics.recoveryStage='WAITING FOR GPU SLOT'
 const previousRenderer=renderer,replacement=lostCanvas.cloneNode(false)
 replacement.id='drive-world';lostCanvas.replaceWith(replacement);driveCanvas=replacement;driveCanvas.tabIndex=0
 // Drop every live reference to the old renderer before asking the browser for another GPU context.
 renderer=null;stradaCompat=null;renderDiagnostics.rendererReady=false
 if(typeof window!=='undefined')delete window.__ZA_STRADA_COMPAT__
 try{previousRenderer?.dispose()}catch(disposeError){console.warn('Old lost WebGL renderer disposal:',disposeError)}
 const createReplacement=()=>{
  let candidate=null
  try{
   candidate=new THREE.WebGLRenderer({canvas:driveCanvas,antialias:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:false,stencil:false,depth:true,preserveDrawingBuffer:false})
   renderer=candidate
   configureRenderer(renderer);stradaCompat=new StradaCompatibilityAdapter({renderer,scene,camera,canvas:driveCanvas,road,vehicleProvider:()=>carMesh,simulationProvider:()=>({speed,distance,steer,positionX,driving,paused})});if(typeof window!=='undefined')window.__ZA_STRADA_COMPAT__=()=>stradaCompat.report();attachRendererContextEvents(driveCanvas)
   rendererRecoveryInFlight=false
   renderDiagnostics.rendererReady=true;renderDiagnostics.contextLost=false;renderDiagnostics.rendererGeneration++;renderDiagnostics.rebuildSucceeded++;renderDiagnostics.lastRenderError=null;renderDiagnostics.recoveryStage='RECREATED';renderDiagnostics.frameCount=0
   diagnosticFrameWindow=performance.now();diagnosticFrameCount=0;last=performance.now()
   console.info('ZA Racing renderer recreated after GPU recovery backoff')
  }catch(error){
   try{candidate?.dispose()}catch(disposeError){}
   rendererRecoveryInFlight=false
   renderDiagnostics.rendererReady=false;renderDiagnostics.lastRenderError='fresh WebGL context recreation failed: '+String(error?.message||error);console.error('ZA Racing fresh renderer rebuild failed:',error)
   if(renderDiagnostics.rebuildAttempts<2){
    renderDiagnostics.rebuildAttempts++;renderDiagnostics.recoveryStage='RETRY BACKOFF'
    const retryCanvas=driveCanvas
    setTimeout(()=>rebuildRenderer(retryCanvas),3500)
   }else{
    renderDiagnostics.recoveryStage='GPU CONTEXT UNAVAILABLE'
    if(!window.__ZA_WEBGL_PROBE__)runMinimalWebGLProbe()
   }
  }
 }
 // Give the browser/GPU process time to retire the lost context before requesting another one.
 requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(createReplacement,900)))
}
function attachRendererContextEvents(canvas){
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();if(canvas!==driveCanvas)return
  renderDiagnostics.contextLost=true;renderDiagnostics.contextLossCount++;renderDiagnostics.contextLostAt=performance.now();renderDiagnostics.contextLossStatusMessage=event.statusMessage||'no browser status message';renderDiagnostics.lastRenderError='WebGL context lost'+(event.statusMessage?' · '+event.statusMessage:'')
  console.error('ZA Racing WebGL context lost; waiting for native restoration before forced context release')
  setTimeout(()=>{
   if(canvas!==driveCanvas)return
   let currentGL=null;try{currentGL=renderer.getContext()}catch(error){}
   if(currentGL&&!currentGL.isContextLost()){
    if(renderDiagnostics.contextLost){renderDiagnostics.contextLost=false;renderDiagnostics.contextRestorationCount++;renderDiagnostics.contextRestoredAt=performance.now();renderDiagnostics.lastRenderError=null;renderer.resetState();configureRenderer(renderer);last=performance.now()}
    renderDiagnostics.recoveryStage='NATIVE RESTORE';inspectRenderState(performance.now());return
   }
   renderDiagnostics.recoveryStage='FORCE RELEASE + RECREATE'
   if(renderDiagnostics.rebuildAttempts<2){renderDiagnostics.rebuildAttempts++;rebuildRenderer(canvas)}
  },1400)
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  if(canvas!==driveCanvas)return
  renderDiagnostics.contextLost=false;renderDiagnostics.contextRestorationCount++;renderDiagnostics.contextRestoredAt=performance.now();renderDiagnostics.lastRenderError=null
  renderer.resetState();configureRenderer(renderer);last=performance.now();console.info('ZA Racing original WebGL context restored')
 })
}
attachRendererContextEvents(driveCanvas)
configureRenderer(renderer)
let stradaCompat=null
scene.add(new THREE.HemisphereLight(0xddeaff,0x34404a,2.0))
const sun=new THREE.DirectionalLight(0xffe4c2,2.55);sun.position.set(-65,100,35);sun.castShadow=false;scene.add(sun)
const skyFill=new THREE.DirectionalLight(0x9cc9ef,.8);skyFill.position.set(55,35,-90);scene.add(skyFill)
const roadFill=new THREE.DirectionalLight(0xffffff,.35);roadFill.position.set(0,18,30);scene.add(roadFill)
scene.add(new THREE.HemisphereLight(0xb8d7f2,0x5c665d,.42))
const mat=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
const roadMat=mat(0x252a31,.95), lineMat=mat(0xe9edf0,.6), grassMat=mat(0x465c4a,1), barrierMat=mat(0x87919a,.72,.45)
// A continuous ribbon road follows a broad S-curve through the mountain pass.
const roadCenterX=z=>22*Math.sin(z*Math.PI*2/1800)+7*Math.sin(z*Math.PI*4/1800)
const roadHeight=z=>.65*Math.sin(z*Math.PI*2/1800)+.22*Math.sin(z*Math.PI*4/1800)
const roadBank=z=>THREE.MathUtils.clamp(-Math.atan2(roadCenterX(z+2)-2*roadCenterX(z)+roadCenterX(z-2),4)*.9,-.105,.105)
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1900,2100),grassMat);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.2,-820);ground.receiveShadow=true;scene.add(ground)
const roadGroup=new THREE.Group();scene.add(roadGroup)
const roadVertices=[],roadIndices=[],edgePoints=[[],[]]
const roadSteps=600,roadStart=24,roadEnd=-1800,roadWidth=15
for(let i=0;i<=roadSteps;i++){
  const z=roadStart+(roadEnd-roadStart)*i/roadSteps,x=roadCenterX(z),y=roadHeight(z),bank=roadBank(z),half=roadWidth/2,edgeY=half*Math.sin(bank)
  roadVertices.push(x-half,y-edgeY,z,x+half,y+edgeY,z)
  edgePoints[0].push(new THREE.Vector3(x-half,y-edgeY+.035,z))
  edgePoints[1].push(new THREE.Vector3(x+half,y+edgeY+.035,z))
  if(i<roadSteps){const a=i*2;roadIndices.push(a,a+1,a+2,a+1,a+3,a+2)}
}
const roadGeometry=new THREE.BufferGeometry()
roadGeometry.setAttribute('position',new THREE.Float32BufferAttribute(roadVertices,3))
roadGeometry.setIndex(roadIndices);roadGeometry.computeVertexNormals()
const road=new THREE.Mesh(roadGeometry,roadMat);road.receiveShadow=true;roadGroup.add(road)
stradaCompat=new StradaCompatibilityAdapter({renderer,scene,camera,canvas:driveCanvas,road,vehicleProvider:()=>carMesh,simulationProvider:()=>({speed,distance,steer,positionX,driving,paused})})
if(typeof window!=='undefined')window.__ZA_STRADA_COMPAT__=()=>stradaCompat.report()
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
const dashGroup=new THREE.Group();scene.add(dashGroup)
const dashGeometry=new THREE.BoxGeometry(.14,.035,7),dashMesh=new THREE.InstancedMesh(dashGeometry,lineMat,98),dashDummy=new THREE.Object3D(),dashes=[]
dashMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);dashGroup.add(dashMesh)
for(let z=-20;z>-1780;z-=18)dashes.push({z})
function updateDashInstances(roadOffset=0){for(let i=0;i<dashes.length;i++){const z=dashes[i].z,localZ=z-roadOffset;dashDummy.position.set(roadCenterX(localZ),roadHeight(localZ)+.035,z);dashDummy.rotation.set(0,Math.atan2(roadCenterX(localZ+1)-roadCenterX(localZ-1),2),roadBank(localZ));dashDummy.updateMatrix();dashMesh.setMatrixAt(i,dashDummy.matrix)}dashMesh.instanceMatrix.needsUpdate=true}
updateDashInstances(0)
const snowMat=mat(0xcbd4d7,.95)
const mountainMat=[mat(0x52636c,1),mat(0x65746d,1),mat(0x46575d,1)]
const mountainGroup=new THREE.Group();scene.add(mountainGroup)
const mountainMeshes=[0,1,2].map(i=>new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,6+i),mountainMat[i],110)),snowCaps=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,6),snowMat,60),mountainDummy=new THREE.Object3D(),snowDummy=new THREE.Object3D()
mountainMeshes.forEach(mesh=>{mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);mountainGroup.add(mesh)});snowCaps.instanceMatrix.setUsage(THREE.StaticDrawUsage);mountainGroup.add(snowCaps)
const mountainCounts=[0,0,0];let snowCount=0
for(let i=0;i<110;i++){const side=i%2?1:-1,z=-35-(i*37)%1660,x=side*(34+(i*29)%110),h=18+(i*17)%76,r=18+(i*11)%43,variant=i%3;mountainDummy.position.set(x,h/2-1,z);mountainDummy.rotation.set(0,(i%7)*.3,0);mountainDummy.scale.set(r,h,r);mountainDummy.updateMatrix();mountainMeshes[variant].setMatrixAt(mountainCounts[variant]++,mountainDummy.matrix);if(h>58){snowDummy.position.set(x,h*.91-1,z);snowDummy.rotation.copy(mountainDummy.rotation);snowDummy.scale.set(r*.32,h*.18,r*.32);snowDummy.updateMatrix();snowCaps.setMatrixAt(snowCount++,snowDummy.matrix)}}
mountainMeshes.forEach((mesh,i)=>{mesh.count=mountainCounts[i];mesh.instanceMatrix.needsUpdate=true});snowCaps.count=snowCount;snowCaps.instanceMatrix.needsUpdate=true
// Low-poly alpine scenery is batched into a small set of instanced draw calls.
const sceneryGroup=new THREE.Group();scene.add(sceneryGroup)
const pineTrunk=mat(0x493b30,.98),pineDark=mat(0x203b35,1),pineLight=mat(0x345247,1),rockMat=mat(0x626b70,1)
const trunkGeo=new THREE.CylinderGeometry(.16,.23,1.8,6),pineGeoA=new THREE.ConeGeometry(1.55,3.4,6),pineGeoB=new THREE.ConeGeometry(1.18,2.8,6),pineGeoC=new THREE.ConeGeometry(.82,2.2,6),rockGeo=new THREE.IcosahedronGeometry(1,0)
const treeTrunks=new THREE.InstancedMesh(trunkGeo,pineTrunk,78),treeCanopyA=new THREE.InstancedMesh(pineGeoA,pineDark,78),treeCanopyAAlt=new THREE.InstancedMesh(pineGeoA,pineLight,78),treeCanopyB=new THREE.InstancedMesh(pineGeoB,pineDark,78),treeCanopyC=new THREE.InstancedMesh(pineGeoC,pineLight,78),treeDummy=new THREE.Object3D()
for(const mesh of [treeTrunks,treeCanopyA,treeCanopyAAlt,treeCanopyB,treeCanopyC]){mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);sceneryGroup.add(mesh)}
let canopyDarkCount=0,canopyLightCount=0
for(let i=0;i<78;i++){const side=i%2?1:-1,z=-42-(i*43)%1710,offset=20+(i*19)%38,x=roadCenterX(z)+side*offset,scale=.78+(i%5)*.12,rotation=(i*1.7)%6.28;treeDummy.position.set(x,roadHeight(z)-.1+.9*scale,z);treeDummy.rotation.set(0,rotation,0);treeDummy.scale.setScalar(scale);treeDummy.updateMatrix();treeTrunks.setMatrixAt(i,treeDummy.matrix);const canopy=(mesh,index,y)=>{treeDummy.position.set(x,roadHeight(z)-.1+y*scale,z);treeDummy.rotation.set(0,rotation,0);treeDummy.scale.setScalar(scale);treeDummy.updateMatrix();mesh.setMatrixAt(index,treeDummy.matrix)};if(i%3===0)canopy(treeCanopyAAlt,canopyLightCount++,2.65);else canopy(treeCanopyA,canopyDarkCount++,2.65);canopy(treeCanopyB,i,4.05);canopy(treeCanopyC,i,5.15)}
for(const mesh of [treeTrunks,treeCanopyA,treeCanopyAAlt,treeCanopyB,treeCanopyC])mesh.instanceMatrix.needsUpdate=true;treeCanopyA.count=canopyDarkCount;treeCanopyAAlt.count=canopyLightCount
const rocks=new THREE.InstancedMesh(rockGeo,rockMat,52),rockDummy=new THREE.Object3D();rocks.instanceMatrix.setUsage(THREE.StaticDrawUsage)
for(let i=0;i<52;i++){const side=i%2?1:-1,z=-65-(i*61)%1690,offset=13+(i*13)%16;rockDummy.position.set(roadCenterX(z)+side*offset,roadHeight(z)+.1,z);rockDummy.scale.set(1.2+(i%4)*.5,.7+(i%3)*.35,1.5+(i%5)*.35);rockDummy.rotation.set(i*.31,i*.73,i*.19);rockDummy.updateMatrix();rocks.setMatrixAt(i,rockDummy.matrix)}rocks.instanceMatrix.needsUpdate=true;sceneryGroup.add(rocks)
const terrainDetailGroup=new THREE.Group();scene.add(terrainDetailGroup)
const detailGeo=new THREE.IcosahedronGeometry(1,0),detailMat=mat(0x77817e,1)
const terrainDetails=new THREE.InstancedMesh(detailGeo,detailMat,260),detailDummy=new THREE.Object3D()
for(let i=0;i<260;i++){const z=-18-(i*31)%1740,side=i%2?1:-1,off=25+(i*17)%100;detailDummy.position.set(roadCenterX(z)+side*off,roadHeight(z)-.15,z);detailDummy.scale.set(.7+(i%4)*.35,.25+(i%3)*.18,.9+(i%5)*.3);detailDummy.rotation.set(i*.31,i*.71,i*.17);detailDummy.updateMatrix();terrainDetails.setMatrixAt(i,detailDummy.matrix)}
terrainDetails.instanceMatrix.needsUpdate=true;terrainDetails.receiveShadow=true;terrainDetailGroup.add(terrainDetails)
const roadsideGroup=new THREE.Group();scene.add(roadsideGroup)
const postPoleGeo=new THREE.CylinderGeometry(.055,.08,1.2,6),postReflectorGeo=new THREE.BoxGeometry(.19,.2,.17),postCapGeo=new THREE.BoxGeometry(.24,.13,.14),reflectorMat=new THREE.MeshStandardMaterial({color:0xf4f0df,emissive:0x51482d,emissiveIntensity:.65,roughness:.28}),postCapMat=mat(0xe5e8eb)
const postPoles=new THREE.InstancedMesh(postPoleGeo,barrierMat,100),postReflectors=new THREE.InstancedMesh(postReflectorGeo,reflectorMat,100),postCaps=new THREE.InstancedMesh(postCapGeo,postCapMat,100),roadsideDummy=new THREE.Object3D(),roadside=[]
for(const mesh of [postPoles,postReflectors,postCaps]){mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);roadsideGroup.add(mesh)}
for(let i=0;i<100;i++){const side=i%2?1:-1,z=-24-i*17;roadside.push({index:i,side,z})}
function updateRoadsideInstances(roadOffset=0){for(const p of roadside){const localZ=p.z-roadOffset,x=roadCenterX(localZ)+p.side*9.5,y=roadHeight(localZ);roadsideDummy.position.set(x,y+.6,p.z);roadsideDummy.rotation.set(0,0,0);roadsideDummy.scale.set(1,1,1);roadsideDummy.updateMatrix();postPoles.setMatrixAt(p.index,roadsideDummy.matrix);roadsideDummy.position.y=y+.91;roadsideDummy.updateMatrix();postReflectors.setMatrixAt(p.index,roadsideDummy.matrix);roadsideDummy.position.y=y+1.15;roadsideDummy.updateMatrix();postCaps.setMatrixAt(p.index,roadsideDummy.matrix)}for(const mesh of [postPoles,postReflectors,postCaps])mesh.instanceMatrix.needsUpdate=true}
updateRoadsideInstances(0)
// Stream static scenery in 225m cells; retain the continuous road and live roadside batches.
const staticStreamMeshes=[...mountainMeshes,snowCaps,treeTrunks,treeCanopyA,treeCanopyAAlt,treeCanopyB,treeCanopyC,rocks,terrainDetails]
const staticStreamChunks=staticStreamMeshes.flatMap(mesh=>splitInstancedMeshByZ(mesh,THREE,{trackLength:1800,chunkLength:225}))
const streamDiagnostics={totalChunks:staticStreamChunks.length,visibleChunks:staticStreamChunks.length,culledChunks:0,lastRoadOffset:0}
function updateEnvironmentStreaming(roadOffset){
 const result=updateChunkVisibility(staticStreamChunks,roadOffset,{trackLength:1800,viewDistance:480})
 Object.assign(streamDiagnostics,{visibleChunks:result.visible,culledChunks:result.culled,lastRoadOffset:+roadOffset.toFixed(2)})
 if(typeof window!=='undefined')window.__ZA_STREAMING_DIAGNOSTICS__={...streamDiagnostics}
}
updateEnvironmentStreaming(0)
const modelLoader=new GLTFLoader()
const modelCache=new Map()
const wheelAuditRegistry=new Map()
const wheelContactTelemetry={updatedAt:null,sampleCount:0,vehicle:null,active:false,speed:0,wheels:[],summary:{grounded:0,airborne:0,compressed:0,rebounding:0}}
if(typeof window!=='undefined'){window.__ZA_WHEEL_AUDIT__=wheelAuditRegistry;window.__ZA_WHEEL_CONTACT__=wheelContactTelemetry}
const auditPanel=document.createElement('section');auditPanel.id='za-wheel-audit';auditPanel.style.cssText='position:fixed;z-index:30;right:12px;bottom:12px;width:min(390px,calc(100vw - 24px));max-height:42vh;overflow:auto;padding:10px 12px;background:rgba(8,12,19,.94);border:1px solid #34516d;border-radius:10px;color:#e9f2ff;font:11px/1.45 ui-monospace,monospace;box-shadow:0 8px 28px #0008;';auditPanel.innerHTML='<div style="display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap"><b>WHEEL RIG AUDIT · 7 ASSETS · BUILD 42</b><span style="display:flex;gap:5px;flex-wrap:wrap"><button id="za-audit-run" type="button" style="background:#1c4161;color:white;border:1px solid #4d83a9;border-radius:6px;padding:5px 8px;font:inherit">RUN ALL 7</button><button id="za-render-stage-test" type="button" style="background:#493719;color:#ffe5b8;border:1px solid #9c7132;border-radius:6px;padding:5px 8px;font:inherit">RUN GPU STAGE TEST</button><button id="za-throttle-test" type="button" style="background:#24452f;color:#d8ffe3;border:1px solid #4b8b5d;border-radius:6px;padding:5px 8px;font:inherit">RUN 4S THROTTLE TEST</button><button id="za-audit-export" type="button" style="background:#182b3c;color:#bfe2ff;border:1px solid #41627c;border-radius:6px;padding:5px 8px;font:inherit" disabled>EXPORT JSON</button></span></div><div id="za-render-diagnostics" style="margin-top:8px;padding:7px 8px;border:1px solid #31536d;border-radius:6px;background:#0d1a27;color:#b9d8ef">RENDER CHECK · waiting for first frame</div><div id="za-render-stage-result" style="margin-top:6px;padding:7px 8px;border:1px solid #6b4c32;border-radius:6px;background:#21170f;color:#ffd9aa">GPU STAGES · not run</div><div id="za-webgl-probe" style="margin-top:6px;padding:7px 8px;border:1px solid #6b4c32;border-radius:6px;background:#21170f;color:#ffd9aa">FRESH CONTEXT PROBE · waiting</div><div id="za-input-diagnostics" style="margin-top:6px;padding:7px 8px;border:1px solid #31536d;border-radius:6px;background:#0d1a27;color:#b9d8ef">INPUT · waiting</div><div id="za-throttle-result" style="margin-top:6px;padding:7px 8px;border:1px solid #29465c;border-radius:6px;background:#0d1a27;color:#b9d8ef">THROTTLE TEST · idle</div><div id="za-contact-telemetry" style="margin-top:8px;padding:7px 8px;border:1px solid #29465c;border-radius:6px;background:#0d1a27;color:#b9d8ef">CONTACT TELEMETRY · waiting for vehicle</div><pre id="za-audit-output" style="white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0">No models audited yet.</pre>';document.body.append(auditPanel)
const auditOutput=document.getElementById('za-audit-output'),auditRun=document.getElementById('za-audit-run'),auditExport=document.getElementById('za-audit-export'),contactTelemetryOutput=document.getElementById('za-contact-telemetry')
const renderStageButton=document.getElementById('za-render-stage-test')
const renderStageTest={running:false,stages:[],startedAt:null,finishedAt:null}
async function runProgressiveRenderTest(){
 if(renderStageTest.running)return renderStageTest
 const panel=document.getElementById('za-render-stage-result')
 let gl=null
 try{if(renderer)gl=renderer.getContext()}catch(error){}
 if(!renderer||!gl||gl.isContextLost()){const blocked={error:'Main renderer WebGL context unavailable',stages:[],blocked:true,contextLost:!!gl?.isContextLost()};Object.assign(renderStageTest,blocked,{running:false,blockedReason:blocked.error,finishedAt:new Date().toISOString()});if(panel)panel.textContent='GPU STAGES · BLOCKED · MAIN WEBGL CONTEXT UNAVAILABLE';if(typeof window!=='undefined')window.__ZA_RENDER_STAGE_TEST__=JSON.parse(JSON.stringify(renderStageTest));return blocked}
 renderStageTest.running=true;renderStageTest.stages=[];renderStageTest.startedAt=new Date().toISOString()
 const roots=[ground,roadGroup,dashGroup,mountainGroup,sceneryGroup,terrainDetailGroup,roadsideGroup,carAnchor,showroom]
 const original=roots.map(root=>[root,root.visible])
 const stages=[
  {name:'EMPTY CLEAR',visible:[]},
  {name:'GARAGE + VEHICLE',visible:[carAnchor,showroom]},
  {name:'ROAD CORE',visible:[ground,roadGroup,dashGroup,carAnchor]},
  {name:'SCENERY BATCHES',visible:[ground,roadGroup,dashGroup,mountainGroup,sceneryGroup,terrainDetailGroup,roadsideGroup,carAnchor]},
  {name:'FULL ENVIRONMENT',visible:roots}
 ]
 try{
  for(const stage of stages){
   roots.forEach(root=>root.visible=stage.visible.includes(root))
   await new Promise(resolve=>requestAnimationFrame(resolve))
   const before=renderer.info.render.calls
   let error=null
   try{renderer.render(scene,camera);gl.finish();const code=gl.getError();if(code!==gl.NO_ERROR)error='WebGL error '+code}catch(e){error=String(e?.message||e)}
   const lost=gl.isContextLost()
   const result={name:stage.name,ok:!error&&!lost,contextLost:lost,error,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometryCount:renderer.info.memory.geometries,textureCount:renderer.info.memory.textures,frames:renderDiagnostics.frameCount,drawCallDelta:renderer.info.render.calls-before}
   renderStageTest.stages.push(result)
   if(panel)panel.textContent='GPU STAGES · '+renderStageTest.stages.map(r=>r.name+': '+(r.ok?'PASS':'FAIL '+(r.error||'CONTEXT LOST'))+' ('+r.drawCalls+' calls / '+r.triangles+' tris)').join(' · ')
   if(!result.ok)break
  }
 }finally{
  original.forEach(([root,visible])=>root.visible=visible)
  renderStageTest.running=false;renderStageTest.finishedAt=new Date().toISOString()
  if(typeof window!=='undefined')window.__ZA_RENDER_STAGE_TEST__=JSON.parse(JSON.stringify(renderStageTest))
  inspectRenderState(performance.now())
 }
 return renderStageTest
}
renderStageButton.addEventListener('click',()=>{runProgressiveRenderTest().catch(error=>{renderStageTest.running=false;const panel=document.getElementById('za-render-stage-result');if(panel)panel.textContent='GPU STAGES · ERROR · '+String(error?.message||error)})})

let wheelAuditRunId=0,auditRunning=false,testThrottleUntil=0
const throttleTest={active:false,samples:0,startSpeed:0,peakSpeed:0,startDistance:0,startSampleCount:0,minTravel:0,maxTravel:0,stateChanges:0,lastStates:''}
const throttleButton=document.getElementById('za-throttle-test'),throttleOutput=document.getElementById('za-throttle-result')
const disposedVehicleModels=new WeakSet()
function disposeVehicleModel(model){if(!model||disposedVehicleModels.has(model))return;disposedVehicleModels.add(model);const materials=new Set(),geometries=new Set();model.traverse(node=>{if(!node.isMesh)return;if(node.geometry)geometries.add(node.geometry);if(node.material)for(const material of (Array.isArray(node.material)?node.material:[node.material]))materials.add(material)});geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose())}
function wheelAuditSnapshot(){const models=CARS.map(spec=>{const record=wheelAuditRegistry.get(spec.name);return record?{name:spec.name,...record}:{name:spec.name,asset:spec.asset,status:'not-run',valid:false,error:null,found:[],missing:['FL','FR','RL','RR'],wheels:[]}});const completedAssets=models.filter(m=>m.status==='success'||m.status==='failed').length,successfulAssets=models.filter(m=>m.status==='success').length,failedAssets=models.filter(m=>m.status==='failed').length;return {schema:'za-racing-wheel-audit/v2',generatedAt:new Date().toISOString(),runId:wheelAuditRunId,expectedAssets:CARS.length,completedAssets,successfulAssets,failedAssets,complete:completedAssets===CARS.length,models}}
function renderWheelAudit(){const snapshot=wheelAuditSnapshot();auditExport.disabled=auditRunning||!snapshot.complete;auditOutput.textContent=snapshot.models.map(r=>{const status=r.status||'not-run',layout=r.measuredWheelLayout,mesh=r.meshOptimization,meshText=mesh?' · TOTAL '+mesh.sourceTotalMeshCount+' → '+mesh.retainedMeshCount+' · STATIC '+mesh.sourceStaticMeshCount+' · REMOVED '+mesh.removedStaticMeshCount+' · BATCHES '+mesh.mergedStaticMeshCount:'',alignmentText=layout?' · ALIGN '+(layout.alignmentValid?'PASS':'CHECK')+' · track Δ '+layout.trackWidthSpread+' · wheelbase Δ '+layout.wheelbaseSpread+' · axle offset '+layout.axleCenterOffset+' · pivot Δ max '+layout.maxAlignmentCorrection:'';return r.name+' · '+status.toUpperCase()+(r.valid?' · RIG PASS':' · RIG CHECK')+meshText+alignmentText+(r.error?' · '+r.error:'')+(r.found?.length?' · '+r.found.join(','):'')+' · missing: '+((r.missing||[]).join(',')||'none')+(r.wheels?.length?'\\n'+r.wheels.map(w=>w.corner+' '+w.node+' axis '+w.axis+' ['+w.spinAxis.join(',')+'] r='+w.radius+' pos='+w.x+','+w.y+','+w.z+' '+w.method).join('\\n'):'')}).join('\\n\\n')}
function exportWheelAudit(){const snapshot=wheelAuditSnapshot();if(auditRunning||!snapshot.complete){auditOutput.textContent='Audit incomplete: '+snapshot.completedAssets+'/'+snapshot.expectedAssets+' attempted.';return}const blob=new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='za-racing-wheel-audit-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
auditExport.addEventListener('click',exportWheelAudit)
async function runThrottleTest(){
 if(!carMesh){throttleOutput.textContent='THROTTLE TEST · BLOCKED · load a vehicle first';return}
 if(throttleTest.active)return
 if(!driving)start();if(paused){paused=false;$('pause-screen').classList.add('hidden');$('hud').classList.remove('hidden')}
 const startTime=performance.now(),startTelemetry=wheelContactTelemetry.wheels||[]
 Object.assign(throttleTest,{active:true,samples:0,startSpeed:speed,peakSpeed:speed,startDistance:distance,startSampleCount:wheelContactTelemetry.sampleCount,minTravel:Math.min(0,...startTelemetry.map(w=>w.travelRatio||0)),maxTravel:Math.max(0,...startTelemetry.map(w=>w.travelRatio||0)),stateChanges:0,lastStates:startTelemetry.map(w=>w.state).join('|')})
 testThrottleUntil=startTime+4200;throttleOutput.textContent='THROTTLE TEST · HOLDING GAS · 4.2 S'
 await new Promise(resolve=>setTimeout(resolve,4500))
 testThrottleUntil=0;throttleTest.active=false
 const finalTelemetry=wheelContactTelemetry,finalStates=(finalTelemetry.wheels||[]).map(w=>w.state).join('|')
 const result={schema:'za-racing-throttle-test/v1',vehicle:CARS[selected].name,durationMs:Math.round(performance.now()-startTime),startSpeed:+throttleTest.startSpeed.toFixed(2),endSpeed:+speed.toFixed(2),peakSpeed:+throttleTest.peakSpeed.toFixed(2),distanceDelta:+(distance-throttleTest.startDistance).toFixed(2),telemetrySamples:finalTelemetry.sampleCount-throttleTest.startSampleCount,grounded:finalTelemetry.summary.grounded,airborne:finalTelemetry.summary.airborne,maxAbsTravelRatio:+Math.max(Math.abs(throttleTest.minTravel),Math.abs(throttleTest.maxTravel),finalTelemetry.summary.maxAbsTravelRatio||0).toFixed(3),suspensionStateChanges:throttleTest.stateChanges,finalWheelStates:finalStates.split('|'),passed:speed>throttleTest.startSpeed+2&&finalTelemetry.sampleCount-throttleTest.startSampleCount>20}
 if(typeof window!=='undefined')window.__ZA_THROTTLE_TEST__=result
 throttleOutput.textContent=(result.passed?'THROTTLE PASS':'THROTTLE CHECK')+' · '+result.vehicle+' · '+result.startSpeed+' → '+result.endSpeed+' KM/H · peak '+result.peakSpeed+' · '+result.distanceDelta+' M · '+result.telemetrySamples+' samples · suspension Δ '+result.maxAbsTravelRatio+' · state changes '+result.suspensionStateChanges
 console.info('ZA Racing throttle test result:',result);return result
}
throttleButton.addEventListener('click',()=>{runThrottleTest().catch(error=>{throttleTest.active=false;testThrottleUntil=0;throttleOutput.textContent='THROTTLE TEST · ERROR · '+String(error?.message||error)})})
if(typeof window!=='undefined'){window.__ZA_WHEEL_AUDIT__=wheelAuditRegistry;window.__ZA_EXPORT_WHEEL_AUDIT__=exportWheelAudit;window.__ZA_GET_WHEEL_CONTACT__=()=>JSON.parse(JSON.stringify(wheelContactTelemetry));window.__ZA_RENDER_DIAGNOSTICS__=renderDiagnostics;window.__ZA_RENDER_STAGE_TEST__=renderStageTest;window.__ZA_RUN_RENDER_STAGE_TEST__=runProgressiveRenderTest}
auditRun.addEventListener('click',async()=>{if(auditRunning)return;auditRunning=true;const runId=++wheelAuditRunId;auditRun.disabled=true;auditRun.textContent='AUDITING 0/7';wheelAuditRegistry.clear();renderWheelAudit();let completed=0;try{for(const spec of CARS){if(runId!==wheelAuditRunId)break;const startedAt=Date.now();wheelAuditRegistry.set(spec.name,{asset:spec.asset,runId, status:'loading',valid:false,error:null,attemptedAt:new Date(startedAt).toISOString(),found:[],missing:['FL','FR','RL','RR'],wheels:[]});renderWheelAudit();try{const auditedModel=await loadVehicle(spec);const report=wheelAuditRegistry.get(spec.name);disposeVehicleModel(auditedModel);wheelAuditRegistry.set(spec.name,{...report,runId,status:'success',error:null,finishedAt:new Date().toISOString(),durationMs:Date.now()-startedAt})}catch(error){const message=String(error?.message||error||'Unknown asset load failure');console.error('Wheel audit asset failed:',spec.name,spec.asset,error);wheelAuditRegistry.set(spec.name,{asset:spec.asset,runId,status:'failed',valid:false,error:message,attemptedAt:new Date(startedAt).toISOString(),finishedAt:new Date().toISOString(),durationMs:Date.now()-startedAt,found:[],missing:['FL','FR','RL','RR'],wheels:[]})}completed++;auditRun.textContent='AUDITING '+completed+'/'+CARS.length;renderWheelAudit()}const snapshot=wheelAuditSnapshot();auditRun.textContent=snapshot.failedAssets?'AUDIT DONE · '+snapshot.failedAssets+' FAILED':'AUDIT COMPLETE'}finally{auditRunning=false;auditRun.disabled=false}})
async function loadVehicle(spec){
  modelPreviewDiagnostics.state='loading';modelPreviewDiagnostics.requestedAsset=spec.asset;modelPreviewDiagnostics.loadedAsset=null;modelPreviewDiagnostics.loadStartedAt=new Date().toISOString();modelPreviewDiagnostics.loadFinishedAt=null;modelPreviewDiagnostics.loadDurationMs=null;modelPreviewDiagnostics.lastError=null;modelPreviewDiagnostics.meshCount=0;modelPreviewDiagnostics.visibleMeshCount=0;modelPreviewDiagnostics.materialCount=0;modelPreviewDiagnostics.triangleEstimate=0;modelPreviewDiagnostics.worldBounds=null;modelPreviewDiagnostics.inCameraFrustum=false
  if(typeof window!=='undefined')window.__ZA_MODEL_PREVIEW_DIAGNOSTICS__=JSON.parse(JSON.stringify(modelPreviewDiagnostics))
  const loadStarted=performance.now()
  if(!modelCache.has(spec.asset)){const pending=modelLoader.loadAsync(spec.asset);modelCache.set(spec.asset,pending);pending.catch(()=>{if(modelCache.get(spec.asset)===pending)modelCache.delete(spec.asset)})}
  let gltf
  try{gltf=await modelCache.get(spec.asset)}catch(error){modelPreviewDiagnostics.state='failed';modelPreviewDiagnostics.lastError=String(error?.message||error);modelPreviewDiagnostics.loadFinishedAt=new Date().toISOString();modelPreviewDiagnostics.loadDurationMs=+(performance.now()-loadStarted).toFixed(1);if(typeof window!=='undefined')window.__ZA_MODEL_PREVIEW_DIAGNOSTICS__=JSON.parse(JSON.stringify(modelPreviewDiagnostics));throw error}
  const model=gltf.scene.clone(true)
  const paintMaterials=[],materialCloneCache=new Map()
  model.traverse(node=>{
    if(!node.isMesh)return
    if(node.geometry)node.geometry=node.geometry.clone()
    node.castShadow=true;node.receiveShadow=true
    if(node.material){
      const cloneMaterial=m=>{
        let cloned=materialCloneCache.get(m.uuid)
        if(!cloned){cloned=m.clone();cloned.envMapIntensity=1;materialCloneCache.set(m.uuid,cloned)}
        const names=(String(node.name)+' '+String(m.name)).toLowerCase()
        if(cloned.color && /paint|body|car.?body|exterior|shell|fender|bumper|hood|bonnet|door.?panel/.test(names)&&!paintMaterials.includes(cloned))paintMaterials.push(cloned)
        return cloned
      }
      node.material=Array.isArray(node.material)?node.material.map(cloneMaterial):cloneMaterial(node.material)
    }
  })
  const bounds=new THREE.Box3().setFromObject(model)
  const size=bounds.getSize(new THREE.Vector3())
  const center=bounds.getCenter(new THREE.Vector3())
  const targetLength=spec.wheelbase*1.82,targetWidth=spec.stance*1.04,targetHeight=spec.ride>.12?2.05:1.48
  const scaleZ=targetLength/Math.max(size.z,.001),scaleX=targetWidth/Math.max(size.x,.001),scaleY=targetHeight/Math.max(size.y,.001)
  model.scale.set(scaleX,scaleY,scaleZ)
  model.position.set(-center.x*scaleX,-bounds.min.y*scaleY,-center.z*scaleZ)
  model.rotation.y=Math.PI
  const wheels=[]
  const wheelSpecs=[
    {key:'FL',front:true,sideSign:-1,aliases:['wheelfl','wheelfrontleft','frontleftwheel','flwheel','wheellf','lfwheel','frontlefttire','frontlefttyre','tirefl','tyrefl']},
    {key:'FR',front:true,sideSign:1,aliases:['wheelfr','wheelfrontright','frontrightwheel','frwheel','wheelrf','rfwheel','frontrighttire','frontrighttyre','tirefr','tyrefr']},
    {key:'RL',front:false,sideSign:-1,aliases:['wheelrl','wheelrearleft','rearleftwheel','rlwheel','wheelbl','blwheel','rearlefttire','rearlefttyre','tirerl','tyrerl']},
    {key:'RR',front:false,sideSign:1,aliases:['wheelrr','wheelrearright','rearrightwheel','rrwheel','wheelbr','brwheel','rearrighttire','rearrighttyre','tirerr','tyrerr']}
  ]
  const normalizeWheelName=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'')
  const nodesByName=new Map(),namedWheelNodes=[]
  model.traverse(node=>{const key=normalizeWheelName(node.name);if(key&&!nodesByName.has(key))nodesByName.set(key,node);if(key)namedWheelNodes.push({key,node})})
  const usedWheelNodes=new Set()
  for(const specWheel of wheelSpecs){
    const exact=nodesByName.get('wheel'+specWheel.key.toLowerCase())
    const alias=specWheel.aliases.map(name=>nodesByName.get(name)).find(candidate=>candidate&&!usedWheelNodes.has(candidate))
    const cornerTokens=specWheel.key==='FL'?['frontleft','leftfront','wheelfl','flwheel']:specWheel.key==='FR'?['frontright','rightfront','wheelfr','frwheel']:specWheel.key==='RL'?['rearleft','leftrear','wheelrl','rlwheel']:['rearright','rightrear','wheelrr','rrwheel']
    const fuzzy=namedWheelNodes.find(entry=>!usedWheelNodes.has(entry.node)&&/(wheel|tire|tyre)/.test(entry.key)&&cornerTokens.some(token=>entry.key.includes(token)))?.node
    const node=[exact,alias,fuzzy].find(candidate=>candidate&&!usedWheelNodes.has(candidate))
    if(!node){console.warn('Wheel corner not found:',spec.name,specWheel.key,{available:namedWheelNodes.map(entry=>entry.key).filter(name=>/(wheel|tire|tyre)/.test(name))});continue}
    usedWheelNodes.add(node)
    node.updateWorldMatrix(true,true)
    const inverse=node.matrixWorld.clone().invert(),localBounds=new THREE.Box3()
    node.traverse(child=>{
      if(!child.isMesh||!child.geometry)return
      if(!child.geometry.boundingBox)child.geometry.computeBoundingBox()
      if(!child.geometry.boundingBox)return
      const relative=inverse.clone().multiply(child.matrixWorld)
      localBounds.union(child.geometry.boundingBox.clone().applyMatrix4(relative))
    })
    const dimensions=localBounds.isEmpty()?new THREE.Vector3(.32,.62,.62):localBounds.getSize(new THREE.Vector3())
    const dims=[dimensions.x,dimensions.y,dimensions.z]
    const axisIndex=dims.indexOf(Math.min(...dims))
    const spinAxis=new THREE.Vector3(axisIndex===0?1:0,axisIndex===1?1:0,axisIndex===2?1:0)
    const radius=(dims.filter((_,i)=>i!==axisIndex).reduce((sum,v)=>sum+v,0)/4)
    const hasWheelGeometry=!localBounds.isEmpty()&&dims.every(value=>Number.isFinite(value)&&value>0)
    if(!hasWheelGeometry)console.warn('Wheel node has no usable geometry:',spec.name,specWheel.key,node.name)
    wheels.push({
      node,front:specWheel.front,side:specWheel.sideSign>0,sideSign:specWheel.sideSign,
      spinAxis,steerAxis:new THREE.Vector3(0,1,0),spinAngle:0,
      baseQuaternion:node.quaternion.clone(),basePosition:node.position.clone(),
      basePositionY:node.position.y,suspensionOffset:0,suspensionVelocity:0,suspensionTravel:THREE.MathUtils.clamp((radius*.34+(spec.ride||0)*.18)*(spec.spring||1),.12,.30),
      radius:THREE.MathUtils.clamp(radius,.18,.75),springFrequency:THREE.MathUtils.clamp(11.5*Math.sqrt(spec.spring||1)*Math.sqrt(.36/THREE.MathUtils.clamp(radius,.18,.75)),8.5,15.5),dampingRatio:THREE.MathUtils.clamp(spec.damping||1,.72,1.4),axisLabel:['X','Y','Z'][axisIndex],geometryValid:hasWheelGeometry,geometrySize:dims.map(value=>+value.toFixed(3))
    })
  }
  // Conservative geometry fallback: require tyre-like local geometry and a plausible corner position.
  if(wheels.length<4){
    model.updateMatrixWorld(true)
    const candidates=[],modelBounds=new THREE.Box3().setFromObject(model),modelSize=modelBounds.getSize(new THREE.Vector3())
    model.traverse(node=>{
      if(!node.isMesh||!node.geometry||usedWheelNodes.has(node))return
      let ancestor=node.parent,overlapsNamedRig=false
      while(ancestor&&ancestor!==model){if(usedWheelNodes.has(ancestor)){overlapsNamedRig=true;break}ancestor=ancestor.parent}
      if(overlapsNamedRig)return
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox()
      if(!node.geometry.boundingBox)return
      const dimensions=node.geometry.boundingBox.getSize(new THREE.Vector3()),dims=[dimensions.x,dimensions.y,dimensions.z].sort((a,b)=>b-a)
      const roundness=dims[1]/Math.max(dims[0],.001),thinness=dims[2]/Math.max(dims[0],.001)
      const axisIndex=[dimensions.x,dimensions.y,dimensions.z].indexOf(Math.min(dimensions.x,dimensions.y,dimensions.z))
      const radius=(dims[0]+dims[1])*.25
      if(roundness<.62||thinness>.7||radius<.18||radius>.75)return
      node.updateWorldMatrix(true,false)
      const center=node.getWorldPosition(new THREE.Vector3())
      if(center.y>modelBounds.min.y+modelSize.y*.64||Math.abs(center.x)<modelSize.x*.17||Math.abs(center.z)<modelSize.z*.16)return
      candidates.push({node,center,dimensions,axisIndex,radius,roundness,thinness})
    })
    const halfX=Math.max(spec.stance*.5,.7),halfZ=Math.max(spec.wheelbase*.5,.8)
    const corners=[{key:'FL',front:true,sideSign:-1},{key:'FR',front:true,sideSign:1},{key:'RL',front:false,sideSign:-1},{key:'RR',front:false,sideSign:1}]
    const chosen=new Set(),frontRearZ=candidates.map(c=>c.center.z)
    const inferredFrontSign=frontRearZ.length?Math.sign(frontRearZ.reduce((a,b)=>a+b,0)/frontRearZ.length)||1:1
    for(const corner of corners){
      if(wheels.some(w=>w.front===corner.front&&w.sideSign===corner.sideSign))continue
      const targetX=corner.sideSign*halfX,targetZ=(corner.front?inferredFrontSign:-inferredFrontSign)*halfZ
      const ranked=candidates.filter(c=>!chosen.has(c.node)).map(c=>{
        const dx=Math.abs(c.center.x-targetX)/Math.max(halfX,.1),dz=Math.abs(c.center.z-targetZ)/Math.max(halfZ,.1)
        const distance=Math.hypot(dx,dz),score=distance+(1-c.roundness)*.45+c.thinness*.25
        return {...c,distance,score}
      }).sort((a,b)=>a.score-b.score)
      const candidate=ranked[0]
      if(!candidate||candidate.score>1.2)continue
      chosen.add(candidate.node);usedWheelNodes.add(candidate.node)
      const node=candidate.node,dimensions=candidate.dimensions,axisIndex=candidate.axisIndex
      const spinAxis=new THREE.Vector3(axisIndex===0?1:0,axisIndex===1?1:0,axisIndex===2?1:0)
      const confidence=THREE.MathUtils.clamp(1-candidate.score/1.5,0,1)
      wheels.push({node,front:corner.front,side:corner.sideSign>0,sideSign:corner.sideSign,spinAxis,steerAxis:new THREE.Vector3(0,1,0),spinAngle:0,baseQuaternion:node.quaternion.clone(),basePosition:node.position.clone(),basePositionY:node.position.y,suspensionOffset:0,suspensionTravel:THREE.MathUtils.clamp(candidate.radius*.40*(spec.spring||1),.12,.30),radius:candidate.radius,springFrequency:THREE.MathUtils.clamp(11.5*Math.sqrt(spec.spring||1)*Math.sqrt(.36/Math.max(candidate.radius,.18)),8.5,15.5),dampingRatio:THREE.MathUtils.clamp(spec.damping||1,.72,1.4),axisLabel:['X','Y','Z'][axisIndex],geometryValid:true,geometrySize:[dimensions.x,dimensions.y,dimensions.z].map(n=>+n.toFixed(3)),inferred:true,inferenceScore:+candidate.score.toFixed(3),inferenceDistance:+candidate.distance.toFixed(3),inferenceConfidence:+confidence.toFixed(2)})
    }
  }
    model.updateMatrixWorld(true)
  // Preserve imported GLB wheel pivots and measure their real layout; do not synthesize symmetric positions.
  if(wheels.length===4){
    model.updateMatrixWorld(true)
    const measured=wheels.map(w=>{const p=new THREE.Vector3();w.node.getWorldPosition(p);return {w,p}})
    const front=measured.filter(o=>o.w.front),rear=measured.filter(o=>!o.w.front)
    const left=measured.filter(o=>o.w.sideSign<0),right=measured.filter(o=>o.w.sideSign>0)
    const mean=items=>items.reduce((sum,o)=>sum+o.p.z,0)/Math.max(items.length,1)
    const trackWidth=Math.abs(right.reduce((sum,o)=>sum+o.p.x,0)/Math.max(right.length,1)-left.reduce((sum,o)=>sum+o.p.x,0)/Math.max(left.length,1))
    const wheelbaseMeasured=Math.abs(mean(front)-mean(rear))
    const modelBounds=new THREE.Box3().setFromObject(model),modelSizeForRig=modelBounds.getSize(new THREE.Vector3())
    const trackRatio=trackWidth/Math.max(modelSizeForRig.x,.001),wheelbaseRatio=wheelbaseMeasured/Math.max(modelSizeForRig.z,.001)
    const radii=wheels.map(w=>w.radius),radiusMin=Math.min(...radii),radiusMax=Math.max(...radii)
    const frontRadius=front.reduce((sum,o)=>sum+o.w.radius,0)/Math.max(front.length,1),rearRadius=rear.reduce((sum,o)=>sum+o.w.radius,0)/Math.max(rear.length,1)
    const cornerPositions=Object.fromEntries(measured.map(({w,p})=>[`${w.front?'F':'R'}${w.side?'R':'L'}`,{x:+p.x.toFixed(3),y:+p.y.toFixed(3),z:+p.z.toFixed(3)}]))
    const radiusSpread=radiusMax/Math.max(radiusMin,.001)
    const sideOrderValid=left.length===2&&right.length===2&&left.every(o=>o.p.x<0)&&right.every(o=>o.p.x>0)
    const axleOrderValid=front.length===2&&rear.length===2&&Math.abs(mean(front)-mean(rear))>modelSizeForRig.z*.22
    const geometryScaleValid=trackRatio>.25&&trackRatio<.95&&wheelbaseRatio>.25&&wheelbaseRatio<.95
    const radiusConsistencyValid=radiusSpread<1.8
    const average=items=>items.reduce((sum,o)=>sum+o.p.x,0)/Math.max(items.length,1)
    const frontTrackWidth=Math.abs(front[0].p.x-front[1].p.x),rearTrackWidth=Math.abs(rear[0].p.x-rear[1].p.x)
    const trackWidthSpread=Math.abs(frontTrackWidth-rearTrackWidth)/Math.max((frontTrackWidth+rearTrackWidth)*.5,.001)
    const leftWheelbase=Math.abs(left[0].p.z-left[1].p.z),rightWheelbase=Math.abs(right[0].p.z-right[1].p.z)
    const wheelbaseSpread=Math.abs(leftWheelbase-rightWheelbase)/Math.max(wheelbaseMeasured,.001)
    const axleCenterOffset=Math.abs(average(front)-average(rear))
    const frontVerticalSpread=Math.abs(front[0].p.y-front[1].p.y),rearVerticalSpread=Math.abs(rear[0].p.y-rear[1].p.y)
    const alignmentValid=trackWidthSpread<.14&&wheelbaseSpread<.12&&axleCenterOffset<trackWidth*.12&&frontVerticalSpread<Math.max(frontRadius*.22,.04)&&rearVerticalSpread<Math.max(rearRadius*.22,.04)
    model.userData.measuredWheelLayout={trackWidth:+trackWidth.toFixed(3),wheelbase:+wheelbaseMeasured.toFixed(3),frontAxleZ:+mean(front).toFixed(3),rearAxleZ:+mean(rear).toFixed(3),frontRadius:+frontRadius.toFixed(3),rearRadius:+rearRadius.toFixed(3),cornerPositions,trackRatio:+trackRatio.toFixed(3),wheelbaseRatio:+wheelbaseRatio.toFixed(3),radiusSpread:+radiusSpread.toFixed(3),frontTrackWidth:+frontTrackWidth.toFixed(3),rearTrackWidth:+rearTrackWidth.toFixed(3),trackWidthSpread:+trackWidthSpread.toFixed(3),leftWheelbase:+leftWheelbase.toFixed(3),rightWheelbase:+rightWheelbase.toFixed(3),wheelbaseSpread:+wheelbaseSpread.toFixed(3),axleCenterOffset:+axleCenterOffset.toFixed(3),frontVerticalSpread:+frontVerticalSpread.toFixed(3),rearVerticalSpread:+rearVerticalSpread.toFixed(3),sideOrderValid,axleOrderValid,geometryScaleValid,radiusConsistencyValid,alignmentValid,valid:sideOrderValid&&axleOrderValid&&geometryScaleValid&&radiusConsistencyValid&&alignmentValid}
    const meanX=items=>items.reduce((sum,o)=>sum+o.p.x,0)/Math.max(items.length,1),meanY=items=>items.reduce((sum,o)=>sum+o.p.y,0)/Math.max(items.length,1)
    const calibratedTrackWidth=(frontTrackWidth+rearTrackWidth)*.5
    let maxAlignmentCorrection=0
    for(const {w,p} of measured){const axle=w.front?front:rear,target=p.clone();target.x=meanX(axle)+w.sideSign*calibratedTrackWidth*.5;target.y=meanY(axle);target.z=mean(axle);const correction=p.distanceTo(target);maxAlignmentCorrection=Math.max(maxAlignmentCorrection,correction);w.alignmentCorrection=+correction.toFixed(4);w.node.parent.updateWorldMatrix(true,false);w.node.parent.worldToLocal(target);w.node.position.copy(target);w.node.updateWorldMatrix(true,false)}
    model.userData.measuredWheelLayout.maxAlignmentCorrection=+maxAlignmentCorrection.toFixed(4)
    for(const {w} of measured){w.basePosition.copy(w.node.position);w.basePositionY=w.node.position.y}
  }
  model.updateMatrixWorld(true)
  // Merge only static, single-material body meshes in model-local space.
  // Wheel pivots and every descendant remain untouched for calibration/animation.
  const wheelRoots=new Set(wheels.map(w=>w.node)),mergeBuckets=new Map()
  let sourceTotalMeshCount=0,sourceStaticMeshCount=0,mergedStaticMeshCount=0,removedStaticMeshCount=0
  const isWheelSubtree=node=>{let parent=node;while(parent&&parent!==model){if(wheelRoots.has(parent))return true;parent=parent.parent}return false}
  const attributeSignature=geometry=>Object.keys(geometry.attributes).sort().map(name=>{const a=geometry.attributes[name];return name+':'+a.itemSize+':'+a.normalized+':'+a.array.constructor.name}).join('|')+'|'+(geometry.index?'indexed':'nonindexed')
  const inverseModel=model.matrixWorld.clone().invert()
  model.traverse(node=>{
    if(!node.isMesh)return
    sourceTotalMeshCount++
    if(!node.geometry||!node.material||Array.isArray(node.material)||node.isSkinnedMesh||node.skeleton||node.morphTargetInfluences||Object.keys(node.geometry.morphAttributes||{}).some(key=>node.geometry.morphAttributes[key]?.length)||node.geometry.groups?.length||isWheelSubtree(node))return
    const signature=node.material.uuid+'|'+attributeSignature(node.geometry)
    let bucket=mergeBuckets.get(signature)
    if(!bucket){bucket={material:node.material,items:[]};mergeBuckets.set(signature,bucket)}
    const geometry=node.geometry.clone(),relative=inverseModel.clone().multiply(node.matrixWorld)
    geometry.applyMatrix4(relative)
    bucket.items.push({node,geometry});sourceStaticMeshCount++
  })
  for(const bucket of mergeBuckets.values()){
    if(bucket.items.length<2){bucket.items.forEach(item=>item.geometry.dispose());continue}
    let mergedGeometry=null
    try{mergedGeometry=mergeGeometries(bucket.items.map(item=>item.geometry),false)}catch(error){console.warn('Static mesh merge skipped:',error)}
    bucket.items.forEach(item=>item.geometry.dispose())
    if(!mergedGeometry)continue
    mergedGeometry.computeBoundingBox();mergedGeometry.computeBoundingSphere()
    const mergedMesh=new THREE.Mesh(mergedGeometry,bucket.material)
    mergedMesh.name='ZA_STATIC_MERGED_'+(++mergedStaticMeshCount)
    mergedMesh.castShadow=true;mergedMesh.receiveShadow=true
    model.add(mergedMesh)
    bucket.items.forEach(item=>{const parent=item.node.parent;if(parent){parent.remove(item.node);if(!item.node.parent)removedStaticMeshCount++}})
  }
  model.updateMatrixWorld(true)
  model.userData.meshOptimization={sourceTotalMeshCount,sourceStaticMeshCount,removedStaticMeshCount,mergedStaticMeshCount,retainedMeshCount:0}
  model.traverse(node=>{if(node.isMesh)model.userData.meshOptimization.retainedMeshCount++})
  model.userData.wheels=wheels
  model.userData.spec=spec
  let previewMeshes=0,previewMaterials=new Set(),previewTriangles=0
  model.traverse(node=>{if(!node.isMesh)return;previewMeshes++;for(const material of (Array.isArray(node.material)?node.material:[node.material]))if(material)previewMaterials.add(material);const position=node.geometry?.attributes?.position;if(position)previewTriangles+=Math.floor(position.count/3)})
  modelPreviewDiagnostics.state='loaded';modelPreviewDiagnostics.loadedAsset=spec.asset;modelPreviewDiagnostics.loadFinishedAt=new Date().toISOString();modelPreviewDiagnostics.loadDurationMs=+(performance.now()-loadStarted).toFixed(1);modelPreviewDiagnostics.meshCount=previewMeshes;modelPreviewDiagnostics.visibleMeshCount=previewMeshes;modelPreviewDiagnostics.materialCount=previewMaterials.size;modelPreviewDiagnostics.triangleEstimate=previewTriangles
  if(typeof window!=='undefined')window.__ZA_MODEL_PREVIEW_DIAGNOSTICS__=JSON.parse(JSON.stringify(modelPreviewDiagnostics))
  model.userData.paintMaterials=paintMaterials
  model.userData.wheelRadius=wheels.length?THREE.MathUtils.clamp(wheels.reduce((sum,w)=>sum+w.radius,0)/wheels.length,.18,.75):.36
  const expectedCorners=['FL','FR','RL','RR'],foundCorners=wheels.map(w=>(w.front?'F':'R')+(w.side?'R':'L'))
  const missingCorners=expectedCorners.filter(corner=>!foundCorners.includes(corner))
  const measuredLayoutValid=!!model.userData.measuredWheelLayout?.valid
  const wheelGeometryValid=wheels.length===4&&wheels.every(w=>w.geometryValid&&Number.isFinite(w.radius)&&w.radius>=.18&&w.radius<=.75&&w.spinAxis.lengthSq()>.98&&w.spinAxis.lengthSq()<1.02)
  model.userData.wheelRigValid=wheelGeometryValid&&new Set(wheels.map(w=>w.node.uuid)).size===4&&missingCorners.length===0&&measuredLayoutValid
  const audit=wheels.map(w=>{const p=new THREE.Vector3(),worldAxis=w.spinAxis.clone().transformDirection(w.node.matrixWorld);w.node.getWorldPosition(p);return {corner:(w.front?'F':'R')+(w.side?'R':'L'),node:w.node.name,nodeUuid:w.node.uuid,parent:w.node.parent?.name||null,axis:w.axisLabel,spinAxis:w.spinAxis.toArray().map(n=>+n.toFixed(3)),worldSpinAxis:worldAxis.toArray().map(n=>+n.toFixed(3)),radius:+w.radius.toFixed(3),geometry:w.geometrySize,geometryValid:w.geometryValid,axisUnitLength:+w.spinAxis.length().toFixed(4),suspensionTravel:+w.suspensionTravel.toFixed(3),x:+p.x.toFixed(3),y:+p.y.toFixed(3),z:+p.z.toFixed(3),method:w.inferred?'geometry-inferred':'named',inferenceScore:w.inferenceScore??null,inferenceDistance:w.inferenceDistance??null,inferenceConfidence:w.inferenceConfidence??1}})
  const modelSize=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
  model.userData.wheelRigReport={asset:spec.asset,meshOptimization:model.userData.meshOptimization,status:'loaded',error:null,valid:model.userData.wheelRigValid,geometryValid:wheelGeometryValid,layoutValid:measuredLayoutValid,alignmentValid:!!model.userData.measuredWheelLayout?.alignmentValid,modelScale:model.scale.toArray().map(n=>+n.toFixed(4)),modelSize:modelSize.toArray().map(n=>+n.toFixed(3)),found:foundCorners,missing:missingCorners,method:wheels.map(w=>w.inferred?'geometry-inferred':'named'),wheels:audit,measuredWheelLayout:model.userData.measuredWheelLayout||null}
  wheelAuditRegistry.set(spec.name,{...model.userData.wheelRigReport,status:'success',error:null})
  if(!model.userData.wheelRigValid)console.warn('Wheel rig audit failed:',spec.name,model.userData.wheelRigReport)
  else console.info('Wheel rig audit passed:',spec.name,model.userData.wheelRigReport)
  renderWheelAudit()
  return model
}
const carAnchor=new THREE.Group();scene.add(carAnchor)
const showroom=new THREE.Group();scene.add(showroom)
const showroomBase=new THREE.Mesh(new THREE.CylinderGeometry(5.2,5.2,.34,64),new THREE.MeshStandardMaterial({color:0x151d28,metalness:.72,roughness:.32}))
showroomBase.position.y=-.15;showroomBase.receiveShadow=true;showroom.add(showroomBase)
const showroomRing=new THREE.Mesh(new THREE.TorusGeometry(4.85,.045,10,96),new THREE.MeshStandardMaterial({color:0xe33b4b,emissive:0x6c101b,metalness:.65,roughness:.28}))
showroomRing.rotation.x=Math.PI/2;showroomRing.position.y=.04;showroom.add(showroomRing)
const showroomHalo=new THREE.Mesh(new THREE.TorusGeometry(5.25,.018,8,96),new THREE.MeshStandardMaterial({color:0x5c8fbb,emissive:0x18334d,metalness:.5,roughness:.3}))
showroomHalo.rotation.x=Math.PI/2;showroomHalo.position.y=.02;showroom.add(showroomHalo)
const showroomKey=new THREE.SpotLight(0xf0f5ff,95,35,Math.PI/4,.65,1.5);showroomKey.position.set(-4,11,7);showroomKey.target=carAnchor;showroomKey.castShadow=!mobileRender;scene.add(showroomKey)
const showroomRim=new THREE.PointLight(0x2869ad,28,18,2);showroomRim.position.set(5,4,-3);scene.add(showroomRim)
const showroomRed=new THREE.PointLight(0xe33b4b,17,14,2);showroomRed.position.set(-5,2,-2);scene.add(showroomRed)
const showroomWorld=[ground,roadGroup,mountainGroup,sceneryGroup,terrainDetailGroup,dashGroup,roadsideGroup]
function setShowroom(active){showroom.visible=active;showroomWorld.forEach(o=>o.visible=!active);scene.background.set(active?0x090d14:0x9db4c8);scene.fog.color.set(active?0x090d14:0x9db4c8);scene.fog.near=active?35:100;scene.fog.far=active?100:520}
setShowroom(true)
let selected=0,carMesh=null,driving=false,paused=false,speed=0,positionX=0,lateralVelocity=0,steer=0,distance=0,trackTravel=0,cameraMode=0,boostCharge=100,offroad=false,offroadBlend=0,driftAmount=0,cameraImpact=0,cameraRoll=0
const PAINTS=[{name:'Arctic Silver',hex:0xcbd2db},{name:'Racing Red',hex:0xd92d3d},{name:'Electric Blue',hex:0x1768d5},{name:'Graphite',hex:0x252a32},{name:'Pearl White',hex:0xf0eee8},{name:'Lime',hex:0xb5d334}]
const paintByCar=new Map()
try{
  const saved=JSON.parse(localStorage.getItem('za-racing-paints')||'{}')
  CARS.forEach((_,i)=>{if(Number.isInteger(saved[i])&&saved[i]>=0&&saved[i]<PAINTS.length)paintByCar.set(i,saved[i])})
}catch{}
const keys=new Set(),touch={left:false,right:false,gas:false,brake:false,boost:false}
const defaultBinds={gas:'KeyW',brake:'KeyS',left:'KeyA',right:'KeyD',hand:'Space',boost:'ShiftLeft',gearUp:'KeyE',gearDown:'KeyQ',camera:'KeyC',reset:'KeyR',launch:'KeyL'}
let keyBinds={...defaultBinds};try{const saved=JSON.parse(localStorage.getItem('za-racing-keybinds')||'null');if(saved&&typeof saved==='object')for(const k of Object.keys(defaultBinds))if(typeof saved[k]==='string')keyBinds[k]=saved[k]}catch{}
let transmissionMode='MANUAL',currentGear=1,engineRpm=950,shiftCutUntil=0,shiftAudioUntil=0,launchHold=0,launchActive=false,launchBoostUntil=0
const gearSpeedFractions=[0,.17,.29,.43,.59,.78,1],idleRpm=900,redlineRpm=8200
function gearMaxSpeed(spec,gear){return Math.max(24,spec.top*gearSpeedFractions[THREE.MathUtils.clamp(gear,1,6)])}
function calculateEngineRpm(spec,gear,velocity){const ratio=Math.min(1,Math.abs(velocity)/gearMaxSpeed(spec,gear));return idleRpm+ratio*(redlineRpm-idleRpm)}
function shiftGear(direction){const next=THREE.MathUtils.clamp(currentGear+direction,1,6);if(next===currentGear)return false;currentGear=next;shiftCutUntil=performance.now()+145;shiftAudioUntil=performance.now()+260;return true}
const inputDiagnostics={left:false,right:false,steer:0,positionX:0,speed:0}
if(typeof window!=='undefined')window.__ZA_INPUT_DIAGNOSTICS__=inputDiagnostics
let selectionToken=0
async function selectCar(index){
  selected=index;const token=++selectionToken,spec=CARS[index]
  modelPreviewDiagnostics.selectionIndex=index;modelPreviewDiagnostics.selectionName=spec.name;modelPreviewDiagnostics.state='loading';modelPreviewDiagnostics.lastError=null;if(typeof window!=='undefined')window.__ZA_MODEL_PREVIEW_DIAGNOSTICS__=JSON.parse(JSON.stringify(modelPreviewDiagnostics))
  if(carMesh){carAnchor.remove(carMesh);disposeVehicleModel(carMesh);carMesh=null}
  $('hud-model').textContent=spec.name
  document.querySelectorAll('.car-card').forEach((c,i)=>c.classList.toggle('selected',i===index))
  $('start-drive').disabled=true;$('start-drive').textContent='LOADING 3D MODEL…'
  try{
    const model=await loadVehicle(spec)
    if(token!==selectionToken)return
    carMesh=model;carAnchor.add(carMesh);carAnchor.updateMatrixWorld(true)
    applyPaint(paintByCar.get(index)??0)
    $('start-drive').disabled=false;$('start-drive').textContent='START DRIVE'
  }catch(error){
    console.error('Vehicle model failed to load:',spec.name,error)
    if(token!==selectionToken)return
    modelPreviewDiagnostics.state='failed';modelPreviewDiagnostics.lastError=String(error?.message||error);modelPreviewDiagnostics.loadFinishedAt=new Date().toISOString();if(typeof window!=='undefined')window.__ZA_MODEL_PREVIEW_DIAGNOSTICS__=JSON.parse(JSON.stringify(modelPreviewDiagnostics))
    $('start-drive').disabled=true;$('start-drive').textContent='MODEL UNAVAILABLE'
    toast('Could not load this vehicle model')
  }
}
CARS.forEach((c,i)=>{const b=document.createElement('button');b.className='car-card'+(i===0?' selected':'');b.innerHTML='<span class="car-number">0'+(i+1)+'</span><span class="car-swatch" style="--paint:#'+c.color.toString(16).padStart(6,'0')+'"></span><span class="car-info"><b>'+c.name+'</b><small>'+c.brand+' · '+c.class+'</small><small>'+c.power+' HP · '+c.top+' KM/H</small></span><span class="car-arrow">↗</span>';b.addEventListener('click',()=>selectCar(i));$('car-list').append(b)})
const paintPanel=document.createElement('div');paintPanel.className='paint-panel';paintPanel.innerHTML='<span>BODY FINISH</span><div class="paint-options" id="paint-options"></div><small id="paint-status">SELECT A FINISH</small>';$('car-list').after(paintPanel)
PAINTS.forEach((paint,i)=>{const b=document.createElement('button');b.className='paint-chip';b.type='button';b.title=paint.name;b.setAttribute('aria-label',paint.name);b.style.setProperty('--paint','#'+paint.hex.toString(16).padStart(6,'0'));b.addEventListener('click',()=>applyPaint(i));$('paint-options').append(b)})
function applyPaint(index){
  paintByCar.set(selected,index)
  try{localStorage.setItem('za-racing-paints',JSON.stringify(Object.fromEntries(paintByCar)))}catch{}
  document.querySelectorAll('.paint-chip').forEach((b,i)=>b.classList.toggle('active',i===index))
  if(!carMesh)return
  const targets=carMesh.userData.paintMaterials||[]
  if(!targets.length){$('paint-status').textContent='ORIGINAL FINISH · MODEL PAINT NOT EXPOSED';return}
  const color=new THREE.Color(PAINTS[index].hex)
  targets.forEach(material=>{material.color.copy(color);material.needsUpdate=true})
  $('paint-status').textContent=PAINTS[index].name.toUpperCase()+' · '+targets.length+' MATERIAL'+(targets.length===1?'':'S')
}
selectCar(0)
let audioContext=null,engineOscA=null,engineOscB=null,engineFilter=null,engineGain=null,windGain=null,skidGain=null,skidFilter=null
function startEngineAudio(){
  if(!audioContext){
    const AudioCtx=window.AudioContext||window.webkitAudioContext
    if(!AudioCtx)return
    audioContext=new AudioCtx()
    engineOscA=audioContext.createOscillator();engineOscB=audioContext.createOscillator()
    engineFilter=audioContext.createBiquadFilter();engineGain=audioContext.createGain();windGain=audioContext.createGain();skidFilter=audioContext.createBiquadFilter();skidGain=audioContext.createGain()
    engineOscA.type='sawtooth';engineOscB.type='triangle'
    engineFilter.type='lowpass';engineFilter.frequency.value=420
    engineGain.gain.value=0;windGain.gain.value=0;skidGain.gain.value=0;skidFilter.type='bandpass';skidFilter.frequency.value=1450;skidFilter.Q.value=.7
    engineOscA.connect(engineFilter);engineOscB.connect(engineFilter);engineFilter.connect(engineGain);engineGain.connect(audioContext.destination)
    const wind=audioContext.createBufferSource(),buffer=audioContext.createBuffer(1,audioContext.sampleRate*2,audioContext.sampleRate),data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    wind.buffer=buffer;wind.loop=true
    const windFilter=audioContext.createBiquadFilter();windFilter.type='lowpass';windFilter.frequency.value=500
    wind.connect(windFilter);windFilter.connect(windGain);windGain.connect(audioContext.destination);wind.start();const skid=audioContext.createBufferSource();skid.buffer=buffer;skid.loop=true;skid.connect(skidFilter);skidFilter.connect(skidGain);skidGain.connect(audioContext.destination);skid.start()
    engineOscA.start();engineOscB.start()
  }
  audioContext.resume().catch(()=>{})
}
function updateEngineAudio(){
  if(!audioContext||!engineOscA)return
  const t=audioContext.currentTime,spec=CARS[selected],rpm=THREE.MathUtils.clamp(engineRpm/redlineRpm,0,1.08)
  const throttle=controls().gas?1:0,load=THREE.MathUtils.clamp(rpm*.82+throttle*.2,0,1.25)
  const launchTone=launchActive?1.12:performance.now()<launchBoostUntil?1.06:1
  const profile=spec.class.includes('SUPERCAR')||spec.class.includes('SUPER')?{base:48,harmonic:2.02,filter:1.18}:spec.class.includes('TRACK')?{base:42,harmonic:2.34,filter:1.25}:spec.class.includes('4X4')||spec.class.includes('SUV')?{base:30,harmonic:1.48,filter:.78}:spec.class.includes('GRAND')?{base:38,harmonic:1.82,filter:1.02}:{base:35,harmonic:1.68,filter:.94}
  const active=driving&&!paused,shiftCut=performance.now()<shiftCutUntil
  const engineHz=(profile.base+rpm*205+throttle*12)*launchTone
  engineOscA.frequency.setTargetAtTime(engineHz,t,.055)
  engineOscB.frequency.setTargetAtTime(engineHz*profile.harmonic,t,.075)
  engineGain.gain.setTargetAtTime(active?(shiftCut?.004:.012+load*.064)*(launchActive?1.12:1):0,t,.045)
  engineFilter.frequency.setTargetAtTime((280+rpm*1450+throttle*180)*profile.filter,t,.075)
  windGain.gain.setTargetAtTime(active?Math.min(1,Math.abs(speed)/spec.top)*.032:0,t,.2)
  const slip=Math.min(1,driftAmount)
  skidGain.gain.setTargetAtTime(active?slip*.055:0,t,.08)
  skidFilter.frequency.setTargetAtTime(850+slip*1800,t,.1)
}
function start(){driving=true;paused=false;startEngineAudio();setShowroom(false);$('garage-screen').classList.add('hidden');$('pause-screen').classList.add('hidden');$('hud').classList.remove('hidden');if(matchMedia('(pointer:coarse)').matches)$('touch-controls').classList.remove('hidden');driveCanvas.focus({preventScroll:true});toast('Drive safe. Find your line.')}
$('start-drive').addEventListener('click',start)
$('resume-drive').addEventListener('click',()=>{paused=false;audioContext?.resume().catch(()=>{});$('pause-screen').classList.add('hidden');$('hud').classList.remove('hidden')})
$('back-garage').addEventListener('click',()=>{paused=false;driving=false;speed=0;audioContext?.suspend().catch(()=>{});setShowroom(true);$('pause-screen').classList.add('hidden');$('hud').classList.add('hidden');$('touch-controls').classList.add('hidden');$('garage-screen').classList.remove('hidden')})
function pause(){if(!driving)return;paused=!paused;$('pause-screen').classList.toggle('hidden',!paused);$('hud').classList.toggle('hidden',paused)}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1900)}
function reset(){speed=0;positionX=0;lateralVelocity=0;distance=0;trackTravel=0;offroad=false;offroadBlend=0;driftAmount=0;carAnchor.position.x=roadCenterX(0);carAnchor.position.y=roadHeight(0)+(CARS[selected].ride||0)+.015;carAnchor.rotation.set(0,0,0);roadGroup.position.z=0;sceneryGroup.position.z=0;terrainDetailGroup.position.z=0;ground.position.z=-820;$('surface-state').textContent='ASPHALT · HIGH GRIP';$('surface-state').classList.remove('offroad');$('distance').textContent='0.00 KM';toast('Vehicle reset')}
document.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Escape')pause();if(e.code===keyBinds.camera){cameraMode=(cameraMode+1)%4;toast(['CHASE CAMERA','COCKPIT VIEW','CLOSE CHASE','FAR CHASE'][cameraMode])}if(e.code===keyBinds.reset)reset();if(e.code===keyBinds.launch)toast('HOLD BRAKE + GAS FOR LAUNCH CONTROL')},true)
document.addEventListener('keyup',e=>keys.delete(e.code),true)
const bindPanel=$('bind-panel');let bindingAction=null
function renderBindings(){if(!bindPanel)return;bindPanel.innerHTML='<div class="bind-head"><b>DRIVING CONTROLS</b><button id="bind-close">CLOSE</button></div><p>Choose a control, then press a key.</p><div class="bind-grid">'+Object.entries(keyBinds).map(([action,code])=>'<button type="button" data-bind="'+action+'"><span>'+action.toUpperCase()+'</span><b>'+code.replace('Key','').replace('Arrow','')+'</b></button>').join('')+'</div><button id="bind-reset" class="bind-reset">RESET DEFAULTS</button><button id="transmission-toggle" class="bind-reset">TRANSMISSION: '+transmissionMode+'</button>';$('bind-close').onclick=()=>bindPanel.classList.add('hidden');$('bind-reset').onclick=()=>{keyBinds={...defaultBinds};saveBinds();renderBindings()};$('transmission-toggle').onclick=()=>{transmissionMode=transmissionMode==='MANUAL'?'AUTO':'MANUAL';currentGear=1;renderBindings()};bindPanel.querySelectorAll('[data-bind]').forEach(button=>button.onclick=()=>{bindingAction=button.dataset.bind;button.querySelector('b').textContent='PRESS KEY…'})}
function saveBinds(){try{localStorage.setItem('za-racing-keybinds',JSON.stringify(keyBinds))}catch{}}
$('hud-settings').addEventListener('click',()=>{renderBindings();bindPanel.classList.remove('hidden')})
document.addEventListener('keydown',e=>{if(bindingAction){e.preventDefault();const conflict=Object.entries(keyBinds).find(([k,v])=>k!==bindingAction&&v===e.code);if(conflict){toast('KEY ALREADY USED · '+conflict[0].toUpperCase());return}keyBinds[bindingAction]=e.code;bindingAction=null;saveBinds();renderBindings()}},true)
addEventListener('blur',()=>{keys.clear();Object.keys(touch).forEach(k=>touch[k]=false);testThrottleUntil=0})
$('hud-camera').addEventListener('click',()=>{cameraMode=(cameraMode+1)%4;toast(['CHASE CAMERA','COCKPIT VIEW','CLOSE CHASE','FAR CHASE'][cameraMode])})
$('hud-pause').addEventListener('click',pause)
$('hud-reset').addEventListener('click',reset)
document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;const down=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}touch[k]=true},up=e=>{e.preventDefault();touch[k]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)})
function controls(){
  let pad=null;try{pad=navigator.getGamepads?.().find(p=>p?.connected)}catch{}
  const held=action=>keys.has(keyBinds[action]);
  return {gas:held('gas')||keys.has('ArrowUp')||touch.gas||(pad?.buttons[7]?.value||0)||performance.now()<testThrottleUntil,brake:held('brake')||keys.has('ArrowDown')||touch.brake||(pad?.buttons[6]?.value||0),left:held('left')||keys.has('ArrowLeft')||touch.left||(pad?.axes[0]||0)<-.15,right:held('right')||keys.has('ArrowRight')||touch.right||(pad?.axes[0]||0)>.15,hand:held('hand')||(pad?.buttons[0]?.pressed||false),boost:held('boost')||touch.boost||(pad?.buttons[1]?.pressed||false),gearUp:held('gearUp'),gearDown:held('gearDown')}
}
function update(dt){
 if(!driving||paused){updateEngineAudio();return}
 const c=controls(),spec=CARS[selected],gas=!!c.gas,brake=!!c.brake
 const boosting=!!c.boost&&boostCharge>0&&gas
 const now=performance.now()
 if(transmissionMode==='MANUAL'){
  if(c.gearUp&&!update._up)shiftGear(1)
  if(c.gearDown&&!update._down)shiftGear(-1)
 }else{
  const rpmBeforeShift=calculateEngineRpm(spec,currentGear,speed)
  if(rpmBeforeShift>redlineRpm*.91&&currentGear<6)shiftGear(1)
  else if(rpmBeforeShift<redlineRpm*.34&&currentGear>1)shiftGear(-1)
 }
 update._up=!!c.gearUp;update._down=!!c.gearDown
 engineRpm=calculateEngineRpm(spec,currentGear,speed)
 const launchReady=gas&&brake&&Math.abs(speed)<3
 if(launchReady){launchHold=Math.min(1.8,launchHold+dt);launchActive=true;speed=0}else if(launchActive&&gas&&!brake){launchActive=false;launchBoostUntil=performance.now()+1400;launchHold=0;toast('LAUNCH CONTROL · RELEASE') }else if(!gas||!brake){launchActive=false;launchHold=0}
 const launchBoost=performance.now()<launchBoostUntil
 if(boosting)boostCharge=Math.max(0,boostCharge-24*dt);else boostCharge=Math.min(100,boostCharge+9*dt)
 const boostPower=(boosting?1.32:1)*(launchBoost?1.48:1)
 const gearRatios=[0,3.05,2.18,1.62,1.25,.98,.78]
 const gearFactor=gearRatios[currentGear]/gearRatios[1]
 const rpmTorque=THREE.MathUtils.clamp((redlineRpm-engineRpm)/(redlineRpm-idleRpm)*.58+.42,.42,1)
 const shiftTorque=performance.now()<shiftCutUntil?.16:1
 const forwardForce=gas&&speed>=0?spec.accel*3.15*boostPower*gearFactor*rpmTorque*shiftTorque:0
 const reverseForce=brake&&speed<=0?spec.accel*1.65:0
 const serviceBrake=brake&&speed>0?42*(spec.brake||1):gas&&speed<0?35*(spec.brake||1):0
 if(launchReady){speed=0}else speed+=(forwardForce-reverseForce-Math.sign(speed)*(speed!==0?1.1+Math.abs(speed)*.022:0)-Math.sign(speed)*serviceBrake-(offroadBlend*Math.sign(speed)*(10+Math.abs(speed)*.11)))*dt
 speed=THREE.MathUtils.clamp(speed,-28,offroadBlend>.5?Math.min(spec.top*.48,95):spec.top*(boosting?1.12:1))
 $('boost-fill').style.width=boostCharge+'%'
 $('boost-label').textContent=boosting?'BOOST ACTIVE':'BOOST'
 const turn=(c.left?-1:0)+(c.right?1:0)
 steer=THREE.MathUtils.damp(steer,turn,turn?(spec.steerRate||5.5):3.1,dt)
 inputDiagnostics.left=!!c.left;inputDiagnostics.right=!!c.right;inputDiagnostics.steer=+steer.toFixed(3);inputDiagnostics.positionX=+positionX.toFixed(3);inputDiagnostics.speed=+speed.toFixed(2)
 const inputPanel=document.getElementById('za-input-diagnostics');if(inputPanel)inputPanel.textContent='INPUT · LEFT '+(inputDiagnostics.left?'ON':'OFF')+' · RIGHT '+(inputDiagnostics.right?'ON':'OFF')+' · STEER '+inputDiagnostics.steer+' · X '+inputDiagnostics.positionX+' · '+inputDiagnostics.speed+' KM/H'
 const speedFactor=.2+.8*Math.min(Math.abs(speed)/110,1)
 offroad=Math.abs(positionX)>5.95
 offroadBlend=THREE.MathUtils.damp(offroadBlend,THREE.MathUtils.clamp((Math.abs(positionX)-5.05)/1.2,0,1),4.8,dt)
 offroad=offroadBlend>.52
 const surfaceGrip=THREE.MathUtils.lerp(1,.48*(spec.offroad||1),offroadBlend)
 const grip=spec.grip*surfaceGrip*(c.hand?.34:1)
 const highSpeedSteerScale=THREE.MathUtils.lerp(1,.72,THREE.MathUtils.clamp((Math.abs(speed)-95)/125,0,1))
 const steeringAuthority=THREE.MathUtils.lerp(.72,1.32,THREE.MathUtils.clamp(Math.abs(speed)/115,0,1))*(spec.steer||1)*highSpeedSteerScale
 lateralVelocity+=steer*steeringAuthority*(5.1/spec.mass)*Math.sign(speed||1)*dt
 const tyreLoad=THREE.MathUtils.clamp(1-Math.abs(lateralVelocity)*.025-Math.max(0,Math.abs(speed)-150)*.00045,.58,1)
 lateralVelocity*=Math.exp(-(grip*tyreLoad*(1.25+Math.abs(speed)*.004)*(spec.stability||1)+Math.max(0,1-Math.abs(speed)/260)*.45)*dt)
 if(!turn)lateralVelocity*=Math.exp(-(2.2+grip)*dt)
 lateralVelocity=THREE.MathUtils.clamp(lateralVelocity,-Math.max(1.8,Math.abs(speed)*.055),Math.max(1.8,Math.abs(speed)*.055))
 positionX+=lateralVelocity*dt
 if(c.hand&&speed>25)speed=Math.max(0,speed-3.8*dt)
 const edgeDepth=Math.max(0,Math.abs(positionX)-5.55)
 if(edgeDepth>0){
   const contact=THREE.MathUtils.clamp(edgeDepth/1.25,0,1),wallSide=Math.sign(positionX)
   const lateralImpact=Math.abs(lateralVelocity)*contact
   lateralVelocity-=wallSide*Math.min(10.5,edgeDepth*(3.4+Math.abs(speed)*.014))*dt
   lateralVelocity*=1-contact*.08
   speed-=Math.sign(speed||1)*(2.5+contact*12+lateralImpact*.22)*dt
   cameraImpact=Math.max(cameraImpact,contact*(.2+Math.min(.62,Math.abs(speed)/230)+Math.min(.22,lateralImpact*.025)))
 }
 if(Math.abs(positionX)>6.25){const wallSide=Math.sign(positionX),impactSpeed=Math.abs(lateralVelocity);positionX=wallSide*6.25;lateralVelocity=-wallSide*impactSpeed*.22;speed-=Math.sign(speed||1)*(18+impactSpeed*.45)*dt;cameraImpact=Math.max(cameraImpact,.72+Math.min(.25,impactSpeed*.02))}
 positionX=THREE.MathUtils.clamp(positionX,-6.25,6.25)
 driftAmount=THREE.MathUtils.clamp(Math.abs(lateralVelocity)*.22+(c.hand&&speed>30?.35:0),0,1)
 $('surface-state').textContent=offroad?'OFF-ROAD · LOW GRIP':'ASPHALT · HIGH GRIP'
 $('surface-state').classList.toggle('offroad',offroad)
 $('drift-fill').style.width=(driftAmount*100)+'%'
 const roadOffset=((trackTravel%1800)+1800)%1800,trackZ=-roadOffset
 roadGroup.position.z=roadOffset
 sceneryGroup.position.z=roadOffset
 terrainDetailGroup.position.z=roadOffset
 updateEnvironmentStreaming(roadOffset)
 ground.position.z=roadOffset-820
 carAnchor.position.x=roadCenterX(trackZ)+positionX
 carAnchor.position.y=roadHeight(trackZ)
 const curveHeading=-Math.atan2(roadCenterX(trackZ-1)-roadCenterX(trackZ+1),2)
 carAnchor.rotation.y=curveHeading-steer*.065*speedFactor
 const roadRoll=roadBank(trackZ)
 carAnchor.rotation.z=THREE.MathUtils.damp(carAnchor.rotation.z,roadRoll-steer*.028*speedFactor-Math.sign(lateralVelocity)*Math.min(.075,Math.abs(lateralVelocity)*.014)*(spec.roll||1),4.2,dt)
 const bodyPitch=THREE.MathUtils.clamp((gas?1:0)-(brake?1:0),-1,1)*Math.min(.045,Math.abs(speed)/2400)
 carAnchor.rotation.x=THREE.MathUtils.damp(carAnchor.rotation.x,bodyPitch,4.5,dt)
 carAnchor.position.y=roadHeight(trackZ)+(spec.ride||0)+.015+Math.sin(distance*.42)*Math.min(.02,Math.abs(speed)/3200)
 carMesh.userData.wheels.forEach(w=>w.node.position.copy(w.basePosition))
 carMesh.updateMatrixWorld(true)
 const wheelTargets=carMesh.userData.wheels.map((w,i)=>{
   w.spinAngle+=speed*dt/3.6/w.radius*(w.side?-1:1)
   w.node.quaternion.copy(w.baseQuaternion)
   if(w.front){const layout=carMesh.userData.measuredWheelLayout||{},measuredWheelbase=layout.wheelbase||spec.wheelbase,measuredTrack=layout.trackWidth||spec.stance*.8,baseSteerAngle=steer*.32;const ackermannDenominator=Math.max(.25,measuredWheelbase-Math.sign(steer)*w.sideSign*measuredTrack*.5*Math.tan(Math.abs(baseSteerAngle)));const wheelSteerAngle=Math.atan(measuredWheelbase*Math.tan(baseSteerAngle)/ackermannDenominator);w.node.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(w.steerAxis,wheelSteerAngle))}
   w.node.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(w.spinAxis,w.spinAngle))
   carMesh.updateMatrixWorld(true)
   const wheelWorld=new THREE.Vector3();w.node.getWorldPosition(wheelWorld)
   const wheelRoadZ=wheelWorld.z-roadOffset,centerX=roadCenterX(wheelRoadZ),bank=roadBank(wheelRoadZ)
   const wheelSurfaceY=roadHeight(wheelRoadZ)+(wheelWorld.x-centerX)*Math.sin(bank)
   const roughness=Math.sin(distance*.34+i*Math.PI/2)*Math.min(.012,Math.abs(speed)/4200)
   const axleMate=carMesh.userData.wheels.find(other=>other!==w&&other.front===w.front&&other.side!==w.side)
   const antiRoll=axleMate?(w.suspensionOffset-axleMate.suspensionOffset)*.12*(spec.roll||1):0
   const contactError=wheelSurfaceY+w.radius-wheelWorld.y+roughness+(w.front?bodyPitch:-bodyPitch)*.35-antiRoll
   const desired=THREE.MathUtils.clamp(contactError,-w.suspensionTravel,w.suspensionTravel)
   const suspensionFrequency=w.springFrequency||THREE.MathUtils.clamp(Math.sqrt(spec.spring||1)*12,8,16)
   const suspensionDamping=w.dampingRatio||THREE.MathUtils.clamp(spec.damping||1,.72,1.4)
   const contactLoad=THREE.MathUtils.clamp(1+Math.abs(lateralVelocity)*.012+Math.abs(speed)*.0007,.9,1.45)
   const loadedDesired=THREE.MathUtils.clamp(desired*contactLoad,-w.suspensionTravel,w.suspensionTravel)
   return {w,wheelWorld,desired:loadedDesired,rawContactError:contactError,contactLoad,frequency:suspensionFrequency,damping:suspensionDamping}
 })
 const contactFrame=[]
 wheelTargets.forEach(({w,wheelWorld,desired,rawContactError,contactLoad,frequency,damping})=>{
   const springAcceleration=(desired-w.suspensionOffset)*frequency*frequency-2*damping*frequency*w.suspensionVelocity
   w.suspensionVelocity=THREE.MathUtils.clamp(w.suspensionVelocity+springAcceleration*dt,-4.5,4.5)
   w.suspensionOffset=THREE.MathUtils.clamp(w.suspensionOffset+w.suspensionVelocity*dt,-w.suspensionTravel,w.suspensionTravel)
   if(Math.abs(w.suspensionOffset)>=w.suspensionTravel*.999)w.suspensionVelocity*=.35
   const targetWorld=wheelWorld.clone();targetWorld.y+=w.suspensionOffset
   w.node.parent.updateWorldMatrix(true,false)
   w.node.parent.worldToLocal(targetWorld);w.node.position.copy(targetWorld)
   const travelRatio=w.suspensionOffset/Math.max(w.suspensionTravel,.001)
   const contactResidual=rawContactError-w.suspensionOffset
   const contactTolerance=Math.max(.025,w.radius*.085)
   const grounded=Math.abs(contactResidual)<=contactTolerance
   const state={corner:(w.front?'F':'R')+(w.side?'R':'L'),grounded,contactError:+rawContactError.toFixed(4),contactResidual:+contactResidual.toFixed(4),contactTolerance:+contactTolerance.toFixed(4),travel:+w.suspensionOffset.toFixed(4),travelRatio:+travelRatio.toFixed(3),travelLimit:w.suspensionTravel,velocity:+w.suspensionVelocity.toFixed(3),load:+contactLoad.toFixed(3),state:!grounded?'AIRBORNE':travelRatio>.68?'COMPRESSED':travelRatio<-.68?'DROOP':w.suspensionVelocity<-.22?'REBOUND':w.suspensionVelocity>.22?'COMPRESSION':'SETTLED'}
   contactFrame.push(state)
 })
 wheelContactTelemetry.updatedAt=performance.now()
 wheelContactTelemetry.sampleCount++
 wheelContactTelemetry.vehicle=CARS[selected].name
 wheelContactTelemetry.active=driving
 wheelContactTelemetry.speed=+speed.toFixed(2)
 wheelContactTelemetry.wheels=contactFrame
 wheelContactTelemetry.summary={grounded:contactFrame.filter(w=>w.grounded).length,airborne:contactFrame.filter(w=>!w.grounded).length,compressed:contactFrame.filter(w=>w.state==='COMPRESSED').length,rebounding:contactFrame.filter(w=>w.state==='REBOUND').length,meanLoad:+(contactFrame.reduce((sum,w)=>sum+w.load,0)/Math.max(contactFrame.length,1)).toFixed(3),maxAbsTravelRatio:+Math.max(0,...contactFrame.map(w=>Math.abs(w.travelRatio))).toFixed(3),maxContactResidual:+Math.max(0,...contactFrame.map(w=>Math.abs(w.contactResidual))).toFixed(4)}
 if(throttleTest.active){throttleTest.samples++;throttleTest.peakSpeed=Math.max(throttleTest.peakSpeed,speed);const ratios=contactFrame.map(w=>w.travelRatio);throttleTest.minTravel=Math.min(throttleTest.minTravel,...ratios);throttleTest.maxTravel=Math.max(throttleTest.maxTravel,...ratios);const states=contactFrame.map(w=>w.state).join('|');if(throttleTest.lastStates&&states!==throttleTest.lastStates)throttleTest.stateChanges++;throttleTest.lastStates=states}
 contactTelemetryOutput.textContent='CONTACT · '+wheelContactTelemetry.summary.grounded+'/4 GROUNDED · '+wheelContactTelemetry.summary.airborne+' AIRBORNE · '+wheelContactTelemetry.summary.compressed+' COMPRESSED · '+wheelContactTelemetry.summary.rebounding+' REBOUND · '+CARS[selected].name+' · '+(driving?'ACTIVE':'IDLE')+' · '+Math.round(speed)+' KM/H · samples '+wheelContactTelemetry.sampleCount+'\\n'+contactFrame.map(w=>w.corner+' '+w.state+' · residual '+w.contactResidual+' · travel '+w.travelRatio+' · load '+w.load).join('  |  ')
 const travelStep=speed*dt/3.6;distance+=Math.abs(travelStep);trackTravel+=travelStep
 dashes.forEach(d=>{d.z+=travelStep;if(d.z>12)d.z-=1800;if(d.z< -1800)d.z+=1800});updateDashInstances(roadOffset)
 roadside.forEach(p=>{p.z+=travelStep;if(p.z>20)p.z-=1800;if(p.z< -1800)p.z+=1800});updateRoadsideInstances(roadOffset)
 $('speed').textContent=String(Math.round(speed)).padStart(3,'0')
 $('distance').textContent=(distance/1000).toFixed(2)+' KM'
 $('gear').textContent=speed<-.5?'R':launchActive?'LC':String(currentGear)
 updateEngineAudio()
}
function cameraUpdate(dt){
 if(!driving){camera.fov=THREE.MathUtils.damp(camera.fov,48,2.4,dt);camera.updateProjectionMatrix();carAnchor.rotation.y+=dt*.22;camera.position.lerp(new THREE.Vector3(4.8,2.8,6.8),1-Math.exp(-dt*2.6));camera.lookAt(carAnchor.position.x,.85,0);return}
 const target=new THREE.Vector3(carAnchor.position.x,carAnchor.position.y+1.0,0)
 const modes=[new THREE.Vector3(0,4.2,9.7),new THREE.Vector3(0,1.18,.12),new THREE.Vector3(0,2.75,6.1),new THREE.Vector3(0,6.2,15)]
 const speedRatio=Math.min(Math.abs(speed)/Math.max(CARS[selected].top,1),1)
 const cameraSlip=THREE.MathUtils.clamp(lateralVelocity*.018,-.2,.2)
 cameraImpact=THREE.MathUtils.damp(cameraImpact,0,5.5,dt)
 cameraRoll=THREE.MathUtils.damp(cameraRoll,-steer*speedRatio*.045-Math.sign(lateralVelocity)*Math.min(.035,Math.abs(lateralVelocity)*.006)-Math.sign(lateralVelocity||1)*Math.min(.045,cameraImpact*.055),3.8,dt)
 const speedFov=62+Math.min(11,speedRatio*14)
 camera.fov=THREE.MathUtils.damp(camera.fov,speedFov,2.4,dt);camera.updateProjectionMatrix()
 const lookAhead=cameraMode===1? -24 : -Math.min(22,8+speedRatio*14)
 const shake=cameraImpact*(.035+speedRatio*.025)
 const offset=new THREE.Vector3(Math.sin(distance*.7)*shake,cameraSlip+cameraImpact*.07,0)
 const desiredCamera=target.clone().add(modes[cameraMode]).add(offset)
 camera.position.lerp(desiredCamera,1-Math.exp(-dt*(cameraMode===1?10:cameraMode===2?5.5:3.6)))
 camera.lookAt(target.x+lateralVelocity*.045+Math.sign(lateralVelocity)*cameraImpact*.08, cameraMode===1?carAnchor.position.y+1.16:carAnchor.position.y+1.0, lookAhead)
 camera.rotateZ(cameraRoll)
}
camera.position.set(4.8,2.8,6.8);camera.lookAt(carAnchor.position.x,.85,0)
let last=performance.now()
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.04);last=now;try{update(dt);cameraUpdate(dt);if(!renderer||!stradaCompat)return;const gl=renderer.getContext(),canRender=!document.hidden&&!renderDiagnostics.contextLost&&!gl.isContextLost();if(canRender&&stradaCompat.render()&&!gl.isContextLost()){renderDiagnostics.frameCount++;diagnosticFrameCount++;renderDiagnostics.lastRenderError=null}if(renderDiagnostics.frameCount%15===0||renderDiagnostics.contextLost||gl.isContextLost())inspectRenderState(now)}catch(error){renderDiagnostics.lastRenderError=String(error?.message||error);console.error('ZA Racing render loop error:',error);if(renderer)inspectRenderState(now)}}
inspectRenderState(performance.now())
requestAnimationFrame(frame)
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.max(.65,Math.min(devicePixelRatio,mobileRender?.82:1,Math.sqrt(520000/(innerWidth*innerHeight)))));renderer.setSize(innerWidth,innerHeight,false);stradaCompat?.resize();inspectRenderState(performance.now())})
document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden&&audioContext)audioContext.suspend().catch(()=>{})})
$('garage-screen').classList.remove('hidden')
