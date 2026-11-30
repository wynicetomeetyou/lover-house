import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSnowAmount, maxSnowAmount, snowCount } from '../src/snow-density.mjs';

test('the default adds twenty percent more flakes and the slider is bounded',()=>{
  assert.equal(snowCount(304,defaultSnowAmount),365);
  assert.equal(snowCount(396,defaultSnowAmount),475);
  assert.equal(snowCount(3040,defaultSnowAmount),3648);
  assert.equal(snowCount(3040,0),0);
  assert.equal(snowCount(3040,maxSnowAmount),4864);
  assert.equal(snowCount(3040,500),4864);
});
