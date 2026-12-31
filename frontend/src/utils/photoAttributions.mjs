import { splitExperienceDescription } from "./experienceDetailsRules.mjs";

// Attribution registry for the installed reference-photo catalogue.
export const photoAttributions = [
  {
    "nameEn": "Hashem Restaurant – Downtown",
    "nameAr": "مطعم هاشم - وسط البلد",
    "photos": [
      {
        "title": "Hashem Restaurant – Downtown",
        "artist": "Freedom's Falcon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Hashem_Restaurant_Amman_1.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Hashem Restaurant sign",
        "artist": "Elph",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Hashem_Restaurant.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Hashem Restaurant on King Faisal Street",
        "artist": "Fallaner",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Jordan_2021_P010_Amman_King_Faisal_Street_Hashem_Restaurant.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "Mijana Restaurant",
    "nameAr": "مطعم ميجانا",
    "photos": [
      {
        "title": "Amman view from Mijana",
        "artist": "Abdallah Khader",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:%D8%B9%D9%85%D8%A7%D9%86_%D9%85%D9%86_%D9%85%D8%B7%D8%B9%D9%85_%D9%85%D9%8A%D8%AC%D8%A7%D9%86%D8%A7_%D8%B4%D8%A7%D8%B1%D8%B9_%D8%A7%D9%84%D8%B1%D9%8A%D9%86%D8%A8%D9%88.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Rainbow Street, surrounding area (not the restaurant interior)",
        "artist": "بلال الدويك",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Rainbow_Street_in_Jordan.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Rainbow Street, surrounding area (not the restaurant interior)",
        "artist": "miiika",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Rainbow_Road,_Amman.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "Jafra Restaurant & Café",
    "nameAr": "مطعم ومقهى جفرا",
    "photos": [
      {
        "title": "Al Shamasi stairs beside Jafra",
        "artist": "Iainsimpsonstewart",
        "license": "CC0",
        "source": "https://commons.wikimedia.org/wiki/File:Al_Shamasi_Stairs,_downtown_Amman.png",
        "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
      },
      {
        "title": "Al Shamasi Stairs by Jafra, exterior surroundings",
        "artist": "Iainsimpsonstewart",
        "license": "CC0",
        "source": "https://commons.wikimedia.org/wiki/File:Al_Shamasi_Stairs_2.png",
        "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
      },
      {
        "title": "Al Shamasi Stairs, nearby street view",
        "artist": "Iainsimpsonstewart",
        "license": "CC0",
        "source": "https://commons.wikimedia.org/wiki/File:Al_Shamasi_Stairs_3.png",
        "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
      }
    ]
  },
  {
    "nameEn": "Zghairon Café",
    "nameAr": "مقهى صغيرون",
    "photos": [
      {
        "title": "Zghairon Café",
        "artist": "Taha Al-Hayali",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Amman_Downtown_Caf%C3%A9s_-_(1).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Zghairon Café — gallery photo 1",
        "artist": "Taha Al-Hayali",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Amman_Downtown_Caf%C3%A9s_-_(2).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Zghairon Café — gallery photo 2",
        "artist": "Iainsimpsonstewart",
        "license": "CC0",
        "source": "https://commons.wikimedia.org/wiki/File:Zghairon_Cafe.png",
        "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
      }
    ]
  },
  {
    "nameEn": "Royal Automobile Museum",
    "nameAr": "متحف السيارات الملكي",
    "photos": [
      {
        "title": "Royal Automobile Museum",
        "artist": "Aya Reyad",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Royal_Automobile_Museum.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Royal Automobile Museum — gallery photo 1",
        "artist": "Freedom's Falcon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Jordan_Royal_Automobile_Museum_1.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Royal Automobile Museum — gallery photo 2",
        "artist": "Ankur Panchbudhe",
        "license": "CC BY 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:Royal_Automobile_Museum_(16).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
      }
    ]
  },
  {
    "nameEn": "The Children’s Museum Jordan",
    "nameAr": "متحف الأطفال الأردن",
    "photos": [
      {
        "title": "The Children’s Museum Jordan",
        "artist": "Randa107",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:%D9%85%D8%AA%D8%AD%D9%81_%D8%A7%D9%84%D8%A3%D8%B7%D9%81%D8%A7%D9%841.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Children’s Museum outdoor area",
        "artist": "Randa107",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:%D9%85%D8%AA%D8%AD%D9%81_%D8%A7%D9%84%D8%A3%D8%B7%D9%81%D8%A7%D9%842.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Children’s Museum exhibit",
        "artist": "Randa107",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:%D9%85%D8%AA%D8%AD%D9%81_%D8%A7%D9%84%D8%A3%D8%B7%D9%81%D8%A7%D9%844.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "The Jordan Museum",
    "nameAr": "متحف الأردن",
    "photos": [
      {
        "title": "The Jordan Museum",
        "artist": "Spyridon",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Jordan_Museum_Amman.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "The Jordan Museum — gallery photo 1",
        "artist": "Dan Palraz",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:The_Jordan_Museum.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "The Jordan Museum — gallery photo 2",
        "artist": "Dan Palraz",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:The_Jordan_Museum,_Amman.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "King Hussein Park",
    "nameAr": "حدائق الحسين",
    "photos": [
      {
        "title": "King Hussein Park",
        "artist": "Khookh77",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Al_Hussein_Park.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "King Hussein Park — gallery photo 1",
        "artist": "روخو",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Al_Hussein_Public_Parks_01.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "View from Al Hussein Park toward Amman",
        "artist": "Freedom’s Falcon",
        "license": "Public domain",
        "source": "https://commons.wikimedia.org/wiki/File:Al_Hussein_park,_Amman.jpg",
        "licenseUrl": ""
      }
    ]
  },
  {
    "nameEn": "Darat al Funun",
    "nameAr": "دارة الفنون",
    "photos": [
      {
        "title": "Darat al Funun",
        "artist": "Freedom's Falcon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Z_Darat_Al_Funoun_Amman.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Darat al Funun — gallery photo 1",
        "artist": "Freedom's Falcon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Amman_Darat_Al_Funoun_Library.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Darat al Funun — gallery photo 2",
        "artist": "Tarawneh",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Darat_Al_Funun_03.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "The Duke’s Diwan",
    "nameAr": "ديوان الدوق",
    "photos": [
      {
        "title": "The Duke’s Diwan",
        "artist": "Randa107",
        "license": "CC BY 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:%D8%AF%D9%8A%D9%88%D8%A7%D9%86_%D8%A7%D9%84%D8%AF%D9%88%D9%82_4.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0"
      },
      {
        "title": "The Duke’s Diwan — gallery photo 1",
        "artist": "Randa107",
        "license": "CC BY 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:%D8%AF%D9%8A%D9%88%D8%A7%D9%86_%D8%A7%D9%84%D8%AF%D9%88%D9%82_3.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0"
      },
      {
        "title": "The Duke’s Diwan — gallery photo 2",
        "artist": "Randa107",
        "license": "CC BY 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:%D8%AF%D9%8A%D9%88%D8%A7%D9%86_%D8%A7%D9%84%D8%AF%D9%88%D9%82_6.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0"
      }
    ]
  },
  {
    "nameEn": "Amman Citadel",
    "nameAr": "جبل القلعة",
    "photos": [
      {
        "title": "Amman Citadel",
        "artist": "Rehaga123",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Amman_citadel.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "View from Amman Citadel",
        "artist": "xorge",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:11_Amman_Citadel_(1)_(13252070433).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      },
      {
        "title": "Hathor relief at Amman Citadel",
        "artist": "Jean Housen",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:20100923_amman16.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "Roman Theatre – Amman",
    "nameAr": "المدرج الروماني - عمان",
    "photos": [
      {
        "title": "Roman Theatre – Amman",
        "artist": "Jordan Klein from San Francisco, United States",
        "license": "CC BY 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:Amman_Roman_theater.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
      },
      {
        "title": "Roman Theatre – Amman — gallery photo 1",
        "artist": "xorge",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:14_Amman_Teatros_(8)_(13251968523).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      },
      {
        "title": "Roman Theatre – Amman — gallery photo 2",
        "artist": "xorge",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:14_Amman_Teatros_(24)_(13251955343).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      }
    ]
  },
  {
    "nameEn": "Jerash Archaeological City",
    "nameAr": "مدينة جرش الأثرية",
    "photos": [
      {
        "title": "Jerash Archaeological City",
        "artist": "Dennis G. Jarvis",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:Oval_plaza_in_Jerash.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      },
      {
        "title": "Jerash Archaeological City — gallery photo 1",
        "artist": "xorge",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:10_Jerash_(15)_(13252570104).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      },
      {
        "title": "Jerash Archaeological City — gallery photo 2",
        "artist": "xorge",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:10_Jerash_(35)_(13252203545).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      }
    ]
  },
  {
    "nameEn": "Ajloun Castle",
    "nameAr": "قلعة عجلون",
    "photos": [
      {
        "title": "Ajloun Castle",
        "artist": "Hiking in Jordan website and guidebook",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:Ajloun_Castle.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      },
      {
        "title": "Ajloun Castle — gallery photo 1",
        "artist": "JoTB",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Ajlun_Castle_from_outside2.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Ajloun Castle — gallery photo 2",
        "artist": "Freedom's Falcon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Ajloun_Castle_JO_3.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "Ajloun Forest Reserve",
    "nameAr": "محمية غابات عجلون",
    "photos": [
      {
        "title": "Ajloun Forest Reserve",
        "artist": "Krzysztof Ziarnek, Kenraiz",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Ajloun_Forest_Reserve_in_Jordan_kz01.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Ajloun Forest Reserve — gallery photo 1",
        "artist": "Krzysztof Ziarnek, Kenraiz",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Ajloun_Forest_Reserve_in_Jordan_kz02.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Ajloun Forest Reserve — gallery photo 2",
        "artist": "Krzysztof Ziarnek, Kenraiz",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Ajloun_Forest_Reserve_in_Jordan_kz05.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "Umm Qais Archaeological Site",
    "nameAr": "موقع أم قيس الأثري",
    "photos": [
      {
        "title": "Umm Qais Archaeological Site",
        "artist": "Man77",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Gadara_(Umm_Qais)_ruins.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Umm Qais Archaeological Site — gallery photo 1",
        "artist": "Mohammad hajeer",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:2026_Gadara_02.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Umm Qais Archaeological Site — gallery photo 2",
        "artist": "Mohammad hajeer",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:2026_Gadara_08.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "Petra Archaeological Site",
    "nameAr": "مدينة البترا الأثرية",
    "photos": [
      {
        "title": "Petra Archaeological Site",
        "artist": "David Bjorgen",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Petra_Treasury.jpg",
        "licenseUrl": "http://creativecommons.org/licenses/by-sa/3.0/"
      },
      {
        "title": "Petra Archaeological Site — gallery photo 1",
        "artist": "High Contrast",
        "license": "CC BY 3.0 de",
        "source": "https://commons.wikimedia.org/wiki/File:Al_Khazneh_-_The_Treasury_-_Jordan_2009.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0/de/deed.en"
      },
      {
        "title": "Petra Archaeological Site — gallery photo 2",
        "artist": "Boris Debic",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Al_Khazneh_(The_Treasury)_in_Petra_2.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "Wadi Rum Protected Area",
    "nameAr": "محمية وادي رم",
    "photos": [
      {
        "title": "Wadi Rum Protected Area",
        "artist": "Peter Chisholm",
        "license": "CC0",
        "source": "https://commons.wikimedia.org/wiki/File:Wadi_rum_desert.jpg",
        "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
      },
      {
        "title": "Wadi Rum Protected Area — gallery photo 1",
        "artist": "xorge",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:28_Wadi_Rum_(5)_(13250799294).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      },
      {
        "title": "Wadi Rum Protected Area — gallery photo 2",
        "artist": "xorge",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:28_Wadi_Rum_(55)_(13250394035).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      }
    ]
  },
  {
    "nameEn": "Dana Biosphere Reserve",
    "nameAr": "محمية ضانا للمحيط الحيوي",
    "photos": [
      {
        "title": "Dana Biosphere Reserve",
        "artist": "Mustafa Waad Saeed",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Dana_Biosphere_Reserve.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Dana Biosphere Reserve — gallery photo 1",
        "artist": "hikinginjordan",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:02_Rummana_Mountain_Trail_-_A_View_of_the_Dana_Biosphere_Reserve_-_panoramio.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Dana Biosphere Reserve — gallery photo 2",
        "artist": "hikinginjordan",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:23_Dana_Feynan_Trail_-_View_of_the_Valley_-_panoramio.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "Azraq Wetland Reserve",
    "nameAr": "محمية الأزرق المائية",
    "photos": [
      {
        "title": "Azraq Wetland Reserve",
        "artist": "Raslan Hussein",
        "license": "CC0",
        "source": "https://commons.wikimedia.org/wiki/File:Wetland_reserve_in_Al_Azraq.jpg",
        "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
      },
      {
        "title": "Azraq Wetland Reserve — gallery photo 1",
        "artist": "Ldud (talk) (Uploads)",
        "license": "CC BY 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Azraq_marsh_trail.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0"
      },
      {
        "title": "Azraq Wetland Reserve visitor facility",
        "artist": "Mohammad hajeer",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Azraq_Wetland_Reserve_01.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "Karak Castle",
    "nameAr": "قلعة الكرك",
    "photos": [
      {
        "title": "Karak Castle",
        "artist": "Alexander",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:Karak_castle_in_Jordan.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      },
      {
        "title": "Karak Castle — gallery photo 1",
        "artist": "JoTB",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Karak_Castle_3.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Karak Castle — gallery photo 2",
        "artist": "JoTB",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Karak_Castle_2.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "Shobak Castle",
    "nameAr": "قلعة الشوبك",
    "photos": [
      {
        "title": "Shobak Castle",
        "artist": "MDW",
        "license": "CC BY 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:ShobakCrusaderCastle.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0"
      },
      {
        "title": "Shobak Castle — gallery photo 1",
        "artist": "Bernard Gagnon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Montreal_Castle_01.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Shobak Castle — gallery photo 2",
        "artist": "JoTB",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Shawbak_Castle_1.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "Mount Nebo",
    "nameAr": "جبل نيبو",
    "photos": [
      {
        "title": "Mount Nebo",
        "artist": "Osama Shukir Muhammed Amin FRCP(Glasg)",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Mount_Nebo,_Jordan.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Mount Nebo — gallery photo 1",
        "artist": "Osama Shukir Muhammed Amin FRCP(Glasg)",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Entrance_to_Mount_Nebo_Memorial_Church_of_Moses,_ruins_of_Siyagha_Monestry,_and_a_Museum._Mount_Nebo,_Jordan.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Mount Nebo — gallery photo 2",
        "artist": "Osama Shukir Muhammed Amin FRCP(Glasg)",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Detail,_flood_mosaics_of_the_Basilica,_Inside_the_Memorial_Church_of_Moses,_mid-6th_century_CE._Mount_Nebo,_Jorda.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "Madaba Mosaic Map – St George Church",
    "nameAr": "خريطة مادبا الفسيفسائية - كنيسة القديس جورج",
    "photos": [
      {
        "title": "Madaba Mosaic Map – St George Church",
        "artist": "Mustafa Waad Saeed",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Madaba-St._George_Church_IN.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Madaba Mosaic Map – St George Church — gallery photo 1",
        "artist": "Jeanhousen",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:20100924_madaba41.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Madaba Mosaic Map – St George Church — gallery photo 2",
        "artist": "Deror Avi",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Byzantine_floor_mosaic_map_at_St._George_Church_Madaba_P1090146.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "Salt Historical Museum – Abu Jaber House",
    "nameAr": "متحف تاريخ السلط - بيت أبو جابر",
    "photos": [
      {
        "title": "Salt Historical Museum – Abu Jaber House",
        "artist": "Freedom's Falcon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:As_Salt_Historic_House_Museum_Jaber.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Jaber House and the neighboring Latin Church",
        "artist": "Freedom's Falcon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:As_Salt_Latin_Church_and_Jaber_house.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "As-Salt heritage trail, surrounding historic area",
        "artist": "Freedom's Falcon",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:As_Salt_Heritage_Trail_2.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "Aqaba South Beach",
    "nameAr": "الشاطئ الجنوبي - العقبة",
    "photos": [
      {
        "title": "Aqaba South Beach",
        "artist": "عباد ديرانية",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Aqaba%27s_South_Beach.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Aqaba South Beach — gallery photo 1",
        "artist": "عباد ديرانية",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Pier_and_water_at_Aqaba%27s_South_Beach.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Aqaba South Beach — gallery photo 2",
        "artist": "عباد ديرانية",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Aqaba%27s_South_Beach_thatch_roofs_sunset.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  },
  {
    "nameEn": "Wadi Mujib – Siq Trail",
    "nameAr": "وادي الموجب - مسار السيق",
    "photos": [
      {
        "title": "Wadi Mujib – Siq Trail",
        "artist": "Salwa Farwaneh Dameh",
        "license": "CC0",
        "source": "https://commons.wikimedia.org/wiki/File:Wadi_Mujib_Jordan.jpg",
        "licenseUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
      },
      {
        "title": "Wadi Mujib reserve, northern viewpoint (not necessarily the Siq Trail)",
        "artist": "Jean Housen",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:20100924_wadi_mujib01.JPG",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Wadi Mujib landscape",
        "artist": "xorge",
        "license": "CC BY-SA 2.0",
        "source": "https://commons.wikimedia.org/wiki/File:19_Wadi_Mujib_(14)_(13251803483).jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
      }
    ]
  },
  {
    "nameEn": "Le Royal Hotel Amman",
    "nameAr": "فندق لو رويال عمان",
    "photos": [
      {
        "title": "Le Royal Hotel Amman",
        "artist": "روخو",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Le_Royal_Hotel_Amman1.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Le Royal Hotel seen from the surrounding cityscape",
        "artist": "روخو",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Le_Royal_Hotel_Amman2.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      },
      {
        "title": "Distant view of Le Royal Hotel and Amman skyline",
        "artist": "روخو",
        "license": "CC BY-SA 3.0",
        "source": "https://commons.wikimedia.org/wiki/File:Le_Royal_Hotel_Amman3.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
      }
    ]
  },
  {
    "nameEn": "Mövenpick Resort & Spa Dead Sea",
    "nameAr": "منتجع وسبا موفنبيك البحر الميت",
    "photos": [
      {
        "title": "Mövenpick Resort & Spa Dead Sea",
        "artist": "Tango7174",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Jordan_DeadSea1_tango7174.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Mövenpick Resort & Spa Dead Sea — gallery photo 1",
        "artist": "Tango7174",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Jordan_DeadSea2_tango7174.jpg",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      },
      {
        "title": "Mövenpick Resort & Spa Dead Sea — gallery photo 2",
        "artist": "Mervat Salman",
        "license": "CC BY-SA 4.0",
        "source": "https://commons.wikimedia.org/wiki/File:Movenpick_Dead_Sea_-_Jordan.png",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
      }
    ]
  }
];

const registeredSources = new Set(photoAttributions.flatMap(group => group.photos.map(photo => photo.source)));

export function publicExperienceDescription(value) {
    const { description, credits } = splitExperienceDescription(value);
    if (!credits) return description;
    // Remove only known, centrally attributed reference photos; preserve new/unregistered author credits.
    const lines = credits.split(/\r?\n/).filter(line => line.trim());
    const centrallyAttributed = lines.length > 0 && lines.every(line => {
        const urls = line.match(/https:\/\/[^\s·]+/g) || [];
        const sources = urls.filter(url => !url.startsWith("https://creativecommons.org/"));
        return sources.length > 0 && sources.every(url => registeredSources.has(url));
    });
    return centrallyAttributed ? description : (typeof value === "string" ? value : "");
}
