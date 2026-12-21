import { useState } from "react";
import { Image } from "lucide-react";

function SafeImage({ src, alt }) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div
                className="yt-discovery-image-fallback"
                aria-hidden="true"
            >
                <Image size={32} strokeWidth={1.3} />
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
        />
    );
}

export default function DiscoveryImage({ src, alt = "" }) {
    return (
        <SafeImage
            key={src || "empty"}
            src={src}
            alt={alt}
        />
    );
}