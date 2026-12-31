import api from "./api";
import { parseTripPage, tripId, tripPage, validTrip } from "../utils/tripRules.mjs";
function idPath(id) { if(!tripId(id)) throw new Error("Invalid outing ID"); return String(Number(id)); }
export async function loadTrips(kind, {id,page=1,filters={}}={}, signal) {
    const root="/api/customer/trips";
    const path=kind==="browse"?"/api/discovery/trips":kind==="joined"?"/api/customer/trip-participations":
        kind==="participants"?root+"/"+idPath(id)+"/participants":root;
    const params={page:tripPage(page),...(kind==="browse"?{...filters,per_page:9}: {})};
    const {data}=await api.get(path,{params,signal});
    return parseTripPage(data,kind);
}
export async function loadTrip(id, customer, signal) {
    const {data}=await api.get(`/api/${customer?"customer":"discovery"}/trips/${idPath(id)}`,{signal});
    if(data?.success!==true||!validTrip(data.data)||Number(data.data.id)!==Number(id)) throw new Error("Invalid outing response");
    if(customer && (["is_organizer","can_join","can_save","can_edit","can_decide","can_cancel","can_complete","can_withdraw"].some(k=>typeof data.data[k]!=="boolean"))) throw new Error("Invalid permissions");
    return data.data;
}
export async function mutateTrip(action,id,payload={},participantId) {
    const base="/api/customer/trips";
    const url=action==="create"?base:base+"/"+idPath(id);
    const allowed=["create","edit","join","withdraw","cancel","complete","decide"];
    if(!allowed.includes(action)) throw new Error("Invalid action");
    await api.get("/sanctum/csrf-cookie");
    const response=action==="create"?await api.post(url,payload):action==="edit"?await api.put(url,payload):
        action==="join"?await api.post(url+"/join",payload):
        action==="decide"?await api.patch(url+"/participants/"+idPath(participantId),payload):await api.patch(url+"/"+action);
    if(response.data?.success!==true) throw new Error("Invalid operation result");
    return response.data.data;
}
