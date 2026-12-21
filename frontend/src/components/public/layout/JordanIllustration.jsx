export default function JordanIllustration() {
    return (
        <div
            className="yt-jordan-illustration"
            aria-hidden="true"
        >
            <svg
                viewBox="0 0 1440 220"
                xmlns="http://www.w3.org/2000/svg"
                preserveAspectRatio="xMidYMax slice"
            >
                <circle
                    cx="1080"
                    cy="75"
                    r="42"
                    fill="#EACB78"
                    opacity=".65"
                />

                <path
                    d="M0 165 Q170 65 340 155 T680 145 T1020 150 T1440 125 V220 H0Z"
                    fill="#DFE5CB"
                />

                <path
                    d="M0 190 Q190 110 390 180 T780 170 T1150 170 T1440 155 V220 H0Z"
                    fill="#A9BD98"
                />

                {/* Jerash columns */}

                <g fill="#D4B88D">

                    <rect x="95" y="72" width="180" height="14" rx="2" />

                    <rect x="108" y="59" width="154" height="10" />

                    <path d="M105 59 L185 20 L265 59 Z" />

                    {[112, 158, 204, 250].map(x => (
                        <g key={x}>

                            <rect x={x - 5} y="88" width="22" height="10" />

                            <rect x={x} y="98" width="12" height="88" />

                            <rect x={x - 6} y="186" width="24" height="9" />

                        </g>
                    ))}

                    <rect x="92" y="195" width="188" height="9" />

                    <rect x="82" y="204" width="208" height="8" />

                </g>

                {/* Amman buildings */}

                <g fill="#C8AE87">

                    <rect x="430" y="130" width="70" height="80" rx="2" />

                    <rect x="505" y="105" width="80" height="105" rx="2" />

                    <rect x="590" y="145" width="62" height="65" rx="2" />

                    <rect x="657" y="118" width="75" height="92" rx="2" />

                    <rect x="737" y="152" width="65" height="58" rx="2" />

                    <rect x="807" y="135" width="75" height="75" rx="2" />

                </g>

                <g fill="#8C9E83">

                    {[450, 475, 525, 550, 675, 700, 827, 852].map(x => (
                        <g key={x}>
                            <rect x={x} y="157" width="10" height="15" rx="1" />
                            <rect x={x} y="182" width="10" height="15" rx="1" />
                        </g>
                    ))}

                </g>

                {/* Citadel-inspired dome */}

                <g fill="#C2A77E">

                    <rect x="910" y="119" width="110" height="91" />

                    <path d="M915 119 Q965 34 1015 119 Z" />

                    <rect x="960" y="54" width="10" height="14" />

                    <path
                        d="M951 210 V166 Q965 145 979 166 V210Z"
                        fill="#7C9274"
                    />

                </g>

                {/* Jordan flag */}

                <g transform="translate(1190 42)">

                    <path
                        d="M0 0 V166"
                        stroke="#526D51"
                        strokeWidth="4"
                        strokeLinecap="round"
                    />

                    <rect x="3" y="0" width="90" height="18" fill="#202820" />

                    <rect x="3" y="18" width="90" height="18" fill="#FFFFFF" />

                    <rect x="3" y="36" width="90" height="18" fill="#176B3A" />

                    <path d="M3 0 L48 27 L3 54 Z" fill="#C93639" />

                    <path
                        d="M18 20 L20 24 L25 23 L23 27 L26 31 L21 31 L18 35 L16 31 L11 31 L14 27 L12 23 L17 24Z"
                        fill="#FFFFFF"
                    />

                </g>

                {/* Foreground landscape */}

                <path
                    d="M0 211 Q180 187 360 211 T720 210 T1080 208 T1440 200 V220 H0Z"
                    fill="#0B392D"
                />

                {[35, 340, 390, 1100, 1340, 1400].map((x, index) => (
                    <g
                        key={x}
                        transform={`translate(${x} ${index % 2 === 0 ? 160 : 175})`}
                    >
                        <rect x="-2" y="15" width="4" height="44" fill="#526D51" />

                        <ellipse cx="0" cy="10" rx="13" ry="26" fill="#527B54" />

                    </g>
                ))}

            </svg>
        </div>
    );
}