import test from 'node:test';
import assert from 'node:assert/strict';
import {governorateLocations,governorateLocationId,homeLocationLabels} from './homeThemeRules.mjs';
test('all 12 governorates only, sorted; preserve database IDs and resolve city/area ancestry',()=>{
 const names=['Ajloun','Amman','Aqaba','Balqa','Irbid','Jerash','Karak','Maan','Madaba','Mafraq','Tafilah','Zarqa'];
 const rows=[{id:1,type:'country',name_en:'Jordan'},...names.map((name,i)=>({id:100+i,name_en:name,type:'governorate',parent_id:1})),{id:200,type:'city',name_en:'Ajloun',parent_id:100},{id:201,type:'area',name_en:'Dana',parent_id:110},{id:205,type:'governorate',name_en:'Ajloun',parent_id:1},{id:220,type:'governorate',name_en:'Unknown',parent_id:1}];
 const choices=governorateLocations(rows);
 assert.deepEqual(choices.map(x=>x.name_en),names);
 assert.equal(governorateLocationId(rows,200),'100');
 assert.equal(governorateLocationId(rows,201),'110');
 assert.equal(governorateLocationId(rows,205),'100');
 assert.equal(governorateLocationId(rows,1),'');
 assert.equal(homeLocationLabels(choices).get('100'),'Ajloun');
});
