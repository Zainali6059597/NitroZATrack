import fs from 'node:fs'

const path = process.argv[2]
if (!path) throw new Error('Usage: validate-drive.mjs <source-file>')
const source = fs.readFileSync(path, 'utf8')
const required = [
  ['Strada fidelity module imported by ZA renderer', "from './strada-fidelity.js'"],
  ['isolated Strada compatibility adapter imported', "from './strada-compat.js'"],
  ['adapter initialized with existing ZA scene and renderer', 'new StradaCompatibilityAdapter({renderer,scene,camera,canvas:driveCanvas,road'],
  ['adapter recreated with ZA renderer after context recovery', 'stradaCompat=new StradaCompatibilityAdapter({renderer,scene,camera,canvas:driveCanvas,road'],
  ['main frame loop renders through compatibility adapter', 'stradaCompat.render()&&!gl.isContextLost()'],
  ['Strada GPU pixel-budget scaling used by ZA renderer', 'stradaScreenScale(innerWidth,innerHeight,devicePixelRatio,mobileRender?.82:1,520000)'],
  ['renderer reconfiguration preserves Strada pixel-budget scaling', 'target.setPixelRatio(Math.max(.65,stradaScreenScale(innerWidth,innerHeight,devicePixelRatio,mobileRender?.82:1,520000)))'],
  ['four-corner wheel aliases', "key:'FL'"],
  ['front-right wheel alias', "key:'FR'"],
  ['rear-left wheel alias', "key:'RL'"],
  ['rear-right wheel alias', "key:'RR'"],
  ['geometry-derived local spin axis', 'const spinAxis=new THREE.Vector3'],
  ['unique four-wheel rig validation', 'wheelGeometryValid=wheels.length===4'],
  ['measured wheel layout scale validation', 'geometryScaleValid=trackRatio>.25&&trackRatio<.95&&wheelbaseRatio>.25&&wheelbaseRatio<.95'],
  ['measured wheel radius consistency validation', 'radiusConsistencyValid=radiusSpread<1.8'],
  ['measured axle and side ordering validation', 'sideOrderValid&&axleOrderValid&&geometryScaleValid&&radiusConsistencyValid'],
  ['rig validity requires measured layout', 'wheelGeometryValid&&new Set(wheels.map(w=>w.node.uuid)).size===4&&missingCorners.length===0&&measuredLayoutValid'],
  ['preserved imported GLB wheel pivots', 'do not synthesize symmetric positions'],
  ['quaternion wheel spin', 'setFromAxisAngle(w.spinAxis,w.spinAngle)'],
  ['bounded spring-damper suspension travel', 'w.suspensionOffset=THREE.MathUtils.clamp(w.suspensionOffset+w.suspensionVelocity*dt'],
  ['road-edge recovery force', 'edgeDepth=Math.max(0,Math.abs(positionX)-6.55)'],
  ['progressive off-road speed cap', 'offroadBlend>.5?Math.min'],
  ['vehicle-specific off-road grip', 'THREE.MathUtils.lerp(1,.48*(spec.offroad||1),offroadBlend)'],
  ['vehicle-specific spring and damping', '2*damping*frequency*w.suspensionVelocity'],
  ['measured wheel layout diagnostics', 'measuredWheelLayout={trackWidth:'],
  ['Ackermann front steering uses measured wheelbase and track', 'measuredWheelbase=layout.wheelbase||spec.wheelbase,measuredTrack=layout.trackWidth||spec.stance*.8'],
  ['progressive road-edge impact', 'cameraImpact=Math.max(cameraImpact,contact'],
  ['speed-sensitive camera look-ahead', 'const lookAhead=cameraMode===1? -24'],
  ['cornering camera roll', 'cameraRoll=THREE.MathUtils.damp'],
  ['finite geometry-backed wheel rig', 'w.geometryValid&&Number.isFinite(w.radius)'],
  ['expanded GLB wheel naming compatibility', "aliases:['wheelfl','wheelfrontleft'"],
  ['unique wheel-node matching', 'const usedWheelNodes=new Set()'],
  ['runtime wheel geometry report', 'model.userData.wheelRigReport={asset:spec.asset'],
  ['conservative geometry-inferred wheel fallback', 'Conservative geometry fallback: require tyre-like local geometry'],
  ['runtime inference report', "w.inferred?'geometry-inferred':'named'"],
  ['seven-model runtime audit registry', 'window.__ZA_WHEEL_AUDIT__=wheelAuditRegistry'],
  ['suspension dynamic contact load', 'const contactLoad=THREE.MathUtils.clamp(1+Math.abs(lateralVelocity)*.012'],
  ['barrier impact energy feedback', 'const lateralImpact=Math.abs(lateralVelocity)*contact'],
  ['grounded and outboard geometry inference', 'Math.abs(center.x)<modelSize.x*.17||Math.abs(center.z)<modelSize.z*.16'],
  ['inferred spin axis uses node-local geometry', 'const spinAxis=new THREE.Vector3(axisIndex===0?1:0,axisIndex===1?1:0,axisIndex===2?1:0)'],
  ['per-wheel axis vector diagnostics', 'spinAxis:w.spinAxis.toArray()'],
  ['seven-asset in-page audit runner', "auditRun.addEventListener('click',async()=>"],
  ['impact-reactive camera roll', 'Math.min(.045,cameraImpact*.055)'],
  ['conservative wheel candidate shape threshold', 'roundness<.62||thinness>.7||radius<.18||radius>.75'],
  ['wheel inference confidence', 'inferenceConfidence:+confidence.toFixed(2)'],
  ['unit spin-axis validation', 'w.spinAxis.lengthSq()>.98&&w.spinAxis.lengthSq()<1.02'],
  ['tyre radius road contact', 'const contactError=wheelSurfaceY+w.radius-wheelWorld.y'],
  ['two-phase suspension calculation', 'const wheelTargets=carMesh.userData.wheels.map((w,i)=>'],
  ['camera roll applied after look-at', 'camera.rotateZ(cameraRoll)'],
  ['runtime audit snapshot schema', "schema:'za-racing-wheel-audit/v2'"],
  ['seven-model audit completion gate', 'complete:completedAssets===CARS.length'],
  ['runtime JSON export control', "auditExport.addEventListener('click',exportWheelAudit)"],
  ['runtime JSON download', "link.download='za-racing-wheel-audit-'"],
  ['seven-asset audit isolates individual load failures', 'for(const spec of CARS){if(runId!==wheelAuditRunId)break;'],
  ['failed assets retain explicit status and error', "status:'failed',valid:false,error:message,attemptedAt:new Date(startedAt).toISOString()"],
  ['successful assets carry loaded status', "status:'success',error:null"],
  ['audit snapshot reports success and failure totals', "successfulAssets,failedAssets,complete:completedAssets===CARS.length"],
  ['audit snapshot emits all seven ordered records', 'const models=CARS.map(spec=>{const record=wheelAuditRegistry.get(spec.name)'],
  ['audit export waits for all attempted records', 'if(auditRunning||!snapshot.complete)'],
  ['audit runner rejects overlapping runs', 'if(auditRunning)return'],
  ['audit run identifier prevents stale-run ambiguity', 'const runId=++wheelAuditRunId'],
  ['audit registry reset before every run', 'wheelAuditRegistry.clear();renderWheelAudit()'],
  ['audit progress advances after every attempted asset', "auditRun.textContent='AUDITING '+completed+'/'+CARS.length"],
  ['failed GLB promises are evicted for retry', 'if(modelCache.get(spec.asset)===pending)modelCache.delete(spec.asset)'],
  ['audit records carry run identifiers', 'runId, status:\'loading\''],
  ['audit records include attempt timestamps', 'attemptedAt:new Date(startedAt).toISOString()'],
  ['audit records include completion timing', 'durationMs:Date.now()-startedAt'],
  ['export is blocked during an active audit', 'if(auditRunning||!snapshot.complete)'],
  ['export control stays disabled during audit', 'auditExport.disabled=auditRunning||!snapshot.complete'],
  ['wheel world-axis diagnostics', 'worldSpinAxis:worldAxis.toArray()'],
  ['wheel world XYZ placement diagnostics', 'x:+p.x.toFixed(3),y:+p.y.toFixed(3),z:+p.z.toFixed(3)'],
  ['model scale and dimensions report', 'modelSize:modelSize.toArray()'],
  ['missing-corner diagnostics', 'missingCorners=expectedCorners.filter'],
  ['geometry-derived suspension travel', 'THREE.MathUtils.clamp((radius*.34+(spec.ride||0)*.18)'],
  ['anti-roll suspension coupling', 'const antiRoll=axleMate?'],
  ['reverse-aware collision impulse', 'speed-=Math.sign(speed||1)*(2.5+contact*12+lateralImpact*.22)*dt'],
  ['per-wheel geometry validity diagnostics', 'geometryValid:w.geometryValid'],
  ['per-wheel unit axis diagnostics', 'axisUnitLength:+w.spinAxis.length().toFixed(4)'],
  ['per-wheel suspension travel diagnostics', 'suspensionTravel:+w.suspensionTravel.toFixed(3)'],
  ['high-speed steering stability reduction', 'highSpeedSteerScale=THREE.MathUtils.lerp(1,.72'],
  ['speed-sensitive tyre load reduction', 'Math.max(0,Math.abs(speed)-150)*.00045'],
  ['live wheel contact telemetry registry', 'window.__ZA_WHEEL_CONTACT__=wheelContactTelemetry'],
  ['per-corner contact state telemetry', 'const contactFrame=[]'],
  ['grounded contact uses post-suspension residual', 'const contactResidual=rawContactError-w.suspensionOffset'],
  ['radius-scaled wheel contact tolerance', 'Math.max(.025,w.radius*.085)'],
  ['per-wheel contact residual telemetry', 'contactResidual:+contactResidual.toFixed(4)'],
  ['suspension travel and velocity telemetry', 'travelRatio:+travelRatio.toFixed(3),travelLimit:w.suspensionTravel,velocity:+w.suspensionVelocity.toFixed(3)'],
  ['contact load telemetry', 'load:+contactLoad.toFixed(3)'],
  ['live four-wheel telemetry summary', 'grounded:contactFrame.filter(w=>w.grounded).length'],
  ['average contact load summary', 'meanLoad:+(contactFrame.reduce((sum,w)=>sum+w.load,0)'],
  ['peak suspension travel summary', 'maxAbsTravelRatio:+Math.max(0,...contactFrame.map(w=>Math.abs(w.travelRatio)))'],
  ['peak contact residual summary', 'maxContactResidual:+Math.max(0,...contactFrame.map(w=>Math.abs(w.contactResidual)))'],
  ['telemetry UI displays per-wheel state', "contactTelemetryOutput.textContent='CONTACT · '"],
  ['measured per-corner axle geometry calibration', 'frontAxleZ:+mean(front).toFixed(3),rearAxleZ:+mean(rear).toFixed(3),frontRadius:+frontRadius.toFixed(3),rearRadius:+rearRadius.toFixed(3),cornerPositions'],
  ['Ackermann uses measured wheelbase and track width', 'measuredTrack=layout.trackWidth||spec.stance*.8'],
  ['radius-calibrated per-wheel spring frequency', 'springFrequency:THREE.MathUtils.clamp(11.5*Math.sqrt(spec.spring||1)*Math.sqrt(.36/THREE.MathUtils.clamp(radius,.18,.75)),8.5,15.5)'],
  ['per-wheel damping calibration', 'dampingRatio:THREE.MathUtils.clamp(spec.damping||1,.72,1.4)'],
  ['per-wheel tuned suspension frequency', 'const suspensionFrequency=w.springFrequency||'],
  ['tighter radius-scaled road contact tolerance', 'Math.max(.025,w.radius*.085)'],
  ['measured front/rear track alignment', 'trackWidthSpread<.14'],
  ['measured left/right wheelbase alignment', 'wheelbaseSpread<.12'],
  ['measured axle centerline alignment', 'axleCenterOffset<trackWidth*.12'],
  ['measured wheel vertical alignment', 'frontVerticalSpread<Math.max(frontRadius*.22,.04)'],
  ['wheel rig requires alignment validity', '&&alignmentValid'],
  ['live contact telemetry sample counter', 'wheelContactTelemetry.sampleCount++'],
  ['live contact telemetry identifies active vehicle', 'wheelContactTelemetry.vehicle=CARS[selected].name'],
  ['live contact telemetry exposes driving state', 'wheelContactTelemetry.active=driving'],
  ['live contact telemetry snapshot accessor', 'window.__ZA_GET_WHEEL_CONTACT__'],
  ['visible per-vehicle measured alignment report', '· ALIGN '],
  ['visible live contact sample count', 'samples '],
  ['visible active vehicle telemetry state', "(driving?'ACTIVE':'IDLE')"],
  ['measured wheel position calibration applies per-corner correction', 'const calibratedTrackWidth=(frontTrackWidth+rearTrackWidth)*.5'],
  ['wheel alignment correction is measured and reported', 'w.alignmentCorrection=+correction.toFixed(4)'],
  ['wheel alignment correction maximum is reported', 'maxAlignmentCorrection=+maxAlignmentCorrection.toFixed(4)'],
  ['renderer initialization diagnostics', 'rendererInitError=null'],
  ['canvas and WebGL context diagnostics', "canvas.addEventListener('webglcontextlost'"],
  ['live renderer frame and draw-call telemetry', 'renderer.info.render.calls'],
  ['visible mesh and scene diagnostics', 'visibleMeshes,totalMeshes'],
  ['camera direction and vehicle bounds diagnostics', 'cameraDirection:direction.toArray()'],
  ['render loop catches and reports runtime errors', "console.error('ZA Racing render loop error:',error)"],
  ['first-frame camera placement is explicit', 'camera.position.set(4.8,2.8,6.8)'],
  ['sustained throttle test input override', 'performance.now()<testThrottleUntil'],
  ['sustained throttle test captures speed and distance', 'peakSpeed:+throttleTest.peakSpeed.toFixed(2)'],
  ['sustained throttle test captures suspension state changes', 'suspensionStateChanges:throttleTest.stateChanges'],
  ['sustained throttle test publishes runtime report', 'window.__ZA_THROTTLE_TEST__=result'],
  ['touch controls capture held pointer input', 'b.setPointerCapture(e.pointerId)'],
  ['stuck input clears on window blur', "addEventListener('blur',()=>{keys.clear()"],
  ['instanced mountain batching', 'new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,6+i)'],
  ['instanced pine batching', 'const treeTrunks=new THREE.InstancedMesh'],
  ['instanced rock batching', 'const rocks=new THREE.InstancedMesh'],
  ['instanced road marking batching', 'const dashGeometry=new THREE.BoxGeometry(.14,.035,7),dashMesh=new THREE.InstancedMesh'],
  ['instanced roadside batching', 'const postPoles=new THREE.InstancedMesh'],
  ['dynamic instanced scenery updates', 'updateRoadsideInstances(roadOffset)'],
  ['GPU shadow map budget disabled', 'target.shadowMap.enabled=false'],
  ['default GPU renderer context preference', "powerPreference:'default'"],
  ['bounded render pixel ratio', 'Math.sqrt(520000/(innerWidth*innerHeight))'],
  ['vehicle material disposal helper', 'function disposeVehicleModel(model)'],
  ['audit-only vehicle material cleanup', 'disposeVehicleModel(auditedModel)'],
  ['vehicle switch material cleanup', 'disposeVehicleModel(carMesh)'],
  ['context loss event counter', 'renderDiagnostics.contextLossCount++'],
  ['context restoration renderer resize', 'renderDiagnostics.contextRestoredAt=performance.now()'],
  ['render loop advances physics while render is suspended', 'const gl=renderer.getContext(),canRender=!document.hidden&&!renderDiagnostics.contextLost&&!gl.isContextLost()'],
  ['initial renderer diagnostics snapshot', 'inspectRenderState(performance.now())'],
  ['reduced GPU pixel budget', 'Math.sqrt(520000/(innerWidth*innerHeight))'],
  ['render FPS counts successful GPU frames only', 'if(canRender&&stradaCompat.render()&&!gl.isContextLost()){renderDiagnostics.frameCount++;diagnosticFrameCount++'],
  ['visible Build 42 runtime stamp', 'WHEEL RIG AUDIT · 7 ASSETS · BUILD 42'],
  ['renderer diagnostics expose GPU resource counts', "' · GEOM '+renderDiagnostics.gpuGeometries+' · TEX '+renderDiagnostics.gpuTextures+' · GEN '+renderDiagnostics.rendererGeneration+' · rebuild '+renderDiagnostics.rebuildSucceeded+'/'+renderDiagnostics.rebuildAttempts+' · losses '"],
  ['GPU geometry and texture counters', 'gpuGeometries:renderer.info.memory.geometries,gpuTextures:renderer.info.memory.textures'],
  ['compact tree canopy instance indexing', 'let canopyDarkCount=0,canopyLightCount=0'],
  ['tree canopy instance counts match populated slots', 'treeCanopyA.count=canopyDarkCount;treeCanopyAAlt.count=canopyLightCount'],
  ['responsive low-speed steering authority', 'THREE.MathUtils.lerp(.72,1.32,THREE.MathUtils.clamp(Math.abs(speed)/115,0,1))'],
  ['stronger lateral steering response', 'lateralVelocity+=steer*steeringAuthority*(5.1/spec.mass)'],
  ['input diagnostics expose left/right and steering response', 'window.__ZA_INPUT_DIAGNOSTICS__=inputDiagnostics'],
  ['safe road-edge center limit', 'positionX=THREE.MathUtils.clamp(positionX,-7.15,7.15)'],
 ['off-road transition begins near actual 7.5m road edge','THREE.MathUtils.clamp((Math.abs(positionX)-6.15)/.9,0,1)'],
 ['barrier contact begins near road shoulder','const edgeDepth=Math.max(0,Math.abs(positionX)-6.55)'],
 ['vehicle center can use most of the 15m road width','if(Math.abs(positionX)>7.15)'],
 ['lateral position clamp matches road collision limit','positionX=THREE.MathUtils.clamp(positionX,-7.15,7.15)'],
  ['vehicle ride-height clearance above road', '+(spec.ride||0)+.015'],
  ['four selectable camera modes including cockpit', 'cameraMode=(cameraMode+1)%4'],
  ['dedicated cockpit camera offset', 'new THREE.Vector3(0,1.18,.12)'],
  ['close third-person camera offset', 'new THREE.Vector3(0,2.75,6.1)'],
  ['fresh WebGL context probe after context loss', 'function runMinimalWebGLProbe(onReleased)'],
  ['probe confirms actual clear and readback', 'gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)'],
  ['probe result published for runtime diagnostics', 'window.__ZA_WEBGL_PROBE__=result'],
  ['probe runs only after failed renderer recreation', 'if(!window.__ZA_WEBGL_PROBE__)runMinimalWebGLProbe()'],
  ['visible WebGL probe status panel', 'id="za-webgl-probe"'],
  ['visible left and right steering diagnostics', 'id="za-input-diagnostics"'],
  ['steering diagnostics show signed lateral movement', "' · STEER '+inputDiagnostics.steer+' · X '+inputDiagnostics.positionX"],
  ['renderer is recreated on a fresh canvas after context loss', 'function rebuildRenderer(lostCanvas)'],
  ['replacement canvas preserves drive-world identity', "replacement.id='drive-world'"],
  ['successful renderer generation counter', 'renderDiagnostics.rebuildSucceeded++'],
  ['context events reattached to replacement canvas', 'attachRendererContextEvents(driveCanvas)'],
  ['keyboard input captured at document level', "document.addEventListener('keydown',e=>"],
  ['drive canvas receives keyboard focus after start', 'driveCanvas.focus({preventScroll:true})'],
  ['increased suspension droop and compression travel', 'THREE.MathUtils.clamp(candidate.radius*.40*(spec.spring||1),.12,.30)'],
  ['probe context release event before rebuild', "probeCanvas.addEventListener('webglcontextlost',finish,{once:true})"],
  ['probe release timeout fallback', 'setTimeout(finish,1200)'],
  ['renderer recreation follows native restoration grace period', "renderDiagnostics.recoveryStage='FORCE RELEASE + RECREATE'"],
  ['renderer rebuild generation and attempt counters', "' · GEN '+renderDiagnostics.rendererGeneration+' · rebuild '"],
  ['renderer rebuild retry after context allocation failure', 'setTimeout(()=>rebuildRenderer(retryCanvas),3500)'],
  ['per-vehicle geometry clones isolate GPU disposal from GLB cache', 'node.geometry=node.geometry.clone()'],
  ['vehicle switch disposes isolated geometry buffers', 'geometries.forEach(geometry=>geometry.dispose())'],
  ['source total mesh count recorded before optimization', 'sourceTotalMeshCount++'],
  ['removed static mesh count verified', 'if(!item.node.parent)removedStaticMeshCount++'],
  ['renderer context uses browser default power selection', "powerPreference:'default'"],
  ['fresh probe matches renderer depth and premultiplied alpha attributes', 'depth:true,stencil:false,premultipliedAlpha:true'],
  ['fresh probe reports GPU renderer identity', 'result.renderer=debugInfo?gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)'],
  ['visible stage test reports unavailable main context', 'GPU STAGES · BLOCKED · MAIN WEBGL CONTEXT UNAVAILABLE'],
  ['native WebGL restoration grace period before new context allocation', '},1400)'],
  ['restored renderer resets Three.js GL state', 'renderer.resetState();configureRenderer(renderer)'],
  ['context restoration counter', 'contextRestorationCount++'],
  ['shader compilation diagnostics enabled', 'target.debug.checkShaderErrors=true'],
  ['shader compile errors captured', 'renderDiagnostics.shaderCompileError='],
  ['main GPU renderer and context attributes visible', "' · ATTR '+JSON.stringify(renderDiagnostics.contextAttributes)"],
  ['main GPU renderer identity visible', "' · GPU '+renderDiagnostics.gpuRenderer"],
  ['context-loss status message visible', "' · LOSS '+(renderDiagnostics.contextLossStatusMessage||'none')"],
  ['lost renderer context is disposed after clearing references', 'previousRenderer?.dispose()'],
  ['renderer recreation waits one animation frame after release', 'requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(createReplacement,900)))'],
  ['renderer recovery stage distinguishes native restore and recreation', "' · RECOVERY '+renderDiagnostics.recoveryStage"],
  ['automatic rebuild attempts increment before recreation', 'renderDiagnostics.rebuildAttempts++;rebuildRenderer(canvas)'],
  ['vehicle materials are cloned once per source material', 'materialCloneCache=new Map()'],
  ['shared cloned materials preserve paint editing', 'materialCloneCache.get(m.uuid)'],
  ['static vehicle geometry merge utility', "import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'"],
  ['static body mesh batches preserve material boundaries', 'mergeGeometries(bucket.items.map(item=>item.geometry),false)'],
  ['mesh merge transforms geometry into model-local space', 'inverseModel.clone().multiply(node.matrixWorld)'],
  ['wheel pivot subtrees are excluded from static mesh merge', 'isWheelSubtree(node)'],
  ['skinned and morph-target geometry excluded from merge', 'node.isSkinnedMesh||node.skeleton||node.morphTargetInfluences'],
  ['source geometry clones disposed after merge', 'bucket.items.forEach(item=>item.geometry.dispose())'],
  ['optimized vehicle mesh counts reported', 'meshOptimization={sourceTotalMeshCount,sourceStaticMeshCount,removedStaticMeshCount,mergedStaticMeshCount,retainedMeshCount:0}'],
  ['wheel rig audit exposes mesh optimization report', 'meshOptimization:model.userData.meshOptimization'],
  ['vehicle mesh reduction compares total before and after', "' · TOTAL '+mesh.sourceTotalMeshCount+' → '+mesh.retainedMeshCount"],
  ['progressive render-stage test function', 'async function runProgressiveRenderTest()'],
  ['progressive render stages include empty clear', "name:'EMPTY CLEAR'"],
  ['progressive render stages isolate garage and vehicle', "name:'GARAGE + VEHICLE'"],
  ['progressive render stages isolate road geometry', "name:'ROAD CORE'"],
  ['progressive render stages isolate scenery batches', "name:'SCENERY BATCHES'"],
  ['progressive render stages include full environment', "name:'FULL ENVIRONMENT'"],
  ['stage test checks real WebGL errors and context loss', 'const code=gl.getError();if(code!==gl.NO_ERROR)error='],
  ['stage test publishes measured runtime results', 'window.__ZA_RENDER_STAGE_TEST__=JSON.parse(JSON.stringify(renderStageTest))'],
  ['stage test is callable from authorized browser', 'window.__ZA_RUN_RENDER_STAGE_TEST__=runProgressiveRenderTest'],
  ['visible GPU stage test control', 'id="za-render-stage-test"'],
  ['visible GPU stage test result panel', 'id="za-render-stage-result"']

]
const streamingSource = fs.readFileSync(new URL('../src/strada-streaming.js', import.meta.url), 'utf8')
const streamingChecks = [
  ['static scenery split into independently streamed GPU chunks', 'splitInstancedMeshByZ(mesh,THREE,{trackLength:1800,chunkLength:225})'],
  ['spatial chunks use wrapped road-relative visibility', 'updateChunkVisibility(staticStreamChunks,roadOffset,{trackLength:1800,viewDistance:480})'],
  ['chunk visibility uses track wraparound', 'center+trackLength/2)%trackLength'],
  ['inactive chunk meshes are culled', 'mesh.visible=active'],
  ['streaming telemetry reports visible and culled chunks', 'culledChunks:result.culled'],
  ['static instance batches preserve source geometry and material', 'new THREE.InstancedMesh(source.geometry,source.material,matrices.length)'],
  ['source instance batches are removed after chunk migration', 'parent.remove(source)'],
  ['chunk matrices preserve original instance transforms', 'mesh.setMatrixAt(i,m)'],
  ['vehicle disposal is idempotent', 'disposedVehicleModels.has(model)'],
  ['streaming update is connected to road travel', 'updateEnvironmentStreaming(roadOffset)']
]
const streamingMissing = streamingChecks.filter(([,token]) => !(source+streamingSource).includes(token)).map(([label])=>label)
if(streamingMissing.length){console.error('ZA Racing streaming validation FAILED:');for(const item of streamingMissing)console.error(' - '+item);process.exit(1)}
const adapterSource = fs.readFileSync(new URL('../src/strada-compat.js', import.meta.url), 'utf8')
const adapterChecks = [
  ['adapter retains existing ZA renderer', "rendererOwnership:'existing ZA Three.WebGLRenderer'"],
  ['adapter retains ZA scene and camera', "sceneOwnership:'existing ZA scene and camera'"],
  ['adapter uses Strada pixel-budget policy', 'screenScale(width,height,devicePixelRatio,coarse?.82:1,520000)'],
  ['adapter keeps ZA GLTF vehicle contract', 'ZA GLTF scene graph; no Strada Motor conversion'],
  ['adapter keeps ZA road mesh contract', 'existing ZA road mesh; no Strada route replacement'],
  ['adapter reads telemetry without simulation writes', 'simulationReadOnly:true'],
  ['Strada LightRig incompatibility documented', 'requires Strada-specific texture maps and GLSL uniform bank'],
  ['Strada Optics incompatibility documented', 'requires Strada render targets, air pass and reconstruction pipeline'],
  ['Strada SurfaceImages incompatibility documented', 'requires Strada asset bank and asynchronous surface texture manifest'],
  ['Strada Motor incompatibility documented', 'requires Strada vehicleData body/wheel geometry schema and shader rig']
]
const adapterMissing = adapterChecks.filter(([, token]) => !adapterSource.includes(token)).map(([label]) => label)
if (source.indexOf('roadGroup.add(road)') > source.lastIndexOf('stradaCompat=new StradaCompatibilityAdapter')) adapterMissing.push('adapter initializes after ZA road creation')
if (adapterMissing.length) { console.error('Build 46 compatibility validation FAILED:'); for (const item of adapterMissing) console.error(' - ' + item); process.exit(1) }
const missing = required.filter(([, token]) => !source.includes(token)).map(([label]) => label)
missing.push(...adapterMissing.map(x=>'adapter: '+x))
const css = fs.readFileSync(new URL('../src/za-drive.css', import.meta.url), 'utf8')
const cssRequired = [
  ['garage selector leaves 3D vehicle visible', 'width:min(54vw,760px)'],
  ['garage car selector uses two-column cards', 'grid-template-columns:repeat(2,minmax(0,1fr))']
]
const cssMissing = cssRequired.filter(([, token]) => !css.includes(token)).map(([label]) => label)
missing.push(...cssMissing)
const previewChecks = [
  ['short landscape garage reserves a right-side 3D preview', '@media (orientation:landscape) and (max-height:520px)'],
  ['landscape selector rail stays left of screen center', 'width:min(42vw,560px)'],
  ['landscape garage gradient clears the center preview', 'rgba(7,10,16,0) 54%'],
  ['showroom camera uses closer preview framing', 'new THREE.Vector3(4.8,2.8,6.8)'],
  ['initial showroom camera matches preview framing', 'camera.position.set(4.8,2.8,6.8)']
]
const previewMissing = previewChecks.filter(([label, token]) => !(label.includes('camera') ? source.includes(token) : css.includes(token))).map(([label]) => label)
missing.push(...previewMissing)
const modelPreviewChecks = [
  ['GLB loader reports loading state', "modelPreviewDiagnostics.state='loading'"],
  ['GLB load failures expose error details', "modelPreviewDiagnostics.state='failed'"],
  ['successful GLB load reports selected asset', "modelPreviewDiagnostics.loadedAsset=spec.asset"],
  ['loaded car reports mesh and material counts', 'modelPreviewDiagnostics.meshCount=previewMeshes'],
  ['render loop counts visible car meshes', 'carVisibleMeshCount'],
  ['vehicle bounds are tested against camera frustum', 'frustum.intersectsBox(bounds)'],
  ['runtime preview diagnostics are exposed to browser', 'window.__ZA_MODEL_PREVIEW_DIAGNOSTICS__'],
  ['render status combines model and GPU diagnostics', "'MODEL '+modelPreviewDiagnostics.state.toUpperCase()"]
]
const modelPreviewMissing = modelPreviewChecks.filter(([, token]) => !source.includes(token)).map(([label]) => label)
missing.push(...modelPreviewMissing)
const assets = [...source.matchAll(/asset:'\.\/assets\/cars\/([^']+\.glb)'/g)].map(match => match[1])
if (assets.length !== 7) missing.push(`seven vehicle asset profiles (found ${assets.length})`)
if (!source.includes("wheelAuditRegistry.set(spec.name,{...model.userData.wheelRigReport,status:'success',error:null})")) missing.push('per-vehicle runtime audit registry write')
if (source.includes('w.node.rotation.x+=roll')) missing.push('legacy fixed-X wheel rotation removed')
if (missing.length) {
  console.error('ZA Racing validation FAILED:')
  for (const item of missing) console.error(' - ' + item)
  process.exit(1)
}

