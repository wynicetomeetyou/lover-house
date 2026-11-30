import test from 'node:test';
import assert from 'node:assert/strict';
import { placeDock,snapDockEdge } from '../src/stage-dock.mjs';

const area={width:800,height:600},size={width:220,height:54};

test('the dock snaps to the closest edge only when it is nearby',()=>{
  for(const [x,y,edge] of [[17,240,'left'],[567,240,'right'],[280,21,'top'],[280,527,'bottom'],[270,240,null],[23,16,'top']]){
    assert.equal(snapDockEdge(area,size,{x,y}),edge);
  }
});

test('placing the dock keeps it visible and preserves its chosen edge on resize',()=>{
  assert.deepEqual(placeDock(area,size,{x:.5,y:1},'bottom'),{x:290,y:532});
  assert.deepEqual(placeDock({width:390,height:844},size,{x:1,y:.5},'right'),{x:156,y:395});
  assert.deepEqual(placeDock(area,size,{x:-1,y:-1},null),{x:14,y:14});
});
