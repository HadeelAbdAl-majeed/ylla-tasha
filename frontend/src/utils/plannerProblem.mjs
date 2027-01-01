export function plannerProblem(issue,ar){
    const text=(en,arabic)=>ar?arabic:en;
    switch(issue?.reason){
        case "weather_outside_range":return text("Choose a date within the next 16 calendar days to get a forecast.","اختر تاريخًا خلال الـ ١٦ يومًا القادمة للحصول على توقعات.");
        case "weather_location_required":return text("Choose a city or smaller area with weather data.","اختر مدينة أو منطقة تتوفر لها بيانات الطقس.");
        case "weather_unavailable":return text("Weather data is temporarily unavailable. Retry shortly, or use Budget Challenge without a forecast.","الطقس غير متاح مؤقتًا. حاول بعد قليل أو استخدم تحدي الميزانية بدون توقعات.");
        case "weather_no_match":return text("No suitable itinerary was generated for these conditions. Try different hours, indoor activities, or a wider budget.","ما قدرنا نولد طشة مناسبة للطقس. جرّب وقتًا آخر أو أنشطة داخلية أو ميزانية أكبر.");
        case "catalog":return text("No eligible per-person activities here. Try another area or category.","ما لقينا أنشطة مؤهلة بسعر للشخص هون. جرّب منطقة أو تصنيف ثاني.");
        case "window":return text("No available slots found within these hours. Try a wider time range or a different day.","ما لقينا مواعيد متاحة ضمن هالفترة. وسّع الوقت أو جرّب يوم ثاني.");
        case "eligibility":return text("The listed times did not meet group capacity, advance notice or pricing rules. Try a later day or another activity.","المواعيد ما ناسبت شروط عدد المقاعد أو مهلة الحجز أو التسعير. جرّب يوم أبعد أو نشاط ثاني.");
        case "budget":return text("The available activities exceed your group budget.","تكلفة الأنشطة المتاحة أعلى من ميزانية المجموعة.");
        default:
            if(issue?.errors?.transport_budget)return text("Transportation must fit within your group budget.","تقدير المواصلات لازم يكون ضمن ميزانية المجموعة.");
            if(issue?.errors?.budget)return text("Enter a valid group budget with up to three decimal places.","أدخل ميزانية صحيحة للمجموعة حتى ثلاث خانات عشرية.");
            if(issue?.errors?.starts_at||issue?.errors?.ends_at)return text("Choose a future start and a later end time.","اختر بداية بالمستقبل ونهاية بعدها.");
            return text("Check the selected area, dates and preferences.","راجع المنطقة والتاريخ والتفضيلات.");
    }
}
