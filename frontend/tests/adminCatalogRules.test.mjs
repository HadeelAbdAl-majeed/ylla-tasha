import test from "node:test";
import assert from "node:assert/strict";
import { catalogPageSize, catalogDeleteReason, validCatalogCoordinates, catalogText, catalogName } from "../src/utils/adminCatalogRules.mjs";
test("catalog page sizes are bounded",()=>{ assert.equal(catalogPageSize("25"),25); assert.equal(catalogPageSize(500),10); });
test("deletion blocked on links or unavailable metadata",()=>{
 const category={children_count:0,has_businesses:false,has_services:false,has_trips:false};
 assert.equal(catalogDeleteReason(category,"category"),"");
 assert.equal(catalogDeleteReason({...category,children_count:1},"category"),"linked");
 assert.equal(catalogDeleteReason({...category,has_services:true},"category"),"linked");
 assert.equal(catalogDeleteReason(category,"location"),"unknown");
 assert.equal(catalogDeleteReason({children_count:0,has_businesses:false,has_trips:false,has_ai_plans:true},"location"),"linked");
});
test("coordinates must be a valid pair or both absent",()=>{
 for(const pair of [["",""],[null,null],[0,0],["31.95","35.9"],[-90,180]]) assert.equal(validCatalogCoordinates(...pair),true);
 for(const pair of [["",0],[0,null],[91,0],[0,-181],["bad",0],[false,0]]) assert.equal(validCatalogCoordinates(...pair),false);
});
test("bilingual names fall back to saved values",()=>{
 assert.equal(catalogText("ar","Active"),"نشط");
 assert.equal(catalogName({name_en:"Amman",name_ar:"عمّان"},"ar"),"عمّان");
 assert.equal(catalogName({name_en:"Amman"},"ar"),"Amman");
});
