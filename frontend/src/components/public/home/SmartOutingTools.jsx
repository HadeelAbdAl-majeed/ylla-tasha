import {
    Wallet,
    Sparkles,
    Users,
    Compass,
    ArrowUpRight
} from "lucide-react";

import "../../../styles/public/components/smart-outing-tools.css";

const tools = [
    {
        id: "budget-challenge",
        number: "01",
        icon: Wallet,
        en: {
            title: "Budget Challenge",
            description: "Big adventures, small budgets. Discover outings that fit what you want to spend."
        },
        ar: {
            title: "تحدي الميزانية",
            description: "مغامرات كبيرة بميزانية صغيرة. اكتشف طلعات تناسب ميزانيتك."
        }
    },
    {
        id: "ai-planner",
        number: "02",
        icon: Sparkles,
        en: {
            title: "AI Trip Planner",
            description: "Get a personalized trip plan based on your interests, time and favorite destinations."
        },
        ar: {
            title: "مخطط الرحلات الذكي",
            description: "احصل على خطة رحلة تناسب اهتماماتك ووقتك ووجهاتك المفضلة."
        }
    },
    {
        id: "plan-with-friends",
        number: "03",
        icon: Users,
        en: {
            title: "Plan With Friends",
            description: "Bring your favorite people together and plan your next adventure."
        },
        ar: {
            title: "خطط مع أصدقائك",
            description: "اجمع أصدقاءك وخططوا لمغامرتكم القادمة معاً."
        }
    },
    {
        id: "trip-personality",
        number: "04",
        icon: Compass,
        en: {
            title: "Trip Personality Quiz",
            description: "Find your travel personality and discover experiences that match your vibe."
        },
        ar: {
            title: "اكتشف شخصيتك السياحية",
            description: "تعرف على أسلوبك في السفر واكتشف التجارب التي تناسب شخصيتك."
        }
    }
];

export default function SmartOutingTools({
    language,
    onSelect
}) {
    const ar = language === "ar";

    return (
        <section
            id="smart-outing-tools"
            className="yt-smart-tools"
            aria-labelledby="yt-smart-tools-title"
        >
            <div className="yt-smart-tools-inner">

                <div className="yt-smart-tools-intro">

                    <span className="yt-smart-tools-eyebrow">
                        {ar
                            ? "خطط بطريقة أذكى"
                            : "PLAN SMARTER"}
                    </span>

                    <h2 id="yt-smart-tools-title">
                        {ar
                            ? "أدوات ذكية لطلعتك"
                            : "Smart Outing Tools"}
                    </h2>

                    <p>
                        {ar
                            ? "كل ما تحتاجه لتخطيط طلعتك القادمة. اكتشف أماكن جديدة، وفر ميزانيتك، واصنع ذكريات أجمل."
                            : "Everything you need to make your next outing unforgettable. Plan smarter, spend better and explore more."}
                    </p>

                    <div
                        className="yt-smart-tools-decoration"
                        aria-hidden="true"
                    >
                        <Compass size={96} strokeWidth={0.8} />
                        <Sparkles size={30} strokeWidth={1.5} />
                    </div>

                </div>

                <div className="yt-smart-tools-grid">

                    {tools.map(tool => {

                        const Icon = tool.icon;
                        const content = ar ? tool.ar : tool.en;

                        return (
                            <button
                                key={tool.id}
                                id={`smart-${tool.id}`}
                                type="button"
                                className="yt-smart-tool-card"
                                onClick={() => onSelect(tool.id)}
                            >
                                <div className="yt-smart-tool-top">

                                    <span className="yt-smart-tool-number">
                                        {tool.number}
                                    </span>

                                    <span className="yt-smart-tool-icon">
                                        <Icon
                                            size={27}
                                            strokeWidth={1.7}
                                            aria-hidden="true"
                                        />
                                    </span>

                                </div>

                                <h3>{content.title}</h3>

                                <p>{content.description}</p>

                                <span className="yt-smart-tool-link">
                                    {ar ? "اكتشف المزيد" : "Explore tool"}

                                    <ArrowUpRight
                                        size={18}
                                        aria-hidden="true"
                                    />
                                </span>

                            </button>
                        );
                    })}

                </div>

            </div>
        </section>
    );
}