export const locationTypes = [
    "country",
    "governorate",
    "city",
    "district",
    "area"
];

export const allowedParents = {
    country: [],
    governorate: ["country"],
    city: ["governorate"],
    district: ["governorate", "city"],
    area: ["governorate", "city", "district"]
};

export const locationColors = {
    country: "success",
    governorate: "warning",
    city: "success",
    district: "neutral",
    area: "neutral"
};

export function formatLabel(value) {
    return String(value ?? "-")
        .replaceAll("_", " ")
        .replace(/\b\w/g, char => char.toUpperCase());
}

export function getEligibleParents(parents, type, currentId) {
    const byId = new Map(
        parents.map(parent => [Number(parent.id), parent])
    );

    return parents.filter(parent => {
        if (!allowedParents[type]?.includes(parent.type)) {
            return false;
        }

        const visited = new Set();
        let current = parent;

        while (current) {
            const id = Number(current.id);

            if (
                id === Number(currentId) ||
                visited.has(id)
            ) {
                return false;
            }

            visited.add(id);

            current = current.parent_id == null
                ? null
                : byId.get(Number(current.parent_id));
        }

        return true;
    });
}

export function formatCoordinates(location) {
    if (
        location.latitude == null ||
        location.longitude == null
    ) {
        return "Not Set";
    }

    return `${Number(location.latitude).toFixed(4)}, ${Number(location.longitude).toFixed(4)}`;
}