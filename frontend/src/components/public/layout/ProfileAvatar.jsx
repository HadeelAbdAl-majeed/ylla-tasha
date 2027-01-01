import { useState } from "react";
import { UserRound } from "lucide-react";
import api from "../../../services/api";
import { profileAvatarUrl } from "../../../utils/profileAvatarRules.mjs";
import "../../../styles/public/components/profile-avatar.css";

function AvatarImage({url,variant,label}) {
    const [failed,setFailed] = useState(false);
    const showPhoto = Boolean(url && !failed);
    return <span className={`yt-profile-avatar yt-profile-avatar--${variant}${showPhoto?" has-photo":""}`}
        role={label?"img":undefined} aria-label={label} aria-hidden={label?undefined:true}>
        {showPhoto
            ? <img src={url} alt="" onError={()=>setFailed(true)} />
            : <UserRound size={variant==="settings"?34:21} aria-hidden="true" />}
    </span>;
}

export default function ProfileAvatar({user, variant="navbar", label}) {
    const url = profileAvatarUrl(user?.avatar,api.defaults.baseURL);
    // A replacement path creates a fresh image; a failed old image cannot block it.
    return <AvatarImage key={url||"no-avatar"} url={url} variant={variant} label={label}/>;
}
