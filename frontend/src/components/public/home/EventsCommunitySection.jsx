import { useEffect, useState } from "react";

import {
    CalendarDays,
    MapPin,
    Users,
    ArrowUpRight,
    UserRound,
    Compass,
    RefreshCw
} from "lucide-react";

import {
    getUpcomingTrips
} from "../../../services/publicCommunityService";

import "../../../styles/public/components/events-community.css";

function getOrganizerName(organizer) {
    return [
        organizer?.first_name,
        organizer?.last_name
    ].filter(Boolean).join(" ");
}

function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0]?.toUpperCase())
        .join("");
}

function formatDate(value, language) {
    const date = new Date(value);

    if (!value || Number.isNaN(date.getTime())) {
        return language === "ar"
            ? "التاريخ غير متوفر"
            : "Date unavailable";
    }

    return new Intl.DateTimeFormat(
        language === "ar" ? "ar-JO" : "en-GB",
        {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Amman"
        }
    ).format(date);
}

function TripCard({ trip, language }) {
    const ar = language === "ar";

    const location = ar
        ? trip.location?.name_ar || trip.location?.name_en
        : trip.location?.name_en || trip.location?.name_ar;

    const organizer = getOrganizerName(trip.organizer);

    return (
        <article className="yt-event-card">

            <div className="yt-event-visual">
                <Compass
                    size={34}
                    strokeWidth={1.5}
                    aria-hidden="true"
                />
            </div>

            <div className="yt-event-content">

                <span className="yt-event-date">
                    <CalendarDays size={15} aria-hidden="true" />

                    {formatDate(trip.starts_at, language)}
                </span>

                <h3>{trip.title}</h3>

                {location && (
                    <span className="yt-event-meta">
                        <MapPin size={15} aria-hidden="true" />
                        {location}
                    </span>
                )}

                {organizer && (
                    <span className="yt-event-meta">
                        <UserRound size={15} aria-hidden="true" />
                        {organizer}
                    </span>
                )}

                <details className="yt-event-details">

                    <summary>
                        {ar ? "تفاصيل الرحلة" : "Trip details"}

                        <ArrowUpRight
                            size={15}
                            aria-hidden="true"
                        />
                    </summary>

                    {trip.description && (
                        <p>{trip.description}</p>
                    )}

                    {trip.meeting_point && (
                        <p>
                            {ar ? "نقطة التجمع: " : "Meeting point: "}
                            {trip.meeting_point}
                        </p>
                    )}

                    {trip.remaining_seats != null && (
                        <p>
                            {ar ? "المقاعد المتبقية: " : "Seats remaining: "}
                            {trip.remaining_seats}
                        </p>
                    )}

                    {trip.estimated_cost != null && (
                        <p>
                            {ar ? "التكلفة المقدرة: " : "Estimated cost: "}

                            {new Intl.NumberFormat(
                                ar ? "ar-JO" : "en-JO",
                                {
                                    style: "currency",
                                    currency: "JOD"
                                }
                            ).format(Number(trip.estimated_cost))}
                        </p>
                    )}

                </details>

            </div>

        </article>
    );
}

