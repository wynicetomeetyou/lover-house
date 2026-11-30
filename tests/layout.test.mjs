import test from 'node:test';
import assert from 'node:assert/strict';
import { H, roofY, cameras, stairClear, segments, facadeWindows, wallRects, atticWindow } from '../src/layout.mjs';

test('matched roof edges, reference proportions and connected landings',()=>{
  assert.equal(roofY(0), H.ridge);
  assert.equal(roofY(H.halfWidth), H.eave);
  assert.equal(roofY(-H.halfWidth), H.eave);
  assert.ok(Math.abs(H.floors[2]-H.floors[0]-5.4)<1e-9);
  assert.ok(roofY(H.atticHalf)-H.attic > 1.15);
  assert.ok(H.attic-H.floors[2] > 2.4);
});
test('floor apertures admit stair footprints and leave load-bearing margins',()=>{
  for (const [cx,cz,r,x0,x1,z0,z1] of stairClear) {
    assert.ok(cx-r>x0 && cx+r<x1 && cz-r>z0 && cz+r<z1);
    assert.ok(x0>-H.hall && x1<H.hall && z0>-H.z && z1<H.z);
  }
  assert.deepEqual(segments(-3,3,[[1,2],[-2,-1]]),[[-3,-2],[-1,1],[2,3]]);
});
test('four distinct cameras include an unobstructed front and an exterior rear',()=>{
  assert.equal(cameras.length,4);
  assert.equal(new Set(cameras.map(c=>c.key)).size,4);
  assert.equal(cameras[0].eye[0],0);
  assert.ok(cameras[1].eye[0]<0 && cameras[2].eye[0]>0 && cameras[3].eye[2]<0);
});

test('window apertures leave a clear sightline through the matching wall course',()=>{
  for(const face of ['rear','left','right']){
    for(const {x,y,width,height} of facadeWindows[face]){
      assert.ok(y>=H.floors[0] && y+height<H.eave);
      const course=wallRects(-7,7,y-.1,y+height+.1,facadeWindows[face]);
      assert.ok(!course.some(([x0,x1,y0,y1])=>x>x0&&x<x1&&y+height/2>y0&&y+height/2<y1));
    }
  }
  assert.ok(atticWindow.y+atticWindow.radius<H.ridge);
  assert.equal(wallRects(-1,1,0,2,[{x:0,y:.5,width:1,height:1}]).length,4);
});

