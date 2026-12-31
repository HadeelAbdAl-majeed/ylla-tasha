import test from "node:test";
import assert from "node:assert/strict";
import {supportContent} from "./supportContent.mjs";
test("support pages have bilingual content and internal actions",()=>{
 assert.deepEqual(Object.keys(supportContent),["help","contact","privacy","terms","cancellation"]);
 for(const page of Object.values(supportContent)){
  assert.ok(page.slice(0,4).every(Boolean));
  for(const item of page[4]){assert.ok(item.slice(0,4).every(Boolean));if(item[4]){assert.match(item[4],/^\/(?!\/)/);assert.ok(item[5]&&item[6]);}}
 }
});
