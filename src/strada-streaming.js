/* Strada-inspired spatial streaming for static GPU instance batches. */
export function splitInstancedMeshByZ(source,THREE,{trackLength=1800,chunkLength=225}={}) {
  if(!source?.isInstancedMesh||!source.parent) throw new Error('Expected an attached InstancedMesh');
  const parent=source.parent, buckets=new Map(), matrix=new THREE.Matrix4(), position=new THREE.Vector3();
  for(let i=0;i<source.count;i++){
    source.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);
    const index=Math.max(0,Math.min(Math.ceil(trackLength/chunkLength)-1,Math.floor((position.z+trackLength)/chunkLength)));
    if(!buckets.has(index))buckets.set(index,[]);
    buckets.get(index).push(matrix.clone());
  }
  const chunks=[];
  for(const [index,matrices] of buckets){
    const mesh=new THREE.InstancedMesh(source.geometry,source.material,matrices.length);
    mesh.name=(source.name||'static-batch')+' · chunk '+index;
    mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;
    mesh.frustumCulled=true;mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.instanceMatrix.needsUpdate=true;mesh.userData.streamChunk={index,centerZ:-trackLength+(index+.5)*chunkLength,count:matrices.length};
    parent.add(mesh);chunks.push(mesh);
  }
  parent.remove(source);
  if(typeof source.dispose==='function')source.dispose();
  return chunks;
}
export function updateChunkVisibility(chunks,roadOffset,{trackLength=1800,viewDistance=480}={}) {
  let visible=0,culled=0;
  for(const mesh of chunks){
    const center=mesh.userData.streamChunk.centerZ+roadOffset;
    const wrapped=((center+trackLength/2)%trackLength+trackLength)%trackLength-trackLength/2;
    const active=Math.abs(wrapped)<=viewDistance+112.5;
    mesh.visible=active;
    if(active)visible++;else culled++;
  }
  return {visible,culled,total:chunks.length};
}
