import test from "node:test";
import assert from "node:assert/strict";
import {plannerProblem} from "./plannerProblem.mjs";
test("no match reasons are distinct in both languages",()=>{
    for(const ar of [true,false]){
        const messages=["catalog","window","eligibility","budget"].map(reason=>plannerProblem({reason},ar));
        assert.equal(new Set(messages).size,4);
        assert.ok(messages.every(m=>/[ء-ي]/.test(m)===ar));
    }
});
test("validation failures do not imply a lack of slots or expose server messages",()=>{
    assert.match(plannerProblem({errors:{budget:[]}},false),/decimal/);
    assert.match(plannerProblem({errors:{starts_at:[]}},false),/future/);
    assert.doesNotMatch(plannerProblem({message:"internal"},false),/internal|slots|budget/);
});
