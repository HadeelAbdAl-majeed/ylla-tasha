import test from "node:test";
import assert from "node:assert/strict";
import {toApiDate, offerWindow, filterOfferWindows, offerActivationBlock, offerPriceExample, makeOfferForm} from "../src/utils/ownerOfferRules.js";
import {offerText, offerName} from "../src/utils/ownerOfferPresentation.js";

const now = Date.parse("2027-01-01T00:00:00Z");
const business = {id:1,status:"active",verification_status:"approved"};
const service = {id:2,price:"50.000",status:"active",is_bookable:true,payment_type:"full_payment"};
const form = {...makeOfferForm(),service_id:"2",title_en:"Offer",discount_value:"10",starts_at:"2027-01-01T03:00",ends_at:"2027-01-02T03:00"};

test("Jordan date conversion handles calendar boundaries without normalization", () => {
    assert.equal(toApiDate("2027-01-01T00:00"), "2026-12-31T21:00:00.000Z");
    assert.equal(toApiDate("2028-02-29T12:30:45"),"2028-02-29T09:30:45.000Z");
    for (const value of ["2027-02-29T10:00","2027-04-31T10:00","2027-01-01T24:00","2027-01-01T12:00Z","2027-01-01","",null]) assert.equal(toApiDate(value),null);
});

test("Validity uses the inclusive start and exclusive end boundary, not stored active alone", () => {
    const item = {status:"active",starts_at:"2027-01-01T00:00:00Z",ends_at:"2027-01-02T00:00:00Z"};
    assert.equal(offerWindow(item,now-1),"scheduled");
    assert.equal(offerWindow(item,now),"within_dates");
    assert.equal(offerWindow(item,Date.parse(item.ends_at)-1),"within_dates");
    assert.equal(offerWindow(item,Date.parse(item.ends_at)),"expired");
    assert.equal(offerWindow({...item,status:"draft"},now),"not_active");
    assert.equal(offerWindow({...item,status:"inactive"},now),"not_active");
    assert.equal(offerWindow({...item,ends_at:"invalid"},now),"invalid_dates");
    assert.equal(offerWindow({...item,ends_at:item.starts_at},now),"invalid_dates");
    assert.equal(offerWindow(item,NaN),"invalid_dates");
});

test("Validity filter does not change stored records", () => {
    const records = [
        {id:1,status:"active",starts_at:"2026-12-01T00:00:00Z",ends_at:"2027-01-01T00:00:00Z"},
        {id:2,status:"active",starts_at:"2027-02-01T00:00:00Z",ends_at:"2027-03-01T00:00:00Z"},
        {id:3,status:"draft",starts_at:"2026-12-01T00:00:00Z",ends_at:"2027-02-01T00:00:00Z"}
    ];
    assert.deepEqual(filterOfferWindows(records,"scheduled",now).map(x=>x.id),[2]);
    assert.deepEqual(filterOfferWindows(records,"expired",now).map(x=>x.id),[1]);
    assert.equal(filterOfferWindows(records,"",now).length,3);
    assert.equal(records[0].status,"active");
});

test("Activation hints distinguish verification, missing service, free services and expired dates", () => {
    assert.equal(offerActivationBlock(form,business,[service],now),"");
    assert.equal(offerActivationBlock({...form,service_id:""},business,[],now),"");
    assert.notEqual(offerActivationBlock(form,{...business,verification_status:"pending"},[service],now),"");
    assert.notEqual(offerActivationBlock(form,{...business,status:"suspended"},[service],now),"");
    assert.notEqual(offerActivationBlock(form,business,[],now),"");
    assert.notEqual(offerActivationBlock(form,business,[{...service,is_bookable:false}],now),"");
    assert.notEqual(offerActivationBlock(form,business,[{...service,payment_type:"free_reservation"}],now),"");
    assert.notEqual(offerActivationBlock(form,business,[{...service,status:"inactive"}],now),"");
    assert.notEqual(offerActivationBlock({...form,ends_at:"2027-01-01T03:00"},business,[service],now),"");
});

test("Price examples are calculated per unit in JOD, with invalid or business-wide amounts hidden", () => {
    assert.deepEqual(offerPriceExample(form,[service]),{before:50,after:45});
    assert.deepEqual(offerPriceExample({...form,discount_type:"fixed_amount",discount_value:"12.345"},[service]),{before:50,after:37.655});
    assert.deepEqual(offerPriceExample({...form,discount_value:"100"},[service]),{before:50,after:0});
    for (const changes of [{service_id:""},{discount_value:"101"},{discount_type:"fixed_amount",discount_value:"50"},{discount_value:"0"},{discount_value:"1.1234"}]) assert.equal(offerPriceExample({...form,...changes},[service]),null);
    assert.equal(offerPriceExample(form,[{...service,price:"0"}]),null);
});

test("Bilingual status and titles preserve fallback", () => {
    assert.equal(offerText(true,"Scheduled"),"مجدول");
    assert.equal(offerText(false,"Scheduled"),"Scheduled");
    assert.equal(offerText(true,"Unknown"),"Unknown");
    assert.equal(offerName("Cafe","مقهى",true),"مقهى");
    assert.equal(offerName("Cafe","",true),"Cafe");
});
