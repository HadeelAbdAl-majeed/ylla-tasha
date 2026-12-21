import { jordanDestinations } from "./jordanDestinations";

export const destinationFilters = [
    { id: "all", en: "All", ar: "الكل" },
    { id: "history", en: "History", ar: "التاريخ" },
    { id: "nature", en: "Nature", ar: "الطبيعة" },
    { id: "adventure", en: "Adventure", ar: "المغامرات" },
    { id: "food", en: "Food", ar: "الطعام" },
    { id: "wellness", en: "Wellness", ar: "الاستجمام" },
    { id: "family", en: "Family", ar: "العائلة" },
    { id: "nightlife", en: "Nightlife", ar: "الحياة الليلية" }
];

const destinationTags = {
    petra: ["history", "adventure", "family"],
    "wadi-rum": ["nature", "adventure", "family"],
    ajloun: ["nature", "history", "adventure", "family"],
    aqaba: ["nature", "adventure", "food", "family"],
    "dead-sea": ["nature", "wellness", "family"]
};

export const popularDestinations = jordanDestinations.map(
    destination => ({
        ...destination,
        tags: destinationTags[destination.id] || []
    })
);

export function filterDestinations(category) {

    if (category === "all") {
        return popularDestinations;
    }

    return popularDestinations.filter(
        destination => destination.tags.includes(category)
    );
}