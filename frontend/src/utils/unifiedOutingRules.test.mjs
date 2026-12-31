import test from "node:test";
import assert from "node:assert/strict";
import {searchUnifiedOutings,activityPath,canReserveService,outingLocation,isBookableDetail} from "./unifiedOutingRules.mjs";
const page=(items,p=1)=>({data:items,total:items.length,current_page:p,last_page:1});
const pub={id:1,type:"public_place",name_en:"Petra",location_id:10,location:{id:10,name_en:"Petra"}};
const owner={id:2,type:"commercial",name_en:"Provider",location_id:10,location:{id:10,name_en:"Petra"}};
const fee={id:3,business_id:1,is_bookable:false,name_en:"Entry"};
const fake={id:4,business_id:1,is_bookable:true,name_en:"Fake"};
const actual={id:1,business_id:2,is_bookable:true,name_en:"Guided outing"};
test("only one bookable service; never public admission or spoofed booking",async()=>{
 const r=await searchUnifiedOutings({page:1,per_page:6},null,async()=>page([pub,owner]),async()=>page([fee,fake,actual]));
 assert.equal(r.total,1);assert.deepEqual(r.data.map(x=>[x.kind,x.id]),[["booking",1]]);
 assert.equal(activityPath(r.data[0]),"/experiences/1");
 assert.equal(activityPath({kind:"visit",id:1}),"/explore");
 assert.equal(canReserveService(fake,pub),false);
});
test("date filtering and bookable-only exclude independent visits, send only real search filters",async()=>{
 let request;
 const args=[null,async()=>page([pub,owner]),async params=>{request=params;return page([actual,fee]);}];
 const r=await searchUnifiedOutings({date:"2027-01-01",location_id:"10",category_id:"55",min_price:"2",bookable_only:true},...args);
 assert.deepEqual(r.data.map(x=>x.kind),["booking"]);
 assert.equal(request.date,"2027-01-01");assert.equal(request.location_id,"10");assert.equal(request.category_id,"55");
 assert.equal(request.bookable_only,undefined);
 assert.equal(activityPath(r.data[0],"2027-01-01"),"/experiences/1?date=2027-01-01");
});
test("29 directory records stay hidden when no operators publish bookable services",async()=>{
 const list=Array.from({length:29},(_,i)=>({...pub,id:i+1}));
 const run=p=>searchUnifiedOutings({page:p,per_page:6},null,async()=>page(list),async()=>page([fee,fake]));
 const r=await run(1);assert.equal(r.total,0);assert.equal(r.last_page,1);assert.equal(r.data.length,0);
 const last=await run(5);assert.equal(last.data.length,0);
 const only=await searchUnifiedOutings({bookable_only:true},null,async()=>page(list),async()=>page([fee,fake]));assert.equal(only.total,0);
});
test("direct detail rejects informational and unverified services, keeps geographic hierarchy",()=>{
 assert.equal(outingLocation(pub,[{id:10,parent_id:22,name_en:"Petra"},{id:22,name_en:"Ma'an"}]),"Petra, Ma'an");
 assert.equal(isBookableDetail({...fake,business:pub}),false);
 assert.equal(isBookableDetail({...actual,business:{...owner,verification_status:"pending"}}),false);
 assert.equal(isBookableDetail({...actual,business:{...owner,verification_status:"approved"}}),true);
 assert.equal(isBookableDetail({...actual,is_bookable:false,business:{...owner,verification_status:"approved"}}),false);
});
test("pagination counts only bookable services, and sponsored provider link restricts to its own posts",async()=>{
 const list=Array.from({length:13},(_,i)=>({...actual,id:i+10}));
 const fetchB=async()=>page([pub,owner]); const fetchS=async()=>page([...list,fee,fake]);
 const second=await searchUnifiedOutings({page:2,per_page:6},null,fetchB,fetchS);
 assert.equal(second.total,13);assert.equal(second.last_page,3);assert.equal(second.data.length,6);
 assert.equal((await searchUnifiedOutings({business_id:"999"},null,fetchB,fetchS)).total,0);
 assert.equal((await searchUnifiedOutings({business_id:"2"},null,fetchB,fetchS)).total,13);
});
