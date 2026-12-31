import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useAuth from "./useAuth";
import { canAccessPortal } from "../utils/authRules";
import { customerAuthPath } from "../utils/customerAuthRules.mjs";
import { favoriteIds } from "../utils/favoriteRules.mjs";
import { getFavoriteStatus, updateFavorite } from "../services/favoritesService";

export default function useExperienceFavorites(ids, type = "service") {
    const { user, loading } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const eligible = canAccessPortal(user, "customer");
    const idsKey = favoriteIds(ids).join(",");
    const key = eligible && idsKey ? user.id + ":" + type + ":" + idsKey : "";
    const [snapshot, setSnapshot] = useState({ key: "", status: "loading", ids: [] });
    const [retry, setRetry] = useState(0);
    const [mutation, setMutation] = useState({ key: "", busy: false, errorId: null });
    const lock = useRef(false);
    useEffect(() => {
        if (!key) return;
        const controller = new AbortController();
        getFavoriteStatus(idsKey.split(",").map(Number), controller.signal, type).then(saved => {
            if (!controller.signal.aborted) setSnapshot({ key, status: "ready", ids: saved });
        }).catch(() => {
            if (!controller.signal.aborted) setSnapshot({ key, status: "error", ids: [] });
        });
        return () => controller.abort();
    }, [key, idsKey, retry, type]);
    const status = loading ? "loading" : !user ? "guest" : !eligible ? "restricted" :
        snapshot.key === key ? snapshot.status : "loading";
    const busy = mutation.key === key && mutation.busy;
    async function toggle(id) {
        if (status === "guest") {
            navigate(customerAuthPath("login", location.pathname + location.search, location.state?.returnTo));
            return;
        }
        if (status === "error") {
            setSnapshot({ key, status: "loading", ids: [] });
            setRetry(v => v + 1);
            return;
        }
        if (lock.current || status !== "ready" || !favoriteIds(ids).includes(Number(id))) return;
        lock.current = true;
        const next = !snapshot.ids.includes(Number(id));
        setMutation({ key, busy: true, errorId: null });
        try {
            await updateFavorite(type, id, next);
            setSnapshot(previous => previous.key === key ? { ...previous, ids: next ? favoriteIds([...previous.ids, Number(id)]) : previous.ids.filter(value => value !== Number(id)) } : previous);
            setMutation({ key, busy: false, errorId: null });
        } catch {
            // The server result may be uncertain; re-read membership before allowing another toggle.
            setMutation({ key, busy: false, errorId: Number(id) });
            setSnapshot(previous => previous.key === key ? { key, status: "loading", ids: [] } : previous);
            setRetry(v => v + 1);
        } finally { lock.current = false; }
    }
    return { status, busy, saved: status === "ready" ? snapshot.ids : [], errorId: mutation.key === key ? mutation.errorId : null, toggle };
}
