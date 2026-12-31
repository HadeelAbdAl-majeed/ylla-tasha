export const tripId = value => /^\d+$/.test(String(value ?? "")) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
export const tripPage = value => tripId(value) && Number(value) <= 10000 ? Number(value) : 1;
export const tripTab = value => value === "joined" ? "joined" : "organized";
export const tripMoney = value => /^\d{1,9}(\.\d{1,3})?$/.test(String(value ?? ""));
export const tripStatuses = ["open","full","completed","cancelled"];
export const participantStatuses = ["pending","accepted","rejected","withdrawn"];
export function tripFilter(params) {
    const q = (params.get("q") || "").trim().slice(0,100);
    const location = params.get("location_id");
    const budget = params.get("budget");
    return { q, location_id: tripId(location) ? String(Number(location)) : "", budget: tripMoney(budget) ? budget : "", page: tripPage(params.get("page")) };
}
export function tripSearch(filters) {
    const p=new URLSearchParams();
    if (String(filters.q ?? "").trim()) p.set("q",String(filters.q).trim().slice(0,100));
    if (tripId(filters.location_id)) p.set("location_id",String(Number(filters.location_id)));
    if (tripMoney(filters.budget)) p.set("budget",String(filters.budget));
    if (tripPage(filters.page)>1) p.set("page",String(tripPage(filters.page)));
    return p;
}
export function myTripPath(tab="organized",page=1) {
    const p=new URLSearchParams();
    if (tripTab(tab)==="joined") p.set("tab","joined");
    if (tripPage(page)>1) p.set("page",String(tripPage(page)));
    return "/account/outings"+(p.size?"?"+p:"");
}
export function tripDateInput(value) {
    const d=new Date(value);
    if (!value || !Number.isFinite(d.getTime())) return "";
    const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Amman",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d).map(x=>[x.type,x.value]));
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
export function jordanInstant(value) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(value))) return null;
    const d=new Date(value+":00+03:00");
    return Number.isFinite(d.getTime()) && tripDateInput(d)===value ? d : null;
}
export function tripPayload(form, now) {
    const title=String(form.title??"").trim(), description=String(form.description??"").trim(), point=String(form.meeting_point??"").trim();
    if (!title || title.length>200 || !description || description.length>5000 || !point || point.length>255) throw new Error("text");
    if (!tripId(form.location_id) || (form.category_id && !tripId(form.category_id))) throw new Error("location");
    const start=jordanInstant(form.starts_at),end=jordanInstant(form.ends_at),limit=new Date("2038-01-01T00:00:00+03:00");
    if (!start || !end || start<=now || end<=start || start>=limit || end>=limit) throw new Error("date");
    const max=Number(form.max_participants);
    if (!tripId(form.max_participants) || max>100 || !tripMoney(form.estimated_cost)) throw new Error("amount");
    return {title,description,meeting_point:point,location_id:Number(form.location_id),category_id:form.category_id?Number(form.category_id):null,starts_at:start.toISOString(),ends_at:end.toISOString(),max_participants:max,estimated_cost:String(form.estimated_cost)};
}
export function validTrip(item) {
    return !!item && tripId(item.id) && typeof item.title==="string" && tripStatuses.includes(item.status) &&
        Number.isInteger(Number(item.max_participants)) && Number(item.max_participants)>0 &&
        Number.isInteger(Number(item.remaining_seats)) && Number(item.remaining_seats)>=0 &&
        Number(item.remaining_seats)<=Number(item.max_participants);
}
export function parseTripPage(payload, kind) {
    const p=payload?.data;
    const valid=kind==="joined"?x=>tripId(x?.id)&&participantStatuses.includes(x.status)&&(x.trip===null||validTrip(x.trip)):
        kind==="participants"?x=>tripId(x?.id)&&participantStatuses.includes(x.status):validTrip;
    if(payload?.success!==true||!p||!Array.isArray(p.data)||!p.data.every(valid)||!Number.isSafeInteger(p.total)||p.total<0||!Number.isSafeInteger(p.last_page)||p.last_page<1||!Number.isSafeInteger(p.current_page)||p.current_page<1) throw new Error("Invalid outings response");
    return {items:p.data,total:p.total,page:p.current_page,lastPage:p.last_page};
}
