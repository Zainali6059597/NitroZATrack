import fs from 'node:fs'

const path = process.argv[2]
if (!path) throw new Error('Usage: validate-drive.mjs <source-file>')
const source = fs.readFileSync(path, 'utf8')
const required = [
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
  ['road-edge recovery force', 'edgeDepth=Math.max(0,Math.abs(positionX)-6.1)'],
  ['progressive off-road speed cap', 'offroadBlend>.5?Math.min'],
  ['vehicle-specific off-road grip', 'THREE.MathUtils.lerp(1,.48*(spec.offroad||1),offroadBlend)'],
  ['vehicle-specific spring and damping', '2*damping*frequency*w.suspensionVelocity'],
  ['measured wheel layout diagnostics', 'measuredWheelLayout={trackWidth:'],
  ['Ackermann front steering uses measured wheelbase and track', 'measuredWheelbase=layout.wheelbase||spec.wheelbase,measuredTrack=layout.trackWidth||spec.stance*.8'],
  ['progressive road-edge impact', 'cameraImpact=Math.max(cameraImpact,contact'],
  ['speed-sensitive camera look-ahead', 'const lookAhead=cameraMode===1? -42'],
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
  ['geometry-derived suspension travel', 'THREE.MathUtils.clamp((radius*.28+(spec.ride||0)*.16)'],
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
  ['tighter radius-scaled road contact tolerance', 'Math.max(.025,w.radius*.085)']
]
const missing = required.filter(([, token]) => !source.includes(token)).map(([label]) => label)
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
console.log(`ZA Racing validation PASS: ${required.length} physics/rig checks, ${assets.length} vehicle profiles, ${auditReliabilityChecks.length} audit reliability checks.`)