const auditReliabilityChecks=[
 ['per-asset loading status',"status:'loading'"],
 ['per-asset failure isolation',"status:'failed'"],
 ['failure message export','error:message'],
 ['all seven ordered snapshot records','models=CARS.map(spec=>'],
 ['success and failure counters','successfulAssets,failedAssets'],
 ['attempted completion semantics','complete:completedAssets===CARS.length'],
 ['audit run re-entry guard','if(auditRunning)return'],
 ['fresh audit run identifier','const runId=++wheelAuditRunId'],
 ['asset-level exception isolation','catch(error){const message=String(error?.message'],
 ['export waits for all attempted records','auditExport.disabled=auditRunning||!snapshot.complete'],
 ['versioned audit export schema','za-racing-wheel-audit/v2']
]
const auditMissing=auditReliabilityChecks.filter(([,token])=>!source.includes(token)).map(([label])=>label)
if(auditMissing.length){console.error('ZA Racing audit reliability validation FAILED:');for(const item of auditMissing)console.error(' - '+item);process.exit(1)}
const buildScript = fs.readFileSync(new URL('../build.sh', import.meta.url), 'utf8')
const vendoredFidelity = fs.readFileSync(new URL('../src/strada-fidelity.js', import.meta.url), 'utf8')
const stradaLicense = fs.readFileSync(new URL('../STRADA-LICENSE.txt', import.meta.url), 'utf8')
const standaloneChecks = [
  ['Strada fidelity code is vendored in ZA repository', 'export function screenScale' ],
  ['Strada fidelity pinned source commit documented', '49c6e860c5370dbeac152e8b1a59f57cb88c219a'],
  ['Strada MIT license retained locally', 'MIT License'],
  ['build no longer clones upstream Strada', 'git clone --depth 1 https://github.com/Leonxlnx/Strada.git']
]
const standaloneMissing = []
if (!vendoredFidelity.includes(standaloneChecks[0][1])) standaloneMissing.push(standaloneChecks[0][0])
if (!vendoredFidelity.includes(standaloneChecks[1][1]) && !stradaLicense.includes(standaloneChecks[1][1])) standaloneMissing.push(standaloneChecks[1][0])
if (!stradaLicense.includes(standaloneChecks[2][1])) standaloneMissing.push(standaloneChecks[2][0])
if (buildScript.includes(standaloneChecks[3][1])) standaloneMissing.push(standaloneChecks[3][0])
if (!buildScript.includes('npx vite build --base=./')) standaloneMissing.push('build runs local Vite project directly')
if (standaloneMissing.length) { console.error('ZA Racing standalone validation FAILED:'); for (const item of standaloneMissing) console.error(' - ' + item); process.exit(1) }
const diagnosticSource = fs.readFileSync(new URL('../src/webgl-diagnostics.js', import.meta.url), 'utf8')
const diagnosticHtml = fs.readFileSync(new URL('../webgl-diagnostics.html', import.meta.url), 'utf8')
const diagnosticCss = fs.readFileSync(new URL('../src/webgl-diagnostics.css', import.meta.url), 'utf8')
const diagnosticChecks = [
  ['isolated Build 55 diagnostic page', 'BUILD 55 · ISOLATED GPU LAB'],
  ['raw WebGL2 context creation', "getContext('webgl2'"],
  ['raw WebGL clear and readback', 'gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)'],
  ['raw WebGL error and context checks', 'gl.isContextLost()'],
  ['Three.js imported independently', "import * as THREE from 'three'"],
  ['empty Three.js scene stage', 'renderer.render(scene,camera)'],
  ['single cube stage', 'new THREE.BoxGeometry(1,1,1)'],
  ['sustained frame count', 'report.frameCount=frames'],
  ['GPU identity report', 'UNMASKED_RENDERER_WEBGL'],
  ['context loss and restoration events', "event:'restored'"],
  ['diagnostic result exposed to browser', 'window.__ZA_WEBGL_DIAGNOSTIC__=report'],
  ['raw WebGL probe explicitly releases its temporary context', "getExtension('WEBGL_lose_context')"],
  ['raw WebGL probe waits for the context-lost event before continuing', "c.addEventListener('webglcontextlost',()=>done(true),{once:true})"],
  ['raw WebGL release must be confirmed before Three.js stage', 'Temporary WebGL context did not confirm release before Three.js stage'],
  ['raw WebGL probe is awaited before renderer creation', 'const rawOk=await rawProbe();'],
  ['raw probe shrinks and detaches its temporary canvas', 'c.width=1;c.height=1;c.remove?.()'],
  ['cube stage reports running state before animation', "$('cube-status').textContent='RUNNING'"],
  ['cube stage has a bounded watchdog', 'Cube stage timed out before completing sustained rendering'],
  ['context loss finalizes cube stage as failed', "finish(false,'WebGL context lost during cube test')"],
  ['cube stage catches render exceptions and finalizes', "finish(false,'Cube render threw: '+e.message)"],
  ['completion is idempotent', 'if(report.completed)return'],
  ['sustained test only passes after at least 60 rendered frames', 'frames>=60&&!contextLost&&glError===gl.NO_ERROR'],
  ['diagnostics include explicit completion state', 'completed:false']
]
const diagnosticMissing = diagnosticChecks.filter(([, token]) => !diagnosticSource.includes(token) && !diagnosticHtml.includes(token)).map(([label]) => label)
if (!diagnosticHtml.includes('src="/src/webgl-diagnostics.js"')) diagnosticMissing.push('diagnostic page loads isolated test module')
if (!diagnosticCss.includes('.viewport canvas')) diagnosticMissing.push('diagnostic canvas styling')
if (diagnosticMissing.length) { console.error('Build 43 diagnostics validation FAILED:'); for (const item of diagnosticMissing) console.error(' - ' + item); process.exit(1) }
const drivingFeatureChecks = [
 ['brake plus throttle launch-control staging','const launchReady=gas&&brake&&Math.abs(speed)<3'],
 ['launch release torque window','launchBoostUntil=performance.now()+1400'],
 ['engine RPM follows selected gear and road speed','function calculateEngineRpm(spec,gear,velocity)'],
 ['manual shifts use edge-triggered gear changes','if(c.gearUp&&!update._up)shiftGear(1)'],
 ['automatic mode performs RPM-based upshifts','rpmBeforeShift>redlineRpm*.91&&currentGear<6'],
 ['automatic mode performs RPM-based downshifts','rpmBeforeShift<redlineRpm*.34&&currentGear>1'],
 ['gear changes create a short torque interruption','const shiftTorque=performance.now()<shiftCutUntil?.16:1'],
 ['engine audio pitch follows simulated RPM','rpm=THREE.MathUtils.clamp(engineRpm/redlineRpm,0,1.08)'],
 ['vehicle classes use distinct engine harmonic profiles','harmonic:2.02'],
 ['manual gear up/down controls','gearUp:held(\'gearUp\')'],
 ['manual transmission ratio model','const gearRatios=[0,3.05,2.18,1.62,1.25,.98,.78]'],
 ['automatic and manual transmission toggle','transmissionMode=transmissionMode===\'MANUAL\'?\'AUTO\':\'MANUAL\''],
 ['customizable keybind persistence','localStorage.setItem(\'za-racing-keybinds\''],
 ['keybind capture interface','bindingAction=button.dataset.bind'],
 ['keybind duplicate protection','KEY ALREADY USED'],
 ['launch control hint','HOLD BRAKE + GAS FOR LAUNCH CONTROL']
]
const drivingMissing=drivingFeatureChecks.filter(([,token])=>!source.includes(token)).map(([label])=>label)
if(drivingMissing.length){console.error('ZA Racing driving features validation FAILED:');for(const item of drivingMissing)console.error(' - '+item);process.exit(1)}
const drivingHtml=fs.readFileSync(new URL('../za-drive.html',import.meta.url),'utf8')
const drivingCss=fs.readFileSync(new URL('../src/za-drive.css',import.meta.url),'utf8')
if(!drivingHtml.includes('id=\"bind-panel\"')||!drivingCss.includes('.bind-panel{')){console.error('ZA Racing controls UI validation FAILED');process.exit(1)}
const rendererRecoveryChecks = [
 ['WebGL recovery is single-flight','let rendererRecoveryInFlight=false'],
 ['old renderer references are cleared before replacement','renderer=null;stradaCompat=null;renderDiagnostics.rendererReady=false'],
 ['frame loop safely pauses rendering while renderer is being replaced','if(!renderer||!stradaCompat)return'],
 ['recovery waits for GPU slot','renderDiagnostics.recoveryStage=\'WAITING FOR GPU SLOT\''],
 ['recovery does not force-loss an already lost context','previousRenderer?.dispose()'],
 ['replacement context uses low-power preference',"powerPreference:'low-power'"],
 ['replacement context waits across animation frames','requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(createReplacement,900)))'],
 ['recovery retries use a backoff','setTimeout(()=>rebuildRenderer(retryCanvas),3500)'],
 ['fresh-context probe runs only after recovery attempts are exhausted','renderDiagnostics.recoveryStage=\'GPU CONTEXT UNAVAILABLE\''],
 ['successful frame count requires successful render submission','stradaCompat.render()&&!gl.isContextLost()'],
 ['draw calls are labelled as last submission, not presented frames',"last submit '+renderDiagnostics.drawCalls"]
]
const rendererRecoveryMissing = rendererRecoveryChecks.filter(([, token]) => !source.includes(token)).map(([label]) => label)
if (source.includes('previousRenderer.forceContextLoss()')) rendererRecoveryMissing.push('lost context is not force-lost again during recovery')
if (rendererRecoveryMissing.length) { console.error('WebGL recovery validation FAILED:'); for (const item of rendererRecoveryMissing) console.error(' - ' + item); process.exit(1) }
console.log(`ZA Racing validation PASS: ${required.length} physics/rig checks, ${assets.length} vehicle profiles, ${auditReliabilityChecks.length} audit reliability checks, ${drivingFeatureChecks.length} new driving feature checks.`)
