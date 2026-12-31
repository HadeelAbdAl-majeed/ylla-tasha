const id=x=>/^[1-9]\d*$/.test(String(x))&&Number.isSafeInteger(Number(x));
export function offerSuffix(params){
    const offer=params.get("offer"),min=params.get("min")??"1";
    return id(offer)&&id(min)&&Number(min)<=1000?"&offer="+offer+"&min="+min:"";
}
export function offerQuery(params){
    const query=new URLSearchParams({view:"cards",per_page:"12"});
    for(const key of ["offer_id","category_id","location_id","page"])if(id(params.get(key)))query.set(key,params.get(key));
    const q=params.get("q")?.trim().slice(0,100);
    if(q)query.set("q",q);
    if(params.get("sort")==="price_asc")query.set("sort","price_asc");
    if(params.get("sort")==="discount")query.set("rank","discount");
    return query.toString();
}
export function visibleDeal(d,now){
    return id(d?.experience?.id)&&id(d?.id)&&Date.parse(d.ends_at)>now&&Number(d.original_fils)>Number(d.final_fils)&&Number(d.final_fils)>=0;
}
