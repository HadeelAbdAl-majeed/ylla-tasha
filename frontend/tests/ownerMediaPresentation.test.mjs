import test from "node:test";
import assert from "node:assert/strict";
import {validateMediaFile, validateMediaDimensions, filterGallery, canSetPrimary, galleryScopeValid, maxMediaSize} from "../src/utils/ownerMediaRules.js";
import {mediaText, mediaName} from "../src/utils/ownerMediaPresentation.js";

test("Image preflight rejects invalid files and accepts the exact size limit", () => {
    for (const name of ["png", ".png", "photo.jpg.exe", "photo.svg"]) {
        assert.notEqual(validateMediaFile({name,size:100}), "");
    }
    for (const size of [0, -1, NaN, Infinity, maxMediaSize+1]) {
        assert.notEqual(validateMediaFile({name:"photo.jpg",size}), "");
    }
    assert.equal(validateMediaFile({name:"photo.WEBP",size:maxMediaSize}), "");
    assert.notEqual(validateMediaFile(null), "");
});

test("Image dimension bounds match backend", () => {
    assert.equal(validateMediaDimensions(4096,4096), "");
    assert.equal(validateMediaDimensions(1,1), "");
    for (const [w,h] of [[4097,1],[1,4097],[0,1],[1,NaN],[1.5,1]]) {
        assert.notEqual(validateMediaDimensions(w,h), "");
    }
});

test("Gallery filter respects media type and bilingual text, preserving primary order", () => {
    const records = [
        {id:1,media_type:"image",alt_text_ar:"مقهى",alt_text_en:"Cafe",sort_order:0,is_primary:false},
        {id:2,media_type:"image",alt_text_ar:"مقهى",alt_text_en:"Cafe patio",sort_order:10,is_primary:true},
        {id:3,media_type:"video",alt_text_en:"Cafe",sort_order:0,is_primary:false}
    ];
    assert.deepEqual(filterGallery(records,"image"," مقهى ").map(x=>x.id),[2,1]);
    assert.deepEqual(filterGallery(records,"video","CAFE").map(x=>x.id),[3]);
    assert.deepEqual(filterGallery(records,"","2").map(x=>x.id),[2]);
    assert.deepEqual(filterGallery(records,"","unknown"),[]);
    assert.equal(records[0].id,1);
});

test("Only non-primary images can be promoted", () => {
    assert.equal(canSetPrimary({media_type:"image",is_primary:false}),true);
    assert.equal(canSetPrimary({media_type:"image",is_primary:true}),false);
    assert.equal(canSetPrimary({media_type:"video",is_primary:false}),false);
    assert.equal(canSetPrimary(null),false);
});

test("Gallery scope must be an available business and selected service", () => {
    assert.equal(galleryScopeValid({id:1},"",[]),true);
    assert.equal(galleryScopeValid({id:1},"2",[{id:2}]),true);
    assert.equal(galleryScopeValid({id:1},"3",[{id:2}]),false);
    assert.equal(galleryScopeValid(null,"",[]),false);
});

test("Bilingual UI and localized alternative text fallback", () => {
    assert.equal(mediaText(true,"Upload Image"),"رفع صورة");
    assert.equal(mediaText(false,"Upload Image"),"Upload Image");
    assert.equal(mediaText(true,"Unknown message"),"Unknown message");
    assert.equal(mediaName("Cafe","مقهى",true),"مقهى");
    assert.equal(mediaName("Cafe","",true),"Cafe");
    assert.equal(mediaName("","مقهى",false),"مقهى");
});