export default function EventsCommunitySection({ language }) {
    const ar = language === "ar";

    const [trips, setTrips] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [requestVersion, setRequestVersion] = useState(0);
    const [showAll, setShowAll] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        async function loadTrips() {
            setLoading(true);
            setError(false);

            try {
                const data = await getUpcomingTrips(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    const now = Date.now();

                    const upcomingTrips = data
                        .filter(trip => {
                            const startsAt = new Date(
                                trip.starts_at
                            ).getTime();

                            return Number.isFinite(startsAt)
                                && startsAt > now
                                && ["open", "full"].includes(trip.status);
                        })
                        .sort(
                            (a, b) =>
                                new Date(a.starts_at) -
                                new Date(b.starts_at)
                        );

                    setTrips(upcomingTrips);
                }

            } catch {
                if (!controller.signal.aborted) {
                    setError(true);
                }

            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadTrips();

        return () => controller.abort();

    }, [requestVersion]);

    const upcoming = trips;

    const organizers = Array.from(
        new Map(
            upcoming
                .filter(trip =>
                    trip.organizer?.id
                    && getOrganizerName(trip.organizer)
                )
                .map(trip => [
                    trip.organizer.id,
                    trip.organizer
                ])
        ).values()
    ).slice(0, 4);

    return (
        <section
            id="upcoming-events"
            className="yt-events-community yt-section"
            aria-label={
                ar
                    ? "الرحلات القادمة والمجتمع"
                    : "Upcoming trips and community"
            }
            aria-busy={loading}
        >

            <div className="yt-events-panel">

                <div className="yt-events-heading">

                    <div>
                        <span className="yt-events-eyebrow">
                            {ar ? "لا تفوت الفرصة" : "WHAT'S HAPPENING"}
                        </span>

                        <h2>
                            {ar ? "الفعاليات القادمة" : "Upcoming Events"}
                        </h2>

                        <p>
                            {ar
                                ? "اكتشف الرحلات الجماعية القادمة."
                                : "Discover upcoming community trips."}
                        </p>
                    </div>

                    {upcoming.length > 3 && !loading && !error && (
                        <button
                            type="button"
                            className="yt-events-view-all"
                            aria-expanded={showAll}
                            onClick={() => setShowAll(value => !value)}
                        >
                            {showAll
                                ? ar ? "عرض أقل" : "Show less"
                                : ar ? "عرض المزيد" : "View more"}
                        </button>
                    )}

                </div>

                {loading ? (
                    <div className="yt-events-state" role="status">
                        {ar
                            ? "جاري تحميل الرحلات..."
                            : "Loading upcoming trips..."}
                    </div>
                ) : error ? (
                    <div className="yt-events-state" role="alert">

                        <p>
                            {ar
                                ? "تعذر تحميل الرحلات."
                                : "Unable to load upcoming trips."}
                        </p>

                        <button
                            type="button"
                            className="yt-button yt-button-outline"
                            onClick={() =>
                                setRequestVersion(value => value + 1)
                            }
                        >
                            <RefreshCw size={16} />

                            {ar ? "إعادة المحاولة" : "Try again"}
                        </button>

                    </div>
                ) : upcoming.length === 0 ? (
                    <div className="yt-events-state">

                        <CalendarDays size={38} aria-hidden="true" />

                        <h3>
                            {ar
                                ? "لا توجد رحلات قادمة حالياً"
                                : "No upcoming trips yet"}
                        </h3>

                        <p>
                            {ar
                                ? "ترقب الرحلات الجديدة."
                                : "Check back for new community trips."}
                        </p>

                    </div>
                ) : (
                    <div className="yt-events-list">

                        {(showAll
                            ? upcoming
                            : upcoming.slice(0, 3)
                        ).map(trip => (
                            <TripCard
                                key={trip.id}
                                trip={trip}
                                language={language}
                            />
                        ))}

                    </div>
                )}

            </div>

            <aside className="yt-people-panel">

                <span className="yt-people-icon">
                    <Users size={28} aria-hidden="true" />
                </span>

                <h2>
                    {ar ? "تعرف على مجتمعك" : "Meet Your People"}
                </h2>

                <p className="yt-people-description">
                    {ar
                        ? "تعرف على منظمي الرحلات وشارك أشخاصاً يحبون الاستكشاف مثلك."
                        : "Meet community trip organizers and discover people who share your love for adventure."}
                </p>

                {!loading && !error && organizers.length > 0 ? (
                    <div className="yt-people-list">

                        {organizers.map(organizer => {
                            const name = getOrganizerName(organizer);

                            return (
                                <article
                                    className="yt-person-card"
                                    key={organizer.id}
                                >

                                    <span
                                        className="yt-person-avatar"
                                        aria-hidden="true"
                                    >
                                        {getInitials(name)}
                                    </span>

                                    <div>
                                        <h3>{name}</h3>

                                        <p>
                                            {ar
                                                ? "منظم رحلة"
                                                : "Trip organizer"}
                                        </p>
                                    </div>

                                </article>
                            );
                        })}

                    </div>
                ) : (
                    <p className="yt-people-empty">
                        {loading
                            ? ar ? "جاري التحميل..." : "Loading..."
                            : error
                                ? ar
                                    ? "تعذر تحميل المنظمين."
                                    : "Organizers unavailable."
                                : ar
                                    ? "سيظهر المنظمون عند نشر رحلات جديدة."
                                    : "Meet organizers when new trips are published."}
                    </p>
                )}

                <a
                    href="#community"
                    className="yt-people-button"
                >
                    {ar ? "استكشف المجتمع" : "Explore community"}

                    <ArrowUpRight size={18} aria-hidden="true" />
                </a>

            </aside>

        </section>
    );
}