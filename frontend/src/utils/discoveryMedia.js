export function resolveMedia(media) {
    if (!media?.url || media.media_type !== "image") return null;
    try {
        const base = import.meta.env.VITE_API_URL
            || (import.meta.env.DEV ? "http://localhost:8000" : window.location.origin);
        const url = new URL(media.url, base);
        return ["http:", "https:"].includes(url.protocol) ? url.href : null;
    } catch {
        return null;
    }
}
