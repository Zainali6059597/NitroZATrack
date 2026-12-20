import * as THREE from 'three';
const $=id=>document.getElementById(id);
const report={build:43,startedAt:new Date().toISOString(),gpu:null,rawWebGL2:null,threeEmpty:null,singleCube:null,contextEvents:[],frameCount:0,fps:0,contextLost:false,errors:[]};
window.__ZA_WEBGL_DIAGNOSTIC__=report;
function show(id,value){$(id).textContent=typeof value==='string'?value:JSON.stringify(value,null,2)}
function status(id,ok){$(id).textContent=ok?'PASS':'FAIL';$(id).className=ok?'pass':'fail'}
function rawProbe(){
 const c=document.createElement('canvas');c.width=c.height=16;let gl=null;
 try{
  gl=c.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,preserveDrawingBuffer:true,powerPreference:'default'});
  if(!gl)throw Error('webgl2 context returned null');
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  report.gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  gl.viewport(0,0,16,16);gl.clearColor(.2,.4,.6,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const pixel=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const error=gl.getError();const ok=pixel[0]>=48&&pixel[0]<=55&&pixel[1]>=99&&pixel[1]<=107&&pixel[2]>=150&&pixel[2]<=158&&error===gl.NO_ERROR;
  report.rawWebGL2={ok,version:gl.getParameter(gl.VERSION),shadingLanguage:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),vendor:gl.getParameter(gl.VENDOR),renderer:report.gpu,maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),pixel:[...pixel],glError:error,contextLost:gl.isContextLost()};
  status('raw-status',ok);show('raw-result',report.rawWebGL2);return ok;
 }catch(e){report.errors.push('raw: '+e.message);report.rawWebGL2={ok:false,error:e.message};status('raw-status',false);show('raw-result',report.rawWebGL2);return false}
}
async function threeStages(){
 const canvas=$('lab-canvas');const scene=new THREE.Scene();scene.background=new THREE.Color(0x101a28);
 const camera=new THREE.PerspectiveCamera(55,canvas.clientWidth/canvas.clientHeight,.1,100);camera.position.set(2.8,2.2,3.8);camera.lookAt(0,0,0);
 let renderer;
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'default',preserveDrawingBuffer:true,failIfMajorPerformanceCaveat:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();report.contextLost=true;report.contextEvents.push({event:'lost',at:performance.now()})});
  canvas.addEventListener('webglcontextrestored',()=>{report.contextLost=false;report.contextEvents.push({event:'restored',at:performance.now()})});
  renderer.render(scene,camera);
  const gl=renderer.getContext();const emptyOk=!gl.isContextLost()&&gl.getError()===gl.NO_ERROR;
  report.threeEmpty={ok:emptyOk,renderer:gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION),calls:renderer.info.render.calls,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,contextAttributes:gl.getContextAttributes()};
  status('empty-status',emptyOk);show('empty-result',report.threeEmpty);
  if(!emptyOk)throw Error('empty Three.js renderer failed');
  const geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshNormalMaterial();const cube=new THREE.Mesh(geometry,material);scene.add(cube);
  scene.add(new THREE.HemisphereLight(0xffffff,0x334455,1.2));
  let frames=0,begin=performance.now(),last=begin,windowFrames=0,fps=0,raf;
  const draw=now=>{if(report.contextLost||gl.isContextLost())return;cube.rotation.x+=.006;cube.rotation.y+=.009;renderer.render(scene,camera);frames++;windowFrames++;if(now-last>=1000){fps=windowFrames*1000/(now-last);windowFrames=0;last=now}if(now-begin<5000){raf=requestAnimationFrame(draw)}else finish()};
  function finish(){
   cancelAnimationFrame(raf);report.frameCount=frames;report.fps=+fps.toFixed(1);
   const pixel=new Uint8Array(4);gl.readPixels(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   const ok=frames>=60&&!gl.isContextLost()&&gl.getError()===gl.NO_ERROR;
   report.singleCube={ok,frames,fps:report.fps,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,centerPixel:[...pixel],contextLost:gl.isContextLost(),contextEvents:report.contextEvents};
   status('cube-status',ok);show('cube-result',report.singleCube);
   report.completedAt=new Date().toISOString();report.overall=!!report.rawWebGL2?.ok&&!!report.threeEmpty?.ok&&ok;
   status('summary-status',report.overall);show('summary-result',report);window.__ZA_WEBGL_DIAGNOSTIC__=report;
   renderer.dispose();
  }
  requestAnimationFrame(draw);
 }catch(e){report.errors.push('three: '+e.message);status('empty-status',false);status('cube-status',false);show('empty-result',{ok:false,error:e.message});report.overall=false;status('summary-status',false);show('summary-result',report);window.__ZA_WEBGL_DIAGNOSTIC__=report;try{renderer?.dispose()}catch{}}
}
const rawOk=rawProbe();if(rawOk){status('empty-status',true);await threeStages()}else{status('empty-status',false);status('cube-status',false);report.overall=false;status('summary-status',false);show('summary-result',report)}
