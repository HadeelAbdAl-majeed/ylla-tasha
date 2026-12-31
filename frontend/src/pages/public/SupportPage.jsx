import { Link, useOutletContext } from "react-router-dom";
import { governoratePhotos } from "../../utils/governoratePhotos.mjs";
import { photoAttributions } from "../../utils/photoAttributions.mjs";
import { supportContent } from "../../utils/supportContent.mjs";
import "../../styles/public/pages/support.css";

const paths = {help:"/help",contact:"/contact",privacy:"/privacy",terms:"/terms",cancellation:"/cancellation-policy"};
function PhotoAttributionRegistry({ar}) {
    return <section className="yt-support-photo-attributions" aria-labelledby="photo-attributions-title">
        <h2 id="photo-attributions-title">{ar ? "نسب الصور المرجعية" : "Reference photo attribution"}</h2>
        <p>{ar ? "الصور المرجعية مرخصة ومصدرها ويكيميديا كومنز. لا تدل على شراكة مع أي جهة ظاهرة فيها." : "Reference photographs are licensed via Wikimedia Commons and do not imply affiliation with depicted venues."}</p>
        {photoAttributions.map(group => <details key={group.nameEn}>
            <summary>{ar ? group.nameAr : group.nameEn}</summary>
            <ul>{group.photos.map(photo => <li key={photo.source}>
                <a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.title}</a>{" — "}{photo.artist || "Wikimedia Commons"}{" · "}
                {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a> : photo.license}
            </li>)}</ul>
        </details>)}
    </section>;
}
function GovernoratePhotoCredits({ar}) {
    return <section className="yt-support-photo-attributions">
        <h2>{ar ? "نسب صور المحافظات" : "Destination photo credits"}</h2>
        <details><summary>{ar ? "المصورون والتراخيص" : "Photographers and licences"}</summary>
            <ul>{governoratePhotos.map(photo => <li key={photo.key}>
                <a href={photo.source} target="_blank" rel="noopener noreferrer">{ar ? photo.landmarkAr : photo.landmarkEn}</a>{" — "}{photo.artist || "Wikimedia Commons"}{" · "}
                {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a> : photo.license}
                {photo.resized && (ar ? " (تم تصغير الصورة)" : " (resized)")}
                {" · "}{ar ? "عرض مقتص داخل البطاقة" : "cropped in card display"}
            </li>)}</ul>
        </details>
    </section>;
}
export default function SupportPage({kind}) {
    const {language} = useOutletContext();
    const ar = language === "ar";
    const page = supportContent[kind];
    return <section className="yt-support-page">
        <header className="yt-support-hero"><Link to="/">{ar?"الرئيسية":"Home"}</Link><h1>{page[ar?1:0]}</h1><p>{page[ar?3:2]}</p></header>
        <div className="yt-support-layout">
            <nav aria-label={ar?"الدعم والسياسات":"Support and policies"} className="yt-support-nav">{Object.entries(paths).map(([key,path])=><Link key={key} to={path} aria-current={key===kind?"page":undefined}>{supportContent[key][ar?1:0]}</Link>)}</nav>
            <div className="yt-support-content">{page[4].map(([en,arabic,body,translation,to,label,labelAr])=>kind==="help"?<details key={en}><summary>{ar?arabic:en}</summary><p>{ar?translation:body}</p>{to&&<Link to={to}>{ar?labelAr:label}</Link>}</details>:<section key={en}><h2>{ar?arabic:en}</h2><p>{ar?translation:body}</p>{to&&<Link to={to}>{ar?labelAr:label}</Link>}</section>)}{kind==="terms"&&<PhotoAttributionRegistry ar={ar}/>} {kind==="terms"&&<GovernoratePhotoCredits ar={ar}/>}</div>
        </div>
    </section>;
}
