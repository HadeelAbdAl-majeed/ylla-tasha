import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { publicNavigation, publicLinkState, groupPortalMenu, portalLinkActive } from "./navigationRules.mjs";

const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
function menuFrom(source, portal) {
    return [...source.matchAll(/path:\s*["'](\/[^"']+)["']/g)].map(match => ({ path: match[1] })).filter(item => item.path.startsWith(`/${portal}/`));
}
test("public labels differ across languages but use the same real targets", () => {
    const en = publicNavigation("en"), ar = publicNavigation("ar");
    assert.deepEqual(en.map(x => x.to), ar.map(x => x.to));
    assert.deepEqual(en.map(x => x.to), ["/", "/explore", "/destinations", "/go-with-me", "/outings", "/planner"]);
    assert.ok(en.every((x,i) => x.label !== ar[i].label));
    assert.equal(en.find(x => x.key === "trips").label, "Tasha");
    assert.equal(ar.find(x => x.key === "trips").label, "طشة");
});
test("active navigation tracks the path and fragment without claiming detail pages as explore", () => {
    assert.deepEqual(publicLinkState("/explore","/explore"),{active:true,current:"page"});
    assert.deepEqual(publicLinkState("/explore","/experiences/12"),{active:true,current:undefined});
    assert.deepEqual(publicLinkState("/explore","/places/12"),{active:true,current:undefined});
    assert.deepEqual(publicLinkState("/explore","/activities/12"),{active:true,current:undefined});
    assert.equal(publicLinkState("/explore","/destinations").active,false);
    assert.deepEqual(publicLinkState("/#group-trips","/","#group-trips"),{active:true,current:"location"});
    assert.equal(publicLinkState("/#group-trips","/explore","#group-trips").active,false);
    assert.equal(publicLinkState("/outings","/outings/5").active,true);
    assert.equal(portalLinkActive("/admin/dashboard","/admin"),true);
    assert.equal(portalLinkActive("/owner/bookings","/owner/services"),false);
});
for (const [portal,file,count] of [["admin","../components/dashboard/DashboardSidebar.jsx",24],["owner","../layouts/OwnerLayout.jsx",14]]) {
    test(`${portal}: all ${count} current modules are retained exactly once`, () => {
        const menu = menuFrom(read(file),portal);
        assert.equal(menu.length,count);
        const grouped = groupPortalMenu(portal,menu);
        assert.deepEqual(grouped.flatMap(g => g.items).map(i => i.path).sort(),menu.map(i => i.path).sort());
        assert.ok(grouped.every(g=>g.key!=="other"));
    });
}
test("new portal modules stay accessible through Other group", () => {
    assert.deepEqual(groupPortalMenu("owner",[{path:"/owner/future"}]),[{key:"other",title:"Other",items:[{path:"/owner/future"}]}]);
});
