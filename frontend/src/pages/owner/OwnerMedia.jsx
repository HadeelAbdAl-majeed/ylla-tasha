import { useEffect, useRef, useState } from "react";
import { useOwnerLanguage } from "../../hooks/useOwnerLanguage";
import { mediaText, mediaName } from "../../utils/ownerMediaPresentation";

import {
    Images, Image, Video, Star,
    Plus, Pencil, Trash2, Eye, RotateCcw,
} from "lucide-react";

import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

import DashboardStatCard from "../../components/dashboard/DashboardStatCard";
import ManagementModal from "../../components/management/ManagementModal";

import {
    getMediaBusinesses,
    getMediaServices,
    getMedia,
    createMedia,
    updateMedia,
    deleteMedia,
    setPrimaryMedia,
} from "../../services/ownerMediaService";

import {
    maxGallerySize,
    canManageMedia,
    makeMediaForm,
    validateMedia,
    mediaStatistics,
    filterGallery,
    validateMediaFile,
    validateMediaDimensions,
    canSetPrimary,
    galleryScopeValid,
    safeMediaUrl,
} from "../../utils/ownerMediaRules";

import { getApiError } from "../../utils/management";

const apiBase = import.meta.env.VITE_API_URL
    || "http://localhost:8000";

function MediaPreview({ media, large = false, ar, grid = false }) {
    const [failedUrl, setFailedUrl] = useState(null);
    const url = safeMediaUrl(media.url, apiBase);

    if (!url || failedUrl === url || media.media_type !== "image") {
        return (
            <div className="management-avatar" style={grid || large ? {width:"100%", height: grid ? 170 : 100, display:"grid", placeItems:"center", alignContent:"center", gap:6} : undefined} aria-label={mediaText(ar, media.media_type === "video" ? "Video record" : "Image unavailable")}>
                {media.media_type === "video"
                    ? <Video size={22} />
                    : <Image size={22} />}
                {(grid || large) && <span className="small">{mediaText(ar, media.media_type === "video" ? "Video record" : "Image unavailable")}</span>}
            </div>
        );
    }

    return (
        <img
            src={url}
            alt={mediaName(media.alt_text_en, media.alt_text_ar, ar) || mediaText(ar, "Gallery image")}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(url)}
            style={{
                width: large || grid ? "100%" : 80,
                height: large ? "auto" : grid ? 170 : 60,
                maxHeight: large ? 420 : grid ? 170 : 60,
                objectFit: large ? "contain" : "cover",
                borderRadius: 8,
            }}
        />
    );
}

