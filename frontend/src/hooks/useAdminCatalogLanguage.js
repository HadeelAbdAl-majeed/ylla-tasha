import { createContext, useContext } from "react";

export const AdminLanguageContext = createContext({
    language: "en", toggleLanguage: () => {},
});

export default function useAdminCatalogLanguage() {
    return useContext(AdminLanguageContext);
}
