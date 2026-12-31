export function plannerDate(offset,now) {
    const day=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Amman"}).format(now);
    return new Date(Date.parse(day+"T00:00Z")+offset*86400000).toISOString().slice(0,10);
}
export function remaining(plan){
    if(plan.budget==null)return null;
    return (Math.round(Number(plan.budget)*1000)-Math.round(Number(plan.estimated_total)*1000))/1000;
}
export function makePlan(v,challenge,language,now){
    const participants_count=Number(v.people);
    const starts_at=v.day+"T"+v.start+":00+03:00",ends_at=v.day+"T"+v.end+":00+03:00";
    if(!(Date.parse(starts_at)>now && Date.parse(ends_at)>Date.parse(starts_at) && Date.parse(starts_at)<=now+90*86400000))return null;
    if(!v.prompt.trim()||!v.location||!Number.isInteger(participants_count)||participants_count<1||participants_count>50)return null;
    if((challenge&&v.budget==="")||(v.budget!==""&&!/^\d{1,9}(\.\d{1,3})?$/.test(v.budget)))return null;
    return {starts_at,ends_at,participants_count,language,location_id:Number(v.location),category_id:Number(v.category)||null,
        transportation:v.transport||null,prompt:v.prompt.trim(),budget:v.budget||null,plan_type:challenge?"budget_challenge":"real_time_trip_planner"};
}
