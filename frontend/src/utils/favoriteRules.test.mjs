import test from "node:test";
import assert from "node:assert/strict";
import { favoriteIds, favoriteKey, favoriteType, favoritePage, favoritePath, parseFavoriteList, parseFavoriteStatus } from "./favoriteRules.mjs";
import { safeCustomerReturn } from "./customerAuthRules.mjs";
test("filters and URLs only allow supported types and positive safe pages", () => {
    assert.equal(favoritePath("service", 2), "/account/saved?type=service&page=2");
    assert.equal(favoritePath("admin", -2), "/account/saved");
    assert.equal(favoriteType("trip"), "trip");
    assert.equal(favoritePage("10001"), 1);
    assert.equal(favoriteKey("service", "007"), "service:7");
    for (const id of [0,-1,"1/2","0x12",Infinity,"9007199254740992"]) assert.equal(favoriteKey("service",id),null);
    assert.equal(favoriteKey("user",1),null);
});
test("batched membership normalizes IDs and rejects unrelated server results", () => {
    assert.deepEqual(favoriteIds([3,"2",2,0,1,-1,"bad"]),[1,2,3]);
    assert.equal(favoriteIds(Array.from({length:70},(_,i)=>i+1)).length,50);
    assert.deepEqual(parseFavoriteStatus({saved_ids:[3,"2"]},[1,2,3]),[2,3]);
    assert.throws(()=>parseFavoriteStatus({saved_ids:[4]},[1,2,3]));
    assert.throws(()=>parseFavoriteStatus({saved_ids:null},[1]));
});
test("list supports unavailable targets and refuses invalid response shape", () => {
    const item={id:1,favoritable_type:"service",favoritable_id:8,target:null};
    const response={success:true,data:{data:[item],current_page:1,last_page:1,total:1}};
    assert.deepEqual(parseFavoriteList(response),{items:[item],page:1,lastPage:1,total:1});
    assert.throws(()=>parseFavoriteList({...response,data:{...response.data,data:[{...item,target:{id:9}}]}}));
    assert.throws(()=>parseFavoriteList({...response,data:{...response.data,total:-1}}));
    assert.throws(()=>parseFavoriteList({success:false}));
});
test("saved item login returns allow only the real customer route",()=>{
    assert.equal(safeCustomerReturn("/account/saved?type=business"),"/account/saved?type=business");
    assert.equal(safeCustomerReturn("/account/saved/../../admin"),"/explore");
    assert.equal(safeCustomerReturn("//example.com/account/saved"),"/explore");
});
