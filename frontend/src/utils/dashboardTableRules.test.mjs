import test from "node:test";
import assert from "node:assert/strict";
import { dashboardColumns } from "./dashboardTableRules.mjs";
import { dashboardText } from "./dashboardText.mjs";

test("compact users table keeps role and statuses; IDs and phone remain in details",()=>{
    const data=dashboardColumns(["ID","User","Phone","Role","Owner Status","Status","Joined","Actions"],[1,3,4,5]);
    assert.deepEqual(data,{visible:[1,3,4,5],action:7,hidden:[0,2,6]});
});
test("Arabic table uses same main fields, omits IDs and retains details",()=>{
    const data=dashboardColumns(["الرقم","المستخدم","الهاتف","الدور","حالة المالك","الحالة","تاريخ الانضمام","الإجراءات"],[1,3,4,5]);
    assert.deepEqual(data,{visible:[1,3,4,5],action:7,hidden:[0,2,6]});
});
test("dynamic tables keep at most five main fields and preserve the rest",()=>{
    const labels=["Booking ID","Customer","Service","Amount","Date","Status","Quantity","Actions"];
    const data=dashboardColumns(labels);
    assert.ok(data.visible.length<=5);
    assert.ok(data.hidden.includes(0));
    assert.equal(data.action,7);
    assert.deepEqual([...data.visible,...data.hidden,data.action].sort((a,b)=>a-b),labels.map((_,i)=>i));
});
test("summary tables without actions can open details without exposing raw IDs",()=>{
    const data=dashboardColumns(["ID","Business","Amount","Status"]);
    assert.deepEqual(data,{visible:[1,2,3],action:-1,hidden:[0]});
});
test("labels switch without mixing UI languages, raw unknown data is retained",()=>{
    assert.equal(dashboardText("en","Save Changes"),"Save Changes");
    assert.equal(dashboardText("ar","Save Changes"),"حفظ التغييرات");
    assert.equal(dashboardText("ar","Business"),"المنشأة");
    assert.equal(dashboardText("ar","Service"),"الخدمة");
    assert.equal(dashboardText("ar","Example customer"),"Example customer");
});
