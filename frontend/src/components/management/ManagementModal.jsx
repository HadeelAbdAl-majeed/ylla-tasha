import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import useDashboardLanguage from "../../hooks/useDashboardLanguage";

export default function ManagementModal({
  title,
  children,
  onClose,
  large = false,
  busy = false,
  language: requestedLanguage,
}) {
  const portalLanguage = useDashboardLanguage();
  const language = requestedLanguage ?? portalLanguage;
  const titleId = useId();
  const modalId = useId();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;

    document.body.style.overflow = "hidden";

    const dialog = document.getElementById(modalId);

    dialog?.focus();

    function handleKeyDown(event) {
      if (event.key !== "Tab" || !dialog) return;

      const elements = Array.from(
        dialog.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]'
        )
      ).filter((element) => element.getClientRects().length > 0);

      if (!elements.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (event.shiftKey) {
        if (
          document.activeElement === first ||
          document.activeElement === dialog
        ) {
          event.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        document.activeElement === dialog
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    dialog?.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;

      dialog?.removeEventListener("keydown", handleKeyDown);

      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };
  }, [modalId]);

  function close() {
    if (!busy) {
      onClose();
    }
  }

  return createPortal(
    <>
      <div className="modal-backdrop show" />

      <div
        id={modalId}
        className="modal show d-block"
        lang={language}
        dir={language === "ar" ? "rtl" : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div
          className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${large ? "modal-lg" : ""}`}
        >
          <div className="modal-content management-modal">

            <div className="modal-header">

              <h5 className="modal-title" id={titleId}>
                {title}
              </h5>

              <button
                type="button"
                className="btn-close"
                aria-label={language === "ar" ? "إغلاق" : "Close"}
                disabled={busy}
                onClick={close}
              />

            </div>

            {typeof children === "function" ? children(close) : children}

          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
