import { useEffect, useState } from "react";

import { getHomeData } from "../../../services/discoveryService";

import CategorySection from "./CategorySection";
import TrendingSection from "./TrendingSection";

import "../../../styles/public/components/discovery.css";

export default function HomeDiscovery({
    language,
    onCategorySelect
}) {
    const ar = language === "ar";

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        getHomeData(controller.signal)
            .then(result => {
                if (!controller.signal.aborted) {
                    setData(result);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError(true);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [retry]);

    return (
        <>
            <div id="home-categories">
                {loading ? (
                    <section className="yt-section" aria-busy="true">
                        <div className="yt-vibe-grid">
                            {Array.from({ length: 6 }, (_, index) => (
                                <div
                                    key={index}
                                    className="yt-skeleton yt-discovery-skeleton"
                                />
                            ))}
                        </div>
                    </section>
                ) : error ? (
                    <div className="yt-alert-error" role="alert">
                        {ar ? "\u062A\u0639\u0630\u0631 \u0627\u0644\u062A\u062D\u0645\u064A\u0644" : "Unable to load experiences."}

                        <button
                            type="button"
                            className="yt-section-action"
                            onClick={() => {
                                setError(false);
                                setLoading(true);
                                setRetry(value => value + 1);
                            }}
                        >
                            {ar ? "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629" : "Try again"}
                        </button>
                    </div>
                ) : (
                    <CategorySection
                        language={language}
                        categories={data?.categories || []}
                        selected={null}
                        onSelect={onCategorySelect}
                    />
                )}

            </div>

            {!loading && !error && (
                <TrendingSection
                    language={language}
                    experiences={data?.services || []}
                />
            )}
        </>
    );
}
