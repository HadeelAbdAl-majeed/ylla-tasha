export function plannerProblem(issue,ar){
    const text=(en,arabic)=>ar?arabic:en;
    switch(issue?.reason){
        case "catalog":return text("No eligible per-person activities here. Try another area or category.","ما لقينا أنشطة مؤهلة بسعر للشخص هون. جرّب منطقة أو تصنيف ثاني.");
        case "window":return text("No available slots found within these hours. Try a wider time range or a different day.","ما لقينا مواعيد متاحة ضمن هالفترة. وسّع الوقت أو جرّب يوم ثاني.");
        case "eligibility":return text("The listed times did not meet group capacity, advance notice or pricing rules. Try a later day or another activity.","المواعيد ما ناسبت شروط عدد المقاعد أو مهلة الحجز أو التسعير. جرّب يوم أبعد أو نشاط ثاني.");
        case "budget":return text("The available activities exceed your group budget.","تكلفة الأنشطة المتاحة أعلى من ميزانية المجموعة.");
        default:
            if(issue?.errors?.budget)return text("Enter a valid group budget with up to three decimal places.","أدخل ميزانية صحيحة للمجموعة حتى ثلاث خانات عشرية.");
            if(issue?.errors?.starts_at||issue?.errors?.ends_at)return text("Choose a future start and a later end time.","اختر بداية بالمستقبل ونهاية بعدها.");
            return text("Check the selected area, dates and preferences.","راجع المنطقة والتاريخ والتفضيلات.");
    }
}
