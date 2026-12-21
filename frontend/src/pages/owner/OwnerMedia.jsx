import { useEffect, useRef, useState } from "react";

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
} from "../../services/ownerMediaService";

import {
    maxGallerySize,
    canManageMedia,
    makeMediaForm,
    validateMedia,
    mediaStatistics,
    sortMedia,
    safeMediaUrl,
} from "../../utils/ownerMediaRules";

import { getApiError } from "../../utils/management";

const apiBase = import.meta.env.VITE_API_URL
    || "http://localhost:8000";

function MediaPreview({ media, large = false }) {
    const [failed, setFailed] = useState(false);
    const url = safeMediaUrl(media.url, apiBase);

    if (!url || failed || media.media_type !== "image") {
        return (
            <div className="management-avatar">
                {media.media_type === "video"
                    ? <Video size={22} />
                    : <Image size={22} />}
            </div>
        );
    }

    return (
        <img
            src={url}
            alt={media.alt_text_en || media.alt_text_ar || "Gallery image"}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            style={{
                width: large ? "100%" : 80,
                height: large ? "auto" : 60,
                maxHeight: large ? 420 : 60,
                objectFit: large ? "contain" : "cover",
                borderRadius: 8,
            }}
        />
    );
}

function MediaForm({ media, businessId, serviceId, onClose, onSaved }) {
    const editing = Boolean(media);

    const [form, setForm] = useState(() => makeMediaForm(media));
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [preview, setPreview] = useState("");
    const lock = useRef(false);

    useEffect(() => {
        if (!form.file) return;

        const url = URL.createObjectURL(form.file);

        const image = new window.Image();

        image.onload = () => setPreview(url);

        image.onerror = () => {
            setError("Unable to read the selected image.");
        };

        image.src = url;

        return () => {
            image.onload = null;
            image.onerror = null;
            URL.revokeObjectURL(url);
        };
    }, [form.file]);

    function change(name, value) {
        setForm(previous => ({ ...previous, [name]: value }));
        setError("");
    }

    async function submit(event) {
        event.preventDefault();

        if (lock.current) return;

        const validation = validateMedia(form, editing);

        if (validation) {
            setError(validation);
            return;
        }

        lock.current = true;
        setBusy(true);
        setError("");

        try {
            if (!editing) {
                const bitmap = await createImageBitmap(form.file);

                const tooLarge =
                    bitmap.width > 4096 || bitmap.height > 4096;

                bitmap.close();

                if (tooLarge) {
                    setError("Maximum image dimensions are 4096 x 4096.");
                    return;
                }
            }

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
            title={editing ? "Edit Media" : "Upload Image"}
            onClose={onClose}
            busy={busy}
            large
        >
            {close => (
                <form onSubmit={submit}>
                    <div className="modal-body">
                        {error && (
                            <div className="alert alert-danger" role="alert">
                                {error}
                            </div>
                        )}

                        <fieldset disabled={busy}>
                            {!editing && (
                                <div className="mb-3">
                                    <label htmlFor="media-file" className="form-label">
                                        Image *
                                    </label>

                                    <input
                                        id="media-file"
                                        type="file"
                                        className="form-control"
                                        accept=".jpg,.jpeg,.png,.webp"
                                        required
                                        onChange={event => {
                                            setPreview("");
                                            change(
                                                "file",
                                                event.target.files?.[0] ?? null
                                            );
                                        }}
                                    />

                                    <small className="text-muted">
                                        Maximum 5 MB and 4096 x 4096 pixels.
                                    </small>
                                </div>
                            )}

                            {preview && form.file && (
                                <img
                                    src={preview}
                                    alt="Selected image preview"
                                    className="img-fluid rounded mb-3"
                                    style={{ maxHeight: 280 }}
                                />
                            )}

                            {editing && (
                                <div className="mb-3">
                                    <MediaPreview media={media} large />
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
                                            {label}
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
                                        Sort Order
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
                                        Set as primary image
                                    </label>

                                    <p className="small text-muted mt-2">
                                        This replaces the current primary selection.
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
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="management-primary-btn"
                            disabled={busy}
                        >
                            {busy
                                ? "Saving..."
                                : editing ? "Save Changes" : "Upload Image"}
                        </button>
                    </div>
                </form>
            )}
        </ManagementModal>
    );
}

export default function OwnerMedia() {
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
        !loading && !error && !busy && canManageMedia(business);

    const statistics = mediaStatistics(records);

    const visibleRecords = sortMedia(records).filter(
        item => !filter || item.media_type === filter
    );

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
        if (!writable) return;

        setBusy(true);

        try {
            const confirmation = await Swal.fire({
                title: "Delete Media?",
                text: "This removes the selected media from the gallery.",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Delete",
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
                title: "Error",
                text: getApiError(requestError),
            });
        } finally {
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
        <div className="management-page">
            <header className="management-header">
                <div>
                    <h1>Media Management</h1>
                    <p>Manage your business and service galleries.</p>
                </div>

                <button
                    type="button"
                    className="management-primary-btn"
                    disabled={!writable || records.length >= maxGallerySize}
                    onClick={() => setModal({ mode: "create" })}
                >
                    <Plus size={18} />
                    Upload Image
                </button>
            </header>

            <div className="dashboard-statistics">
                {cards.map(([label, key, Icon, color, description]) => (
                    <DashboardStatCard
                        key={key}
                        label={label}
                        value={statistics[key]}
                        icon={Icon}
                        color={color}
                        description={description}
                    />
                ))}
            </div>

            {notice && (
                <div className="alert alert-success" role="status">
                    {notice}
                </div>
            )}

            <section className="management-card">
                <div className="management-filters">
                    <select
                        className="form-select"
                        aria-label="Select business"
                        value={businessId}
                        disabled={busy || loadingBusinesses}
                        onChange={event => changeBusiness(event.target.value)}
                    >
                        <option value="">Select Business</option>

                        {businesses.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Select gallery"
                        value={serviceId}
                        disabled={!businessId || loadingServices || busy}
                        onChange={event => changeService(event.target.value)}
                    >
                        <option value="">Business Gallery</option>

                        {services.map(item => (
                            <option key={item.id} value={item.id}>
                                {item.name_en}
                            </option>
                        ))}
                    </select>

                    <select
                        className="form-select"
                        aria-label="Media type"
                        value={filter}
                        onChange={event => setFilter(event.target.value)}
                    >
                        <option value="">All Media</option>
                        <option value="image">Images</option>
                        <option value="video">Videos</option>
                    </select>

                    <button
                        type="button"
                        className="management-secondary-btn"
                        disabled={busy || loading}
                        onClick={refresh}
                    >
                        <RotateCcw size={16} />
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                {business && !canManageMedia(business) && (
                    <div className="alert alert-warning">
                        This gallery is read-only due to the business status.
                    </div>
                )}

                {businessId && !loading && !error && (
                    <div className="px-3 py-2 text-muted small">
                        Gallery capacity: {records.length}/{maxGallerySize}
                    </div>
                )}

                <div className="table-responsive">
                    <table className="table management-table">
                        <thead>
                            <tr>
                                {[
                                    "ID", "Preview", "Type",
                                    "Alternative Text", "Sort Order",
                                    "Primary", "Actions",
                                ].map(label => (
                                    <th scope="col" key={label}>{label}</th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading || error || !businessId || !visibleRecords.length ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-4 text-muted">
                                        {loading ? "Loading gallery..."
                                            : error ? "Unable to load gallery."
                                            : !businessId ? "Select a business to view its gallery."
                                            : "No media found."}
                                    </td>
                                </tr>
                            ) : visibleRecords.map(item => (
                                <tr key={item.id}>
                                    <td>{item.id}</td>
                                    <td><MediaPreview media={item} /></td>
                                    <td className="text-capitalize">{item.media_type}</td>

                                    <td>
                                        <strong>{item.alt_text_en || "-"}</strong>
                                        <div dir="rtl" className="small text-muted">
                                            {item.alt_text_ar}
                                        </div>
                                    </td>

                                    <td>{item.sort_order}</td>

                                    <td>
                                        <span className={`management-badge ${
                                            item.is_primary ? "success" : "neutral"
                                        }`}>
                                            {item.is_primary ? "Primary" : "No"}
                                        </span>
                                    </td>

                                    <td>
                                        <div className="d-flex gap-2">
                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                aria-label="View media"
                                                title="View media"
                                                onClick={() =>
                                                    setModal({ mode: "view", media: item })
                                                }
                                            >
                                                <Eye size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn"
                                                aria-label="Edit media"
                                                title="Edit media"
                                                disabled={!writable}
                                                onClick={() =>
                                                    setModal({ mode: "edit", media: item })
                                                }
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                type="button"
                                                className="management-action-btn danger"
                                                aria-label="Delete media"
                                                title="Delete media"
                                                disabled={!writable}
                                                onClick={() => remove(item)}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {modal?.mode === "view" && (
                <ManagementModal
                    title="Media Details"
                    large
                    onClose={() => setModal(null)}
                >
                    {close => (
                        <>
                            <div className="modal-body">
                                <MediaPreview media={modal.media} large />

                                {[
                                    ["ID", modal.media.id],
                                    ["Type", modal.media.media_type],
                                    ["English Alternative Text", modal.media.alt_text_en],
                                    ["Arabic Alternative Text", modal.media.alt_text_ar],
                                    ["Sort Order", modal.media.sort_order],
                                    ["Primary", modal.media.is_primary ? "Yes" : "No"],
                                ].map(([label, value]) => (
                                    <div className="management-detail-row" key={label}>
                                        <strong>{label}</strong>
                                        <span>{value ?? "-"}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="management-secondary-btn"
                                    onClick={close}
                                >
                                    Close
                                </button>
                            </div>
                        </>
                    )}
                </ManagementModal>
            )}

            {(modal?.mode === "create" || modal?.mode === "edit") && (
                <MediaForm
                    media={modal.media}
                    businessId={businessId}
                    serviceId={serviceId}
                    onClose={() => setModal(null)}
                    onSaved={saved}
                />
            )}
        </div>
    );
}