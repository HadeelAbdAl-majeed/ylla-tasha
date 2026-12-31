import { createContext, useContext } from "react";
export const OwnerLanguageContext = createContext({ language: "en", ar: false, setLanguage: () => {} });
export function useOwnerLanguage() { return useContext(OwnerLanguageContext); }
