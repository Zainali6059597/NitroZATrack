import { screenScale } from './strada-fidelity.js'
/* Minimal compatibility boundary. Strada's other renderer systems are coupled to its game. */
export class StradaCompatibilityAdapter {
  constructor({renderer,scene,camera,canvas,road,vehicleProvider,simulationProvider}) {
    if(!renderer||!scene||!camera||!canvas) throw new Error('Adapter requires existing ZA renderer, scene, camera and canvas')
    this.renderer=renderer;this.scene=scene;this.camera=camera;this.canvas=canvas;this.road=road
    this.vehicleProvider=vehicleProvider||(()=>null);this.simulationProvider=simulationProvider||(()=>null)
    this.frames=0;this.lastFrame=null;this.pixelRatio=0;this.resize()
  }
  resize() {
    const width=Math.max(1,this.canvas.clientWidth||innerWidth),height=Math.max(1,this.canvas.clientHeight||innerHeight)
    const coarse=matchMedia('(pointer:coarse)').matches
    const ratio=Math.max(.65,screenScale(width,height,devicePixelRatio,coarse?.82:1,520000))
    if(Math.abs(ratio-this.pixelRatio)>.001){this.renderer.setPixelRatio(ratio);this.pixelRatio=ratio}
    this.renderer.setSize(width,height,false)
    return {width,height,pixelRatio:ratio}
  }
  render() {
    if(this.renderer.getContext().isContextLost())return false
    this.renderer.render(this.scene,this.camera);this.frames++
    const vehicle=this.vehicleProvider(),state=this.simulationProvider()
    this.lastFrame={frame:this.frames,drawCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,
      vehicleBound:!!vehicle,vehicleVisible:!!vehicle?.visible,roadVisible:!!this.road?.visible,
      simulationReadOnly:true,speed:Number.isFinite(state?.speed)?state.speed:null,
      distance:Number.isFinite(state?.distance)?state.distance:null,pixelRatio:this.pixelRatio}
    return true
  }
  report() {
    return {adapter:'za-strada-compat/v1',rendererOwnership:'existing ZA Three.WebGLRenderer',
      sceneOwnership:'existing ZA scene and camera',vehicleContract:'ZA GLTF scene graph; no Strada Motor conversion',
      roadContract:'existing ZA road mesh; no Strada route replacement',
      simulationContract:'read-only telemetry snapshot; physics and controls untouched',
      compatible:{fidelity:'screenScale pixel budget',lightRig:false,optics:false,surfaceImages:false,motor:false},
      incompatibilities:{lightRig:'requires Strada-specific texture maps and GLSL uniform bank',
        optics:'requires Strada render targets, air pass and reconstruction pipeline',
        surfaceImages:'requires Strada asset bank and asynchronous surface texture manifest',
        motor:'requires Strada vehicleData body/wheel geometry schema and shader rig'},
      frames:this.frames,lastFrame:this.lastFrame}
  }
}
