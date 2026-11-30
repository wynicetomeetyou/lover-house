import test from 'node:test';
import assert from 'node:assert/strict';
import { createHouseTour } from '../src/tour.mjs';
import { canStand } from '../src/walk-layout.mjs';

test('every indoor tour shot stays on a walkable path and floor cuts are hidden',()=>{
  const tour=createHouseTour(), floorChanges=[];
  let previous;
  for(let time=0;time<tour.duration;time+=.02){
    const frame=tour.sample(time);
    if(frame.kind==='interior'){
      const [x,y,z]=frame.position;
      assert.ok(Number.isFinite(y)&&canStand(frame.floor,x,z),`${frame.title} at ${time.toFixed(2)}s`);
    }
    if(previous?.kind==='interior'&&frame.kind==='interior'){
      if(frame.floor!==previous.floor){
        assert.ok(frame.fade>.98&&previous.fade>.98,'the camera changes floors under a fade');
        floorChanges.push(frame.floor);
      }else{
        const turn=frame.yaw-previous.yaw;
        assert.ok(Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))<.045,`abrupt turn in ${frame.title}`);
      }
    }
    previous=frame;
  }
  assert.deepEqual(floorChanges,[1,2,3]);
});

test('the tour visits every room and finishes outside in daylight',()=>{
  const tour=createHouseTour(), rooms=new Set();
  const opening=tour.sample(0);
  assert.equal(opening.kind,'orbit');
  assert.equal(opening.title,'小屋生长');
  assert.equal(opening.day,0);
  for(let time=0;time<tour.duration;time+=.25){
    const frame=tour.sample(time);
    if(frame.kind==='interior')rooms.add(frame.title);
  }
  for(const title of ['绿色音乐室','蓝色餐厅','橙色窗座','红色会客室','蓝色鱼缸房','粉色卧室','衣帽间','阁楼放映间']){
    assert.ok(rooms.has(title),title);
  }
  const ending=tour.sample(tour.duration);
  assert.equal(ending.kind,'orbit');
  assert.equal(ending.day,1);
  assert.ok(ending.zoom<=1);
});

test('the opening visibly orbits, descends and pushes in as the house grows',()=>{
  const tour=createHouseTour();
  const first=tour.sample(0),second=tour.sample(1),built=tour.sample(5.75);
  assert.ok(second.yaw-first.yaw>.15,'the orbit moves in the first second');
  assert.ok(built.yaw-first.yaw>.70,'the angle changes while the house is growing');
  assert.ok(first.tilt-built.tilt>.24,'the camera lowers toward the house');
  assert.ok(built.zoom/first.zoom>1.30,'the house grows in the frame as the camera approaches');

  const before=tour.sample(5.95),after=tour.sample(6.05);
  assert.ok(after.yaw-before.yaw>.005,'the orbit continues across the reveal');
});
