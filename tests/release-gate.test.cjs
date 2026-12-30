const test = require('node:test');
const assert = require('node:assert/strict');
const {prepareRelease} = require('../release-gate.js');
const rows = ['train','validation','test'].map((split,i)=>({id:String(i),split,source:'fixture'}));
const labels = Object.fromEntries(rows.map(r=>[r.id,{status:'reviewed',translation:'fixture',tags:[]}]));
test('requires reviewed labels in each frozen split',()=>{
  assert.throws(()=>prepareRelease(rows,{...labels,'2':{...labels['2'],status:'pending'}},'v1.0.0'));
  assert.throws(()=>prepareRelease(rows,{...labels,'2':{...labels['2'],tags:['romanian']}},'v1.0.0'));
  assert.throws(()=>prepareRelease(rows,labels,'v1.0.0',true));
  assert.deepEqual(prepareRelease(rows,labels,'v1.0.0').counts,{train:1,validation:1,test:1});
});
