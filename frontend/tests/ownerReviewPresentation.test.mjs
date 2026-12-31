import test from "node:test";
import assert from "node:assert/strict";
import {reviewScope,ratingBreakdown,orderReviews,replyLength,reviewExcerpt,validateReply,formatReviewDate,filterReviews} from "../src/utils/ownerReviewRules.js";
import {reviewText,reviewName} from "../src/utils/ownerReviewPresentation.js";

const records = [
    {id:1,business_id:10,status:"published",rating:5,owner_reply:"Thanks",comment:"Great"},
    {id:2,business_id:20,status:"published",rating:1,owner_reply:null,comment:"Not good"},
    {id:3,business_id:10,status:"published",rating:3,owner_reply:null,comment:"Okay"},
    {id:4,business_id:10,status:"hidden",rating:1,owner_reply:null},
    {id:5,business_id:10,status:"removed",rating:2,owner_reply:null}
];

test("Published review scope cannot include hidden or removed records",()=>{
    assert.deepEqual(reviewScope(records,"10").map(x=>x.id),[1,3]);
    assert.deepEqual(reviewScope(records,"").map(x=>x.id),[1,2,3]);
    assert.deepEqual(reviewScope(records,"99"),[]);
});

test("Distribution and response coverage match chosen business, not search filter",()=>{
    const scoped=reviewScope(records,"10");
    const distribution=ratingBreakdown(scoped);
    assert.equal(distribution.total,2);
    assert.equal(distribution.replyRate,50);
    assert.deepEqual(distribution.rows.map(x=>x.rating),[5,4,3,2,1]);
    assert.deepEqual(distribution.rows.map(x=>x.count),[1,0,1,0,0]);
    assert.deepEqual(distribution.rows.map(x=>x.percent),[50,0,50,0,0]);
    assert.equal(filterReviews(scoped,{search:"Great"}).length,1);
    assert.equal(distribution.total,2);
});

test("Empty and invalid rating records never fabricate ratings or reply percentage",()=>{
    assert.equal(ratingBreakdown([]).replyRate,null);
    assert.equal(ratingBreakdown([]).total,0);
    assert.equal(ratingBreakdown([{rating:0},{rating:null},{rating:10}]).total,0);
    assert.equal(ratingBreakdown([{rating:"5",owner_reply:"yes"}]).replyRate,100);
});

test("Inbox sorting is stable, newest, lowest, and unanswered first without changing source",()=>{
    const scoped=reviewScope(records,"");
    assert.deepEqual(orderReviews(scoped,"newest").map(x=>x.id),[3,2,1]);
    assert.deepEqual(orderReviews(scoped,"lowest").map(x=>x.id),[2,3,1]);
    assert.deepEqual(orderReviews(scoped,"unanswered_first").map(x=>x.id),[3,2,1]);
    assert.deepEqual(scoped.map(x=>x.id),[1,2,3]);
});

test("Reply length counts Unicode code points like the validation contract",()=>{
    assert.equal(replyLength("  شكرا  "),4);
    assert.equal(replyLength("😀".repeat(3000)),3000);
    assert.equal(validateReply("😀".repeat(3000)),"");
    assert.notEqual(validateReply("😀".repeat(3001)),"");
    assert.equal(replyLength(null),0);
});

test("Excerpts do not split Unicode characters and retain full short comments",()=>{
    assert.equal(reviewExcerpt("مرحبا",10),"مرحبا");
    assert.equal(reviewExcerpt("😀😀😀",2),"😀😀…");
    assert.equal(reviewExcerpt(null),"");
});

test("Arabic text and Jordan dates are localized without losing fallback names",()=>{
    assert.equal(reviewText(true,"Reply"),"رد");
    assert.equal(reviewText(false,"Reply"),"Reply");
    assert.equal(reviewName({name_en:"Cafe",name_ar:"مقهى"},true),"مقهى");
    assert.equal(reviewName({name_en:"Cafe"},true),"Cafe");
    assert.equal(reviewName(null,false),"");
    const value="2027-01-01T22:30:00Z";
    assert.equal(formatReviewDate(value,true),new Intl.DateTimeFormat("ar-JO",{timeZone:"Asia/Amman",dateStyle:"medium",timeStyle:"short"}).format(new Date(value)));
    assert.equal(formatReviewDate("bad",true),"-");
});
