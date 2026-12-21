import { Link } from "react-router-dom";
import { exploreUrl } from "../../../utils/exploreSearchRules.mjs";
import "../../../styles/public/components/wild-jordan.css";

export default function WildJordanSection({ language, categories = [] }) {
    const ar = language === "ar";
    const category = categories.find(item => item.name_en === "Out & About");

    return (
        <section
            id="wild-jordan"
            className="yt-wild-jordan"
            aria-labelledby="yt-wild-jordan-title"
        >
            <div className="yt-wild-jordan-inner">

                <div className="yt-wild-jordan-visual">
                    <div className="yt-wild-jordan-frame">
                        <img
                            src="/images/home/gallery/wadi-rum.webp"
                            alt={
                                ar
                                    ? "جبال وادي رم وصحراء الأردن"
                                    : "Wadi Rum mountains and Jordanian desert"
                            }
                            loading="lazy"
                            decoding="async"
                        />
                    </div>
                </div>

                <div className="yt-wild-jordan-content">

                    <span className="yt-wild-jordan-eyebrow">
                        {ar ? "انطلق واستكشف" : "OUT & ABOUT"}
                    </span>

                    <h2 id="yt-wild-jordan-title">
                        {ar
                            ? "الجانب البري من الأردن"
                            : "Wild side of Jordan"}
                    </h2>

                    <p>
                        {ar
                            ? "خيم تحت نجوم الصحراء، وتنزه في مسارات عجلون الخضراء، واكتشف الشعاب المرجانية في العقبة مع مرشدين محليين موثوقين."
                            : "Camp beneath desert stars, hike Ajloun's green trails and dive into Aqaba's reefs with trusted local guides."}
                    </p>

                    <Link
                        to={exploreUrl({ category_id: category?.id })}
                        className="yt-wild-jordan-button"
                    >
                        {ar ? "اكتشف مغامرتك" : "Find an adventure"}
                    </Link>

                </div>
            </div>
        </section>
    );
}