function MediaForm({ media, businessId, serviceId, ar, t, onClose, onSaved }) {
    const editing = Boolean(media);

    const [form, setForm] = useState(() => makeMediaForm(media));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [decoded, setDecoded] = useState(null);
    const lock = useRef(false);

    const selectedFile = form.file;
    const fileError = selectedFile ? validateMediaFile(selectedFile) : "";
    const preview = decoded?.file === selectedFile ? decoded : null;
    const ready = editing || Boolean(preview?.url && !preview.error && !fileError);

    useEffect(() => {
        if (!selectedFile || validateMediaFile(selectedFile)) return;
        const url = URL.createObjectURL(selectedFile);
        const image = new window.Image();
        image.onload = () => {
            const error = validateMediaDimensions(image.naturalWidth, image.naturalHeight);
            setDecoded({file: selectedFile, url, error, width: image.naturalWidth, height: image.naturalHeight});
        };
        image.onerror = () => setDecoded({file: selectedFile, error: "Unable to read the selected image."});
        image.src = url;
        return () => {
            image.onload = null;
            image.onerror = null;
            URL.revokeObjectURL(url);
        };
    }, [selectedFile]);

    function change(name, value) {
        setForm(previous => ({ ...previous, [name]: value }));
        setError("");
    }

    async function submit(event) {
        event.preventDefault();

        if (lock.current || !ready) return;

        const validation = validateMedia(form, editing);

        if (validation) {
            setError(validation);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            if (editing) {
                await updateMedia(
                    businessId, serviceId, media.id, form
                );
            } else {
                await createMedia(businessId, serviceId, form);
            }

            onSaved(editing ? "Media updated." : "Image uploaded.");
        } catch (requestError) {
            setError(getApiError(requestError));
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    return (
        <ManagementModal
            title={t(editing ? "Edit Media" : "Upload Image")}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit} dir={ar ? "rtl" : "ltr"}>
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {t(error)}
                            </div>
                        )}

                        <fieldset disabled={busy}>
                            {!editing && (
                                <div className="mb-3">
                                    <label htmlFor="media-file" className="form-label">
                                        {t("Image *")}
                                    </label>

                                    <input
                                        id="media-file"
                                        type="file"
                                        className="form-control"
                                        accept=".jpg,.jpeg,.png,.webp"
                                        required
                                        onChange={event => {
                                            setDecoded(null);
                                            change(
                                                "file",
                                                event.target.files?.[0] ?? null
                                            );
                                        }}
                                    />

                                    <small className="text-muted">
                                        {t("Maximum 5 MB and 4096 x 4096 pixels.")}
                                    </small>
                                </div>
                            )}

                            {(fileError || preview?.error) && <div className="text-danger small mb-3" role="alert">{t(fileError || preview.error)}</div>}
                            {form.file && !fileError && !preview && <p className="text-muted small" role="status">{t("Checking image...")}</p>}
                            {preview?.url && !preview.error && (
                                <div className="mb-3">
                                <img
                                    src={preview.url}
                                    alt={t("Selected image preview")}
                                    className="img-fluid rounded mb-3"
                                    style={{ maxHeight: 280 }}
                                />
                                <div className="small text-muted">{preview.width} × {preview.height} px · {(form.file.size / 1024).toFixed(1)} KB</div>
                                </div>
                            )}

                            {editing && (
                                <div className="mb-3">
                                    <MediaPreview media={media} large ar={ar} />
                                </div>
                            )}

                            <div className="row g-3">
                                {[
                                    ["alt_text_en", "English Alternative Text"],
                                    ["alt_text_ar", "Arabic Alternative Text"],
                                ].map(([name, label]) => (
                                    <div className="col-md-6" key={name}>
                                        <label
                                            htmlFor={`media-${name}`}
                                            className="form-label"
                                        >
                                            {t(label)}
                                        </label>

                                        <input
                                            id={`media-${name}`}
                                            className="form-control"
                                            maxLength={255}
                                            dir={name === "alt_text_ar" ? "rtl" : "ltr"}
                                            value={form[name]}
                                            onChange={event =>
                                                change(name, event.target.value)
                                            }
                                        />
                                    </div>
                                ))}

                                <div className="col-md-6">
                                    <label
                                        htmlFor="media-order"
                                        className="form-label"
                                    >
                                        {t("Sort Order")}
                                    </label>

                                    <input
                                        id="media-order"
                                        className="form-control"
                                        type="number"
                                        min="0"
                                        max="4294967295"
                                        step="1"
                                        required
                                        value={form.sort_order}
                                        onChange={event =>
                                            change("sort_order", event.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            {(!editing || media.media_type === "image") && (
                                <div className="form-check mt-4">
                                    <input
                                        id="media-primary"
                                        className="form-check-input"
                                        type="checkbox"
                                        checked={form.is_primary}
                                        onChange={event =>
                                            change("is_primary", event.target.checked)
                                        }
                                    />

                                    <label
                                        htmlFor="media-primary"
                                        className="form-check-label"
                                    >
                                        {t("Set as primary image")}
                                    </label>

                                    <p className="small text-muted mt-2">
                                        {t("This replaces the current primary selection.")}
                                    </p>
                                </div>
                            )}
                        </fieldset>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="management-secondary-btn"
                            disabled={busy}
                            onClick={close}
                        >
                            {t("Cancel")}
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy || !ready}
                        >
                            {t(busy
                                ? "Saving..."
                                : editing ? "Save Changes" : "Upload Image")}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

export default function OwnerMedia() {
    const { ar } = useOwnerLanguage();
    const t = value => mediaText(ar, value);
    const [businesses, setBusinesses] = useState([]);
    const [businessId, setBusinessId] = useState("");
    const [serviceId, setServiceId] = useState("");
    const [services, setServices] = useState([]);
    const [records, setRecords] = useState([]);
    const [version, setVersion] = useState(0);
    const [loadingBusinesses, setLoadingBusinesses] = useState(true);
    const [loadingServices, setLoadingServices] = useState(false);
    const [loadingMedia, setLoadingMedia] = useState(false);
    const [businessError, setBusinessError] = useState("");
    const [serviceError, setServiceError] = useState("");
    const [mediaError, setMediaError] = useState("");
    const [notice, setNotice] = useState("");
    const [filter, setFilter] = useState("");
    const [search, setSearch] = useState("");
    const mutationLock = useRef(false);
    const [modal, setModal] = useState(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        getMediaBusinesses(controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;
                setBusinesses(data);
                setBusinessError("");
                setLoadingBusinesses(false);
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setBusinessError(getApiError(error));
                setLoadingBusinesses(false);
            });

        return () => controller.abort();
    }, [version]);

    useEffect(() => {
        if (!businessId) return;

        const controller = new AbortController();

        getMediaServices(businessId, controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;
                setServices(data);
                setServiceError("");
                setLoadingServices(false);
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setServiceError(getApiError(error));
                setLoadingServices(false);
            });

        return () => controller.abort();
    }, [businessId, version]);

    useEffect(() => {
        if (!businessId) return;

        const controller = new AbortController();

        getMedia(businessId, serviceId, controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;
                setRecords(data);
                setMediaError("");
                setLoadingMedia(false);
            })
            .catch(error => {
                if (controller.signal.aborted) return;
                setMediaError(getApiError(error));
                setLoadingMedia(false);
            });

        return () => controller.abort();
    }, [businessId, serviceId, version]);

    const business = businesses.find(
        item => String(item.id) === businessId
    );

    const loading =
        loadingBusinesses || loadingServices || loadingMedia;

    const error = businessError || serviceError || mediaError;

    const writable =
        !loading && !error && !busy && canManageMedia(business) && galleryScopeValid(business, serviceId, services);

    const statistics = mediaStatistics(loading || error ? [] : records);

    const visibleRecords = filterGallery(records, filter, search);

    function refresh() {
        setLoadingBusinesses(true);
        setLoadingServices(Boolean(businessId));
        setLoadingMedia(Boolean(businessId));
        setBusinessError("");
        setServiceError("");
        setMediaError("");
        setVersion(previous => previous + 1);
    }

    function changeBusiness(value) {
        setBusinessId(value);
        setServiceId("");
        setServices([]);
        setRecords([]);
        setNotice("");
        setServiceError("");
        setMediaError("");
        setLoadingServices(Boolean(value));
        setLoadingMedia(Boolean(value));
    }

    function changeService(value) {
        setServiceId(value);
        setRecords([]);
        setNotice("");
        setMediaError("");
        setLoadingMedia(true);
    }

    function saved(message) {
        setModal(null);
        setNotice(message);
        refresh();
    }

    async function remove(media) {
        if (!writable || mutationLock.current) return;

        mutationLock.current = true;
        setBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: t("Delete Media?"),
                text: t("This removes the selected media from the gallery."),
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: t("Delete"),
                cancelButtonText: t("Cancel"),
                confirmButtonColor: "#dc3545",
                focusCancel: true,
            });

            if (!confirmation.isConfirmed) return;

            await deleteMedia(businessId, serviceId, media.id);
            setNotice("Media deleted.");
            refresh();
        } catch (requestError) {
            await Swal.fire({
                icon: "error",
                title: t("Error"),
                text: t(getApiError(requestError)),
            });
            refresh();
        } finally {
            mutationLock.current = false;
            setBusy(false);
        }
    }

    async function makePrimary(media) {
        if (!writable || mutationLock.current || !canSetPrimary(media)) return;
        mutationLock.current = true;
        setBusy(true);
        try {
            await setPrimaryMedia(businessId, serviceId, media.id);
            setNotice("Primary image updated.");
            refresh();
        } catch (requestError) {
            await Swal.fire({icon:"error", title:t("Error"), text:t(getApiError(requestError))});
            refresh();
        } finally {
            mutationLock.current = false;
            setBusy(false);
        }
    }

    const cards = [
        ["Total Media", "total", Images, "green", "Gallery items"],
        ["Images", "images", Image, "gold", "Gallery images"],
        ["Videos", "videos", Video, "green", "Existing video records"],
        ["Primary Images", "primary", Star, "gold", "Primary gallery selection"],
    ];

    return (
        <div className="management-page" dir={ar ? "rtl" : "ltr"}>
            <header className="management-header">
                <div>
                    <h1>{t("Media Management")}</h1>
                    <p>{t("Manage your business and service galleries.")}</p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={!writable || records.length >= maxGallerySize}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    {t("Upload Image")}
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={t(label)}
                        value={statistics[key]}
                        icon={Icon}
                        color={color}
                        description={t(description)}
                    />
                ))}
            </div>

            {notice && (
                <div className="alert alert-success" role="status">
                    {t(notice)}
                </div>
            )}

            <section className="management-card">
                <div className="management-filters">
                    <select
                        className="form-select"
                        aria-label={t("Select business")}
                        value={businessId}
                        disabled={busy || Boolean(modal) || loadingBusinesses}
                        onChange={event => changeBusiness(event.target.value)}
                    >
                        <option value="">{t("Select Business")}</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {mediaName(item.name_en, item.name_ar, ar)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Select gallery")}
                        value={serviceId}
                        disabled={!businessId || loadingServices || busy || Boolean(modal)}
                        onChange={event => changeService(event.target.value)}
                    >
                        <option value="">{t("Business Gallery")}</option>

                        {services.map(item => (
                            <option key={item.id} value={item.id}>
                                {mediaName(item.name_en, item.name_ar, ar)}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label={t("Media type")}
                        value={filter}
                        onChange={event => setFilter(event.target.value)}
                    >
                        <option value="">{t("All Media")}</option>
                        <option value="image">{t("Images")}</option>
                        <option value="video">{t("Videos")}</option>
                    </select>

                    <input type="search" className="form-control" aria-label={t("Search gallery")} placeholder={t("Search gallery")} value={search} onChange={event => setSearch(event.target.value)} maxLength={255} />
                    <button
                        type="button"
                        className="management-secondary-btn"
                        disabled={busy || loading || Boolean(modal)}
                        onClick={refresh}
                    >
                        <RotateCcw size={16} />
                        {t("Refresh")}
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {t(error)}
                    </div>
                )}

                {business && !canManageMedia(business) && (
                    <div className="alert alert-warning">
                        {t("This gallery is read-only due to the business status.")}
                    </div>
                )}

                {businessId && !loading && !error && (
                    <div className="px-3 py-2 text-muted small">
                        {t("Gallery capacity")}: {records.length}/{maxGallerySize}
                    </div>
                )}

                {businessId && !loading && !error && records.length >= maxGallerySize && (
                    <div className="alert alert-info">{t("Gallery limit reached. Remove an item before uploading another image.")}</div>
                )}
                {businessId && !loading && !error && !galleryScopeValid(business, serviceId, services) && (
                    <div className="alert alert-warning">{t("This gallery is no longer available. Select another gallery.")}</div>
                )}
                <div className="p-3" aria-busy={loading}>
                    {loading || error || !businessId || !visibleRecords.length ? (
                        <div className="text-center py-4 text-muted" role="status">
                            {t(loading ? "Loading gallery..." : error ? "Unable to load gallery." :
                                !businessId ? "Select a business to view its gallery." : "No media found.")}
                        </div>
                    ) : (
                        <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(min(100%, 245px), 1fr))", gap:16}}>
                            {visibleRecords.map(item => (
                                <article key={item.id} className="management-card p-3" style={{minWidth:0}}>
                                    <MediaPreview media={item} grid ar={ar} />
                                    <div className="d-flex align-items-center justify-content-between gap-2 mt-3">
                                        <strong style={{overflowWrap:"anywhere"}}>{mediaName(item.alt_text_en, item.alt_text_ar, ar) || t("Untitled media")}</strong>
                                        {item.is_primary && <span className="management-badge success">{t("Primary")}</span>}
                                    </div>
                                    <p className="small text-muted mt-1 mb-3">#{item.id} · {t(item.media_type)} · {t("Sort Order")}: {item.sort_order}</p>
                                    <div className="d-flex flex-wrap align-items-center gap-2">
                                        <button type="button" className="management-action-btn" aria-label={t("View media")} title={t("View media")} onClick={() => setModal({mode:"view",media:item})}><Eye size={16}/></button>
                                        <button type="button" className="management-action-btn" disabled={!writable} aria-label={t("Edit media")} title={t("Edit media")} onClick={() => setModal({mode:"edit",media:item})}><Pencil size={16}/></button>
                                        <button type="button" className="management-action-btn danger" disabled={!writable} aria-label={t("Delete media")} title={t("Delete media")} onClick={() => remove(item)}><Trash2 size={16}/></button>
                                        {canSetPrimary(item) && <button type="button" className="management-secondary-btn" disabled={!writable} onClick={() => makePrimary(item)}><Star size={15}/>{t("Set primary")}</button>}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {modal?.mode === "view" && (
                <ManagementModal
                    title={t("Media Details")}
                    large
                    onClose={() => setModal(null)}
                >
                    {close => (
                        <>
                            <div className="modal-body" dir={ar ? "rtl" : "ltr"}>
                                <MediaPreview media={modal.media} large ar={ar} />

                                {[
                                    ["ID", modal.media.id],
                                    ["Type", modal.media.media_type],
                                    ["English Alternative Text", modal.media.alt_text_en],
                                    ["Arabic Alternative Text", modal.media.alt_text_ar],
                                    ["Sort Order", modal.media.sort_order],
                                    ["Primary", modal.media.is_primary ? "Yes" : "No"],
                                ].map(([label, value]) => (
                                    <div className="management-detail-row" key={label}>
                                        <strong>{t(label)}</strong>
                                        <span style={{overflowWrap:"anywhere"}}>{label === "Type" || label === "Primary" ? t(value) : value ?? "-"}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="modal-footer" dir={ar ? "rtl" : "ltr"}>
                                <button
                                    type="button"
                                    className="management-secondary-btn"
                                    onClick={close}
                                >
                                    {t("Close")}
                                </button>
                            </div>
                        </>
                    )}
                </ManagementModal>
            )}

            {(modal?.mode === "create" || modal?.mode === "edit") && (
                <MediaForm
                    media={modal.media}
                    ar={ar}
                    t={t}
                    businessId={businessId}
                    serviceId={serviceId}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}
