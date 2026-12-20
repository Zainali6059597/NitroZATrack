// Strada fidelity policy vendored into ZA Racing from pinned upstream commit
// 49c6e860c5370dbeac152e8b1a59f57cb88c219a. See STRADA-LICENSE.txt.
// Budgets expressed in world space. Only pixel density responds to frame time.
function preset(label,scale,pixels,mirror,probe,air,shadow,density,ahead,back,forest,crown,limbs,stone,verge){
  const road=Math.ceil(ahead/80),rear=Math.ceil(back/80),sight=Math.round(ahead*.908)
  return Object.freeze({label,scale,pixels,mirror,probe,air,shadow,density,ahead,back,forest,crown,limbs,stone,verge,road,rear,sight})
}
export const profiles=Object.freeze([
  preset('Auto',0,2100000,0,256,0,0,.87,930,467,734,57,17.5,174,1.07),
  preset('Low',.74,1630000,.344,192,.72,1280,.68,774,467,568,43,13.2,127,.81),
  preset('Medium',.935,2350000,.487,256,.935,1792,.935,935,467,754,64,18.3,188,1.16),
  preset('High',1,4020000,.64,320,1,2304,1,1088,549,924,81,23.5,226,1.37),
  preset('X-High',1.067,5120000,.763,384,1.14,3072,1.18,1250,625,1082,102,31,282,1.58),
  preset('Ultra',1.17,6720000,.875,512,1.28,3840,1.38,1410,709,1235,126,37.5,336,1.83)
])
export const qualityNames=profiles.map(q=>q.label)
export function pixelBudget(index,adaptive,parked,dynamic=index===0){
  const view=profiles[index]||profiles[0],ceiling=view.scale||1,driving=dynamic&&!parked
  const scale=driving?Math.min(ceiling,adaptive):ceiling
  let mirrorScale=view.mirror||(scale>.93?.463:.354)
  if(parked&&index!==1)mirrorScale=Math.max(mirrorScale,.712)
  if(driving&&scale<1)mirrorScale=Math.min(mirrorScale,.219+scale*.363)
  return {view,scale,mirrorScale,driving}
}
export function renderPixelCap(view,handheld){
  if(handheld&&view===profiles[0])return 1280000
  if(handheld&&view===profiles[1])return 960000
  return view.pixels
}
export function screenScale(width,height,dpr,scale,maxPixels){
  const limit=Math.sqrt(maxPixels/(width*height))
  return Math.min(dpr*scale,limit*Math.min(1,scale))
}
export function effectPlan(view,scale,adaptive,exportPixels=0){
  const driven=adaptive&&!exportPixels,air=view.air||scale
  const detail=driven?Math.min(air,.545+scale*.471):air
  const atlas=driven&&scale<.88?Math.min(view.shadow,scale<.673?2560:3072):view.shadow
  const paint=driven&&scale<.896?Math.min(view.probe,scale<.673?224:288):view.probe
  return {detail,atlas,paint}
}
export function reflectionSchedule(frame,skip,moving,busy,roadTravel,headingChange,paintTravel,roadAge,paintAge){
  if(!moving)return Number(!skip||frame%2===0||roadTravel>1.636||headingChange>.072)|
    (Number(paintTravel>.38&&(!skip||frame%2===1||paintTravel>1.795))<<1)
  const road=roadTravel>3.1||headingChange>.052||roadAge>=4||roadAge>=3&&!busy
  const paint=paintTravel>3.77||paintTravel>.62&&(paintAge>=4||paintAge>=2&&!road&&!busy)
  return Number(road)|(Number(paint)<<1)
}
