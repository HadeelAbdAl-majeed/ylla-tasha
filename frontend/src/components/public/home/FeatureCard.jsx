import { ArrowUpRight } from "lucide-react";

export default function FeatureCard({
    id,
    theme,
    title,
    description,
    buttonLabel,
    icon: Icon,
    illustration,
    onAction
}) {
    return (
        <article
            id={id}
            className={`yt-feature-card yt-feature-${theme}`}
            aria-labelledby={`${id}-title`}
        >
            <div className="yt-feature-content">

                <span className="yt-feature-icon">
                    <Icon
                        size={23}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                </span>

                <h2 id={`${id}-title`}>
                    {title}
                </h2>

                <p>{description}</p>

                <button
                    type="button"
                    className="yt-button yt-button-primary"
                    onClick={onAction}
                >
                    {buttonLabel}

                    <ArrowUpRight
                        size={16}
                        aria-hidden="true"
                    />
                </button>

            </div>

            <div
                className="yt-feature-art"
                aria-hidden="true"
            >
                {illustration}
            </div>

        </article>
    );
}