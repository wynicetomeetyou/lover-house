import test from 'node:test';
import assert from 'node:assert/strict';
import { partition, floors, spirals, atticLadder } from '../src/layout.mjs';
import { canStand, walkStep, roomVisits, floorVisits, gardenVisit, stairsNear, stairRoute, gazeLanding, interiorFloors, routeToGlobeEdge } from '../src/walk-layout.mjs';
import { joinCameras,cameraAngle } from '../src/camera-join.mjs';
import { globeModelScale,globeSnowHeight } from '../src/globe-yard-layout.mjs';

const step=(floor,x,z,dx,dz)=>walkStep((a,b)=>canStand(floor,a,b),x,z,dx,dz);

test('solid partitions stop a long step and their doors remain passable',()=>{
  for(let floor=0;floor<3;floor++){
    for(const direction of [-1,1]){
      const stop=step(floor,direction*.80,.80,direction*4,0);
      assert.ok(Math.abs(stop[0])<partition.x,'camera cannot move sideways through the hall wall');
      const through=step(floor,0,2.08,direction*1.8,0);
      assert.ok(Math.abs(through[0])>partition.x,'camera can walk through an open doorway');
    }
  }
});

test('the red door opens a walkable path from the garden into the hall',()=>{
  assert.deepEqual(step(0,0,7.30,0,-4.93).map(n=>Number(n.toFixed(2))),[0,2.37]);
  assert.ok(step(0,2.1,4.2,0,-3)[1]>3.2,'cutaway edge cannot be walked through');
  assert.ok(!canStand(0,10,0),'visitor stays on the snow field');
  assert.ok(!canStand(1,0,3.4),'upper floors have a boundary at the cut edge');
});

test('the picket fence stops walking at each side of the front path',()=>{
  assert.ok(canStand(0,0,5.47),'the middle of the path remains open');
  for(const x of [-3.1,3.1]){
    assert.ok(canStand(0,x,6.12),'the snow in front of the fence is walkable');
    assert.ok(!canStand(0,x,5.47),'the pickets block movement');
  }
});

test('furniture and stairwell openings keep the camera outside their footprints',()=>{
  assert.equal(canStand(0,-4.18,-1.99),false);
  assert.equal(canStand(0,4.15,.26),false);
  assert.equal(canStand(2,-4.68,.77),false);
  assert.equal(canStand(2,0,0),false);
  assert.equal(canStand(3,0,-.3),false);
});

function reachable(floor,start,finish){
  const stepSize=.094;
  const todo=[[0,0]];
  const seen=new Set(['0,0']);
  for(let i=0;i<todo.length;i++){
    const [gx,gz]=todo[i];
    const x=start[0]+gx*stepSize,z=start[1]+gz*stepSize;
    if(Math.hypot(x-finish[0],z-finish[1])<.16)return true;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=gx+dx,nz=gz+dz,key=nx+','+nz;
      if(seen.has(key))continue;
      seen.add(key);
      if(canStand(floor,x+dx*stepSize,z+dz*stepSize))todo.push([nx,nz]);
    }
  }
  return false;
}

test('room positions are reachable on foot from their floor landing',()=>{
  for(const [name,visit] of Object.entries(roomVisits)){
    assert.ok(canStand(visit.floor,...visit.spot),name);
    assert.ok(reachable(visit.floor,floorVisits[visit.floor].spot,visit.spot),name);
  }
  assert.ok(reachable(0,gardenVisit.spot,floorVisits[0].spot));
});

test('stair paths travel up and back between valid floor landings',()=>{
  for(const link of [...spirals,atticLadder]){
    const [ix,iz]=link.entry;
    const [ox,oz]=link.exit;
    assert.equal(stairsNear(link.from,ix,iz,1),link);
    assert.equal(stairsNear(link.to,ox,oz,-1),link);
    assert.ok(canStand(link.from,ix,iz));
    assert.ok(canStand(link.to,ox,oz));
    const upstairs=stairRoute(link,1);
    assert.deepEqual(upstairs[0],[ix,floors[link.from],iz]);
    assert.deepEqual(upstairs.at(-1),[ox,floors[link.to],oz]);
    assert.deepEqual(stairRoute(link,-1),[...upstairs].reverse());
  }
});

test('globe landings stay near the current heading and are reachable from every room',()=>{
  for(let i=0;i<24;i++){
    const yaw=i*Math.PI/12;
    const landing=gazeLanding(yaw);
    const [x,z]=landing.spot;
    assert.ok(canStand(0,x,z));
    assert.ok((x*Math.sin(yaw)+z*Math.cos(yaw))/Math.hypot(x,z)>.85);
    const ground=globeSnowHeight(x*globeModelScale,z*globeModelScale)/globeModelScale;
    for(const {floor,spot:[sx,sz]} of Object.values(roomVisits)){
      const route=routeToGlobeEdge({floor,x:sx,z:sz},landing);
      assert.ok(route);
      assert.deepEqual(route.at(-1),[x,ground,z]);
    }
  }
});

test('the front closes indoors, including the landing, and opens again in the snow',()=>{
  for(const {floor,spot:[x,z]} of Object.values(roomVisits)){
    assert.deepEqual(interiorFloors(x,floors[floor],z),[floor]);
    assert.deepEqual(interiorFloors(x,floors[floor],4.8),[]);
    const blocked=step(floor,x,z,0,4);
    assert.ok(blocked[1]<3.11);
  }
  assert.deepEqual(interiorFloors(0,2.4,-.5),[0,1]);
  assert.deepEqual(interiorFloors(7.44,.54,0),[]);
});

test('both ends of the lens transition keep the same viewing direction',()=>{
  const join=joinCameras();
  for(const weight of [0,.25,.5,.75,1]){
    const pose=join.aim(-5,2,2,-1.4,-.23);
    join.lens(15,59,1.5,weight);
    const {yaw,pitch}=cameraAngle(pose);
    assert.ok(Math.abs(yaw+1.4)<1e-8);
    assert.ok(Math.abs(pitch+.23)<1e-8);
    const inverse=pose.projectionMatrix.clone().multiply(pose.projectionMatrixInverse);
    inverse.elements.forEach((n,i)=>assert.ok(Math.abs(n-(i%5===0?1:0))<1e-8));
  }
});
