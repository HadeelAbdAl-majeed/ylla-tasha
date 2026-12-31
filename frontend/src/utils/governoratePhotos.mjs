// Local licensed landmark photographs, in display order.
export const governoratePhotos = [
    { ...{"key": "irbid", "nameEn": "Irbid", "landmarkEn": "Umm Qais ruins", "landmarkAr": "آثار أم قيس", "artist": "Man77", "source": "https://commons.wikimedia.org/wiki/File:Gadara_(Umm_Qais)_ruins.jpg", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"}, image: new URL("../assets/governorates/irbid.jpg", import.meta.url).href },
    { ...{"key": "ajloun", "nameEn": "Ajloun", "landmarkEn": "Ajloun Forest Reserve", "landmarkAr": "محمية غابات عجلون", "artist": "Krzysztof Ziarnek, Kenraiz", "source": "https://commons.wikimedia.org/wiki/File:Ajloun_Forest_Reserve_in_Jordan_kz01.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"}, image: new URL("../assets/governorates/ajloun.jpg", import.meta.url).href },
    { ...{"key": "jerash", "nameEn": "Jerash", "landmarkEn": "Jerash archaeological city", "landmarkAr": "مدينة جرش الأثرية", "artist": "Dennis G. Jarvis", "source": "https://commons.wikimedia.org/wiki/File:Oval_plaza_in_Jerash.jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"}, image: new URL("../assets/governorates/jerash.jpg", import.meta.url).href },
    { ...{"key": "mafraq", "nameEn": "Mafraq", "landmarkEn": "Umm el-Jimal ruins", "landmarkAr": "آثار أم الجمال", "artist": "Bashar Tabbah", "source": "https://commons.wikimedia.org/wiki/File:Umm_el-Jimal_(Ruins).jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "resized": true}, image: new URL("../assets/governorates/mafraq.jpg", import.meta.url).href },
    { ...{"key": "balqa", "nameEn": "Balqa", "landmarkEn": "Salt Historical Museum", "landmarkAr": "متحف السلط التاريخي", "artist": "Freedom's Falcon", "source": "https://commons.wikimedia.org/wiki/File:As_Salt_Historic_House_Museum_Jaber.JPG", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"}, image: new URL("../assets/governorates/balqa.jpg", import.meta.url).href },
    { ...{"key": "zarqa", "nameEn": "Zarqa", "landmarkEn": "Azraq Wetland Reserve", "landmarkAr": "محمية الأزرق المائية", "artist": "Raslan Hussein", "source": "https://commons.wikimedia.org/wiki/File:Wetland_reserve_in_Al_Azraq.jpg", "license": "CC0", "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"}, image: new URL("../assets/governorates/zarqa.jpg", import.meta.url).href },
    { ...{"key": "amman", "nameEn": "Amman", "landmarkEn": "Amman Citadel", "landmarkAr": "جبل القلعة", "artist": "Rehaga123", "source": "https://commons.wikimedia.org/wiki/File:Amman_citadel.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"}, image: new URL("../assets/governorates/amman.jpg", import.meta.url).href },
    { ...{"key": "madaba", "nameEn": "Madaba", "landmarkEn": "Mount Nebo", "landmarkAr": "جبل نيبو", "artist": "Osama Shukir Muhammed Amin FRCP(Glasg)", "source": "https://commons.wikimedia.org/wiki/File:Mount_Nebo,_Jordan.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"}, image: new URL("../assets/governorates/madaba.jpg", import.meta.url).href },
    { ...{"key": "karak", "nameEn": "Karak", "landmarkEn": "Karak Castle", "landmarkAr": "قلعة الكرك", "artist": "Alexander", "source": "https://commons.wikimedia.org/wiki/File:Karak_castle_in_Jordan.JPG", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"}, image: new URL("../assets/governorates/karak.jpg", import.meta.url).href },
    { ...{"key": "tafilah", "nameEn": "Tafilah", "landmarkEn": "Dana Biosphere Reserve", "landmarkAr": "محمية ضانا", "artist": "Mustafa Waad Saeed", "source": "https://commons.wikimedia.org/wiki/File:Dana_Biosphere_Reserve.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"}, image: new URL("../assets/governorates/tafilah.jpg", import.meta.url).href },
    { ...{"key": "maan", "nameEn": "Maan", "landmarkEn": "Petra Treasury", "landmarkAr": "خزنة البتراء", "artist": "David Bjorgen", "source": "https://commons.wikimedia.org/wiki/File:Petra_Treasury.jpg", "license": "CC BY-SA 3.0", "licenseUrl": "http://creativecommons.org/licenses/by-sa/3.0/"}, image: new URL("../assets/governorates/maan.jpg", import.meta.url).href },
    { ...{"key": "aqaba", "nameEn": "Aqaba", "landmarkEn": "Aqaba South Beach", "landmarkAr": "شاطئ العقبة الجنوبي", "artist": "عباد ديرانية", "source": "https://commons.wikimedia.org/wiki/File:Aqaba%27s_South_Beach.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"}, image: new URL("../assets/governorates/aqaba.jpg", import.meta.url).href },
];

export function destinationGovernorates(locations = []) {
    const byName = new Map(governoratePhotos.map((photo, index) => [photo.nameEn.toLowerCase(), { photo, index }]));
    const seen = new Set();
    return locations.filter(location => {
        const name = String(location.name_en || "").trim().toLowerCase();
        if (location.type !== "governorate" || !byName.has(name) || seen.has(name)) return false;
        seen.add(name);
        return true;
    }).map(location => {
        const entry = byName.get(location.name_en.trim().toLowerCase());
        return { location, ...entry };
    }).sort((a,b) => a.index - b.index);
}
