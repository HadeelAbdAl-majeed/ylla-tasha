import useAdminCatalogLanguage from "./useAdminCatalogLanguage";
import { useOwnerLanguage } from "./useOwnerLanguage";

// Only one portal provider is active at a time.
export default function useDashboardLanguage() {
    const admin = useAdminCatalogLanguage();
    const owner = useOwnerLanguage();
    return admin.language === "ar" || owner.ar ? "ar" : "en";
}
