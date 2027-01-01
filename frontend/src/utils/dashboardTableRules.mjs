// Keep row identifiers and secondary fields available in the details view,
// rather than dropping them from the application or changing the API.
const identifiers = /(?:^|\s)id$|^booking number$|^booking id$|^refund id$|^payment id$|^رقم(?:\s|$)|^معرّ?ف|^المعرّ?ف|^الرقم(?:\s|$)/i;
const actions = /^(actions?|الإجراءات|إجراءات|الإجراء|إجراء)$/i;
const alternateLanguage = /^(arabic name|english name|الاسم بالعربية|الاسم بالإنجليزية)$/i;
const primary = /^(user|customer|payer|applicant|business|service|offer|advertisement|plan|category|location|status|amount|total amount|price(?: \(jod\))?|rating|verification status|scheduled at|المستخدم|العميل|مقدم الطلب|المنشأة|الخدمة|العرض|الإعلان|الخطة|التصنيف|الموقع|الحالة|المبلغ|السعر|التقييم|حالة التحقق|الموعد)$/i;
export function dashboardColumns(labels, preferred) {
    const action = labels.findIndex(label => actions.test(label));
    const available = labels.map((label,index)=>({label,index}))
        .filter(({label,index})=>index!==action&&!identifiers.test(label)&&!alternateLanguage.test(label));
    const main = preferred
        ? preferred.filter(index=>available.some(item=>item.index===index))
        : [...available].sort((a,b)=>Number(primary.test(b.label))-Number(primary.test(a.label))||a.index-b.index).slice(0,5).map(x=>x.index);
    const visible = (main.length ? main : available.slice(0,4).map(x=>x.index)).sort((a,b)=>a-b);
    return {visible,action,hidden:labels.map((_,index)=>index).filter(index=>index!==action&&!visible.includes(index))};
}
