import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles/design-system/tokens.css", import.meta.url), "utf8");
const components = readFileSync(new URL("../styles/design-system/components.css", import.meta.url), "utf8");
const tokens = Object.fromEntries([...css.matchAll(/(--yt-ds-[\w-]+):\s*(#[\da-f]{6})\s*;/gi)].map(([, key, value]) => [key, value]));
const get = key => tokens[`--yt-ds-${key}`];
function luminance(hex) {
    return [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4).reduce((s,c,i) => s+c*[.2126,.7152,.0722][i],0);
}
function contrast(a,b) {
    const values = [luminance(get(a)),luminance(get(b))].sort((x,y)=>y-x);
    return (values[0]+.05)/(values[1]+.05);
}
test("approved palette remains exact", () => {
    assert.equal(get("deep"),"#0b392d");
    assert.equal(get("primary"),"#176b3a");
    assert.equal(get("accent"),"#f4c344");
    assert.equal(get("canvas"),"#f9f8f3");
    assert.equal(get("soft"),"#e9f1e7");
    assert.equal(get("surface"),"#ffffff");
});
test("text and status pairs meet 4.5:1 contrast", () => {
    for (const [a,b] of [["deep","surface"],["primary","surface"],["deep","accent"],["ink","canvas"],["muted","surface"],["muted","neutral-bg"],["success","soft"],["warning","warning-bg"],["danger","danger-bg"],["danger","surface"]]) assert.ok(contrast(a,b)>=4.5,`${a}/${b}: ${contrast(a,b)}`);
});
test("control border and keyboard focus are distinguishable against white", () => {
    assert.ok(contrast("control-border","surface")>=3);
    assert.ok(contrast("primary","surface")>=3);
    assert.match(components,/\.yt-ds-button:focus-visible/);
    assert.match(components,/\.yt-ds-input:focus-visible/);
});
test("48px control target and opt-in CSS", () => {
    assert.match(css,/--yt-ds-control-height:\s*48px/);
    assert.doesNotMatch(components,/(?:^|\n)\s*(?:body|html|button|input|h1)\s*\{/);
});
