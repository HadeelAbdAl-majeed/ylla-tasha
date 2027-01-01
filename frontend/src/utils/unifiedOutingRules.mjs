import { parseExploreResult } from "./exploreSearchRules.mjs";

const truth = value => value === true || value === 1 || value === "1";
const key = value => String(value ?? "");
// The discovery API only returns active commercial providers with approved verification
// and approved active owner accounts. Public directory records are never booking providers.
export function canReserveService(service, provider) {
    return truth(service?.is_bookable) && provider?.type === "commercial" &&
        key(service?.business_id ?? service?.business?.id) === key(provider?.id);
}
export function activityPath(item, date = "") {
    if (item.kind === "booking") {
        const query = date ? "?" + new URLSearchParams({date}) : "";
        return "/experiences/" + item.id + query;
    }
    return "/explore";
}
async function fetchAll(fetcher, params, signal) {
    const rows = [];
    for (let page = 1; page <= 10000; page++) {
        if (signal?.aborted) throw new Error("Search cancelled.");
        const response = parseExploreResult(await fetcher({...params, page, per_page:50}, signal));
        rows.push(...response.items);
        if (page >= response.lastPage) return rows;
    }
    throw new Error("Search result limit exceeded.");
}
const unique = (rows, getKey) => [...new Map(rows.map(row=>[getKey(row),row])).values()];
export async function searchUnifiedOutings(params, signal, fetchBusinesses, fetchServices) {
    const {page=1, per_page=6, sort="latest", date, bookable_only: _legacy, ...filters} = params;
    const providerQuery = filters.location_id ? {location_id:filters.location_id} : {};
    const [providers, services] = await Promise.all([
        fetchAll(fetchBusinesses,providerQuery,signal),
        fetchAll(fetchServices,{...filters,...(date ? {date} : {}),sort},signal)
    ]);
    const providerById = new Map(providers.map(p=>[key(p.id),p]));
    const booking = unique(services,row=>key(row.id)).flatMap(service=>{
        const provider=providerById.get(key(service.business_id ?? service.business?.id));
        if (!canReserveService(service,provider) || (filters.business_id && key(provider.id)!==key(filters.business_id))) return [];
        return [{...service, kind:"booking", business:{...provider,...service.business}, location:provider.location,
            // Only use the service's own photo, or explicitly labelled venue photo.
            primary_media:service.primary_media || provider.primary_media,
            venuePhoto:!service.primary_media && Boolean(provider.primary_media)}];
    });
    const combined=booking;
    if (sort==="name") combined.sort((a,b)=>String(a.name_en ?? a.name_ar ?? "").localeCompare(String(b.name_en ?? b.name_ar ?? "")) || a.id-b.id);
    else if (sort==="price_asc" || sort==="price_desc") {
        const direction=sort==="price_asc"?1:-1;
        combined.sort((a,b)=>direction*(Number(a.available_from_price??a.price)-Number(b.available_from_price??b.price))||a.id-b.id);
    }
    else combined.sort((a,b)=>Number(b.kind==="booking")-Number(a.kind==="booking") || Number(b.id)-Number(a.id));
    const n=Math.max(1,Number(page)||1), size=Math.max(1,Math.min(50,Number(per_page)||6));
    return {data:combined.slice((n-1)*size,n*size), total:combined.length,
        current_page:n, last_page:Math.max(1,Math.ceil(combined.length/size))};
}
export function outingLocation(item, locations=[], language="en") {
    const ar=language==="ar";
    const name=location=>ar ? location?.name_ar || location?.name_en : location?.name_en || location?.name_ar;
    const byId=new Map(locations.map(location=>[key(location.id),location]));
    const location=item.location ?? item.business?.location;
    const area=byId.get(key(item.location_id ?? item.business?.location_id ?? location?.id)) ?? location;
    const parent=byId.get(key(area?.parent_id));
    return [name(area),name(parent)!==name(area)?name(parent):""].filter(Boolean).join(ar?"، ":", ");
}
// Detail endpoint includes the provider's type and verification status; never expose public admission rows.
export function isBookableDetail(service) {
    return canReserveService(service,service?.business) && service.business.verification_status === "approved";
}
