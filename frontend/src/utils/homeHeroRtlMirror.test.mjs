import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const css=readFileSync(new URL("../styles/public/pages/home-theme.css",import.meta.url),"utf8");
const scope=css.split("/* YLLA_HOME_HERO_RTL_MIRROR_V1").at(-1);
test("homepage flips only its hero photo when Arabic is selected",()=>{
    assert.match(scope,/\.yt-public\.yt-home-immersive\[dir="rtl"\] \.yt-home-theme \.yt-new-hero::before\s*\{\s*transform: scaleX\(-1\)/);
    assert.match(scope,/\.yt-new-hero::before\s*\{[^}]*hero-salt-friends\.webp[^}]*transform: none/);
    assert.match(scope,/\.yt-new-hero::after\s*\{[^}]*linear-gradient\(90deg/);
    assert.match(scope,/\[dir="rtl"\].*::after\s*\{[^}]*linear-gradient\(270deg/);
    assert.match(scope,/@media \(max-width: 680px\)[\s\S]*background-position: 70% 42%/);
});
