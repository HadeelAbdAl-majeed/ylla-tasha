import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { homeExploreUrl } from "../../utils/exploreSearchRules.mjs";

import PopularDestinationsSection from "../../components/public/home/PopularDestinationsSection";
import JordanJourneySection from "../../components/public/home/JordanJourneySection";
import EventsCommunitySection from "../../components/public/home/EventsCommunitySection";
import WildJordanSection from "../../components/public/home/WildJordanSection";
import CommunityGallery from "../../components/public/home/CommunityGallery";
import HeroSection from "../../components/public/home/HeroSection";
import SearchBar from "../../components/public/home/SearchBar";
import ActivityChips from "../../components/public/home/ActivityChips";
import HomeDiscovery from "../../components/public/home/HomeDiscovery";
import HomeFeatures from "../../components/public/home/HomeFeatures";
import WhyYllaTasha from "../../components/public/home/WhyYllaTasha";

import { getSearchOptions } from "../../services/discoveryService";

import "../../styles/public/pages/home.css";
import "../../styles/public/pages/home-polish.css";
import "../../styles/public/pages/home-search.css";

const initialFilters = {
    location: "",
    date: "",
    activity: "",
    budget: ""
};

export default function HomePage() {
    const { language } = useOutletContext();
    const navigate = useNavigate();
    const [filters, setFilters] = useState(initialFilters);

    const [options, setOptions] = useState({
        locations: [],
        categories: []
    });

    const [optionsLoading, setOptionsLoading] = useState(true);
    const [optionsError, setOptionsError] = useState(false);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        getSearchOptions(controller.signal)
            .then(result => {
                if (!controller.signal.aborted) {
                    setOptions(result);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setOptionsError(true);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setOptionsLoading(false);
                }
            });

        return () => controller.abort();
    }, [retry]);

    function changeFilter(name, value) {
        setFilters(previous => ({
            ...previous,
            [name]: value
        }));
    }

    function submitSearch(values = filters) {
        navigate(homeExploreUrl(values));
    }

    function selectActivity(value) {
        const next = {
            ...filters,
            activity: String(value)
        };

        setFilters(next);
        submitSearch(next);
    }

    function selectCategory(id) {
        selectActivity(
            String(id) === filters.activity ? "" : String(id)
        );
    }

    return (
        <div className="yt-home">
            <div className="yt-container yt-home-top">
                <HeroSection language={language} />

                <SearchBar
                    language={language}
                    filters={filters}
                    options={options}
                    loading={optionsLoading}
                    error={optionsError}
                    onRetry={() => {
                        setOptionsError(false);
                        setOptionsLoading(true);
                        setRetry(value => value + 1);
                    }}
                    onChange={changeFilter}
                    onSearch={() => submitSearch()}
                />

                <ActivityChips
                    language={language}
                    categories={options.categories}
                    selected={filters.activity}
                    onSelect={selectActivity}
                />
            </div>

            <div className="yt-container">
                <HomeDiscovery
                    language={language}
                    onCategorySelect={selectCategory}
                />

                <WildJordanSection language={language} categories={options.categories} />
                <HomeFeatures language={language} />
                <EventsCommunitySection language={language} />
                <JordanJourneySection language={language} locations={options.locations} />
                <PopularDestinationsSection language={language} locations={options.locations} />
                <CommunityGallery language={language} />
                <WhyYllaTasha language={language} />
            </div>
        </div>
    );
}