import * as THREE from 'three';
const $=id=>document.getElementById(id);
const report={build:55,startedAt:new Date().toISOString(),gpu:null,rawWebGL2:null,threeEmpty:null,singleCube:null,contextEvents:[],frameCount:0,fps:0,contextLost:false,errors:[],completed:false};
window.__ZA_WEBGL_DIAGNOSTIC__=report;
function show(id,value){$(id).textContent=typeof value==='string'?value:JSON.stringify(value,null,2)}
function status(id,ok){$(id).textContent=ok?'PASS':'FAIL';$(id).className=ok?'pass':'fail'}
function complete(overall){
 if(report.completed)return;
 report.completed=true;report.completedAt=new Date().toISOString();report.overall=!!overall;
 status('summary-status',report.overall);show('summary-result',report);window.__ZA_WEBGL_DIAGNOSTIC__=report;
}
async function rawProbe(){
 const c=document.createElement('canvas');c.width=c.height=16;let gl=null,ok=false,contextReleased=false;
 try{
  gl=c.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,preserveDrawingBuffer:true,powerPreference:'default'});
  if(!gl)throw Error('webgl2 context returned null');
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  report.gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  gl.viewport(0,0,16,16);gl.clearColor(.2,.4,.6,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const pixel=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const error=gl.getError();ok=pixel[0]>=48&&pixel[0]<=55&&pixel[1]>=99&&pixel[1]<=107&&pixel[2]>=150&&pixel[2]<=158&&error===gl.NO_ERROR;
  report.rawWebGL2={ok,version:gl.getParameter(gl.VERSION),shadingLanguage:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),vendor:gl.getParameter(gl.VENDOR),renderer:report.gpu,maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),pixel:[...pixel],glError:error,contextLost:false,contextReleased:false};
  const lose=gl.getExtension('WEBGL_lose_context');
  if(!lose)throw Error('WEBGL_lose_context extension unavailable; cannot safely release probe before Three.js stage');
  contextReleased=await new Promise(resolve=>{
   let settled=false;
   const done=value=>{if(settled)return;settled=true;resolve(value)};
   c.addEventListener('webglcontextlost',()=>done(true),{once:true});
   lose.loseContext();
   setTimeout(()=>done(false),1500);
  });
  report.rawWebGL2.contextLost=gl.isContextLost();
  report.rawWebGL2.contextReleased=contextReleased&&gl.isContextLost();
  ok=ok&&report.rawWebGL2.contextReleased;
  if(!report.rawWebGL2.contextReleased)throw Error('Temporary WebGL context did not confirm release before Three.js stage');
 }catch(e){report.errors.push('raw: '+e.message);report.rawWebGL2={...(report.rawWebGL2||{}),ok:false,error:e.message,contextReleased};ok=false}
 finally{c.width=1;c.height=1;c.remove?.()}
 status('raw-status',ok);show('raw-result',report.rawWebGL2);return ok;
}
async function threeStages(){
 const canvas=$('lab-canvas'),scene=new THREE.Scene();scene.background=new THREE.Color(0x101a28);
 const camera=new THREE.PerspectiveCamera(55,canvas.clientWidth/canvas.clientHeight,.1,100);camera.position.set(2.8,2.2,3.8);camera.lookAt(0,0,0);
 let renderer=null,gl=null,raf=0,watchdog=0,finished=false,frames=0,begin=performance.now(),last=begin,windowFrames=0,fps=0;
 const finish=(ok,reason=null)=>{
  if(finished)return;finished=true;cancelAnimationFrame(raf);clearTimeout(watchdog);
  report.frameCount=frames;report.fps=+fps.toFixed(1);
  let pixel=[0,0,0,0],contextLost=!gl||gl.isContextLost(),glError=null;
  if(gl&&!contextLost){try{const p=new Uint8Array(4);gl.readPixels(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);pixel=[...p];glError=gl.getError()}catch(e){reason=reason||e.message;ok=false}}
  ok=!!ok&&frames>=60&&!contextLost&&glError===gl.NO_ERROR;
  report.singleCube={ok,reason,frames,fps:report.fps,drawCalls:renderer?.info.render.calls??0,triangles:renderer?.info.render.triangles??0,geometries:renderer?.info.memory.geometries??0,textures:renderer?.info.memory.textures??0,centerPixel:pixel,glError,contextLost,contextEvents:report.contextEvents};
  status('cube-status',ok);show('cube-result',report.singleCube);
  complete(!!report.rawWebGL2?.ok&&!!report.threeEmpty?.ok&&ok);
  try{renderer?.dispose()}catch{}
 };
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'default',preserveDrawingBuffer:true,failIfMajorPerformanceCaveat:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);gl=renderer.getContext();
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();report.contextLost=true;report.contextEvents.push({event:'lost',at:performance.now()});finish(false,'WebGL context lost during cube test')},{once:true});
  canvas.addEventListener('webglcontextrestored',()=>{report.contextLost=false;report.contextEvents.push({event:'restored',at:performance.now()})});
  renderer.render(scene,camera);
  const emptyOk=!gl.isContextLost()&&gl.getError()===gl.NO_ERROR;
  report.threeEmpty={ok:emptyOk,renderer:gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION),calls:renderer.info.render.calls,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,contextAttributes:gl.getContextAttributes()};
  status('empty-status',emptyOk);show('empty-result',report.threeEmpty);
  if(!emptyOk)throw Error('empty Three.js renderer failed');
  const geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshNormalMaterial(),cube=new THREE.Mesh(geometry,material);scene.add(cube);scene.add(new THREE.HemisphereLight(0xffffff,0x334455,1.2));
  status('cube-status',false);$('cube-status').textContent='RUNNING';
  watchdog=setTimeout(()=>finish(false,'Cube stage timed out before completing sustained rendering'),8500);
  const draw=now=>{
   if(finished)return;
   if(report.contextLost||gl.isContextLost()){finish(false,'WebGL context lost before sustained frame target');return}
   try{cube.rotation.x+=.006;cube.rotation.y+=.009;renderer.render(scene,camera);if(gl.isContextLost()){finish(false,'WebGL context lost after render');return}frames++;windowFrames++;
    if(now-last>=1000){fps=windowFrames*1000/(now-last);windowFrames=0;last=now}
    if(now-begin<5000){raf=requestAnimationFrame(draw)}else finish(true);
   }catch(e){report.errors.push('cube render: '+e.message);finish(false,'Cube render threw: '+e.message)}
  };
  raf=requestAnimationFrame(draw);
 }catch(e){report.errors.push('three: '+e.message);status('empty-status',false);show('empty-result',{ok:false,error:e.message});finish(false,e.message)}
}
const rawOk=await rawProbe();
if(rawOk)await threeStages();
else{status('empty-status',false);status('cube-status',false);report.overall=false;complete(false)}
