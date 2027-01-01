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
    const travel = v.travel ?? "";
    if (travel !== "" && !/^\d{1,9}(\.\d{1,3})?$/.test(String(travel))) return null;
    if (v.budget !== "" && !budgetPreview(v.budget, v.people, travel)) return null;
    return {starts_at,ends_at,participants_count,language,location_id:Number(v.location),category_id:Number(v.category)||null,
        ...(travel !== "" ? {transport_budget:travel} : {}),
        transportation:v.transport||null,prompt:v.prompt.trim(),budget:v.budget||null,plan_type:challenge?"budget_challenge":"real_time_trip_planner"};
}

// All budget calculations use integer fils (1 JOD = 1000 fils).
export function budgetPreview(budget, people, travel = "") {
    const valid = value => /^\d{1,9}(\.\d{1,3})?$/.test(String(value));
    if (!valid(budget) || (travel !== "" && !valid(travel))) return null;
    const groupFils = Math.round(Number(budget) * 1000);
    const travelFils = travel === "" ? 0 : Math.round(Number(travel) * 1000);
    if (travelFils > groupFils) return null;
    const count = Number(people);
    return {
        groupFils, travelFils, activityFils: groupFils - travelFils,
        perPerson: Number.isInteger(count) && count >= 1 && count <= 50 ? groupFils / count / 1000 : null,
    };
}

export function planBreakdown(plan) {
    const total = Math.round(Number(plan.estimated_total) * 1000);
    const travel = plan.preferences_snapshot?.transport_budget_fils;
    const known = plan.preferences_snapshot?.transport_estimate_provided === true &&
        Number.isSafeInteger(travel) && travel >= 0 && travel <= total;
    const travelFils = known ? travel : 0;
    const budget = plan.budget == null ? null : Math.round(Number(plan.budget) * 1000);
    return { total: total / 1000, activities: (total - travelFils) / 1000,
        travel: known ? travelFils / 1000 : null, balance: budget === null ? null : (budget-total)/1000,
        percent: budget === null ? null : budget === 0 ? (total === 0 ? 0 : 100) : Math.max(0, Math.min(100,total/budget*100)) };
}
