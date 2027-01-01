import { useState, useEffect, useCallback } from "react";
import AuthContext from "./AuthContext";

import {
    login as loginRequest,
    logout as logoutRequest,
    restoreSession,
} from "../services/authService";

import { getUserPortal } from "../utils/authRules";
import { mergeProfileAvatar } from "../utils/profileAvatarRules.mjs";

const guestState = {
    user: null,
    loading: false,
    sessionError: "",
};

export default function AuthProvider({ children }) {
    const [auth, setAuth] = useState({
        ...guestState,
        loading: true,
    });

    useEffect(() => {
        const controller = new AbortController();

        async function checkAuth() {
            try {
                const user = await restoreSession(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setAuth({
                        ...guestState,
                        user,
                    });
                }
            } catch {
                if (!controller.signal.aborted) {
                    setAuth({
                        ...guestState,
                        sessionError:
                            "Unable to verify your session.",
                    });
                }
            }
        }

        checkAuth();

        return () => controller.abort();
    }, []);

    async function login(formData, portal = "admin") {
        try {
            const user = await loginRequest(
                formData,
                portal
            );

            setAuth({
                ...guestState,
                user,
            });

            return user;
        } catch (error) {
            try {
                const user = await restoreSession();

                setAuth({
                    ...guestState,
                    user,
                });
            } catch {
                setAuth({
                    ...guestState,
                    sessionError:
                        "Unable to verify your session.",
                });
            }

            throw error;
        }
    }

    async function logout() {
        const portal = getUserPortal(auth.user);

        if (!portal) {
            throw new Error("Invalid authentication session.");
        }

        try {
            await logoutRequest(portal);
        } catch (error) {
            if (error.response?.status !== 401) {
                throw error;
            }
        }

        setAuth({ ...guestState });
    }

    // The saved profile response is authoritative for the photo.
    // Preserve identity/authorization fields and avoid a second request that could fail.
    const syncProfileAvatar = useCallback(profile => {
        setAuth(previous => {
            const user = mergeProfileAvatar(previous.user, profile);
            return user === previous.user ? previous : { ...previous, user };
        });
    }, []);

    return (
        <AuthContext.Provider
            value={{
                ...auth,
                login,
                logout,
                syncProfileAvatar,
                refreshProfile: async () => {
                    const user = await restoreSession();
                    setAuth({ ...guestState, user });
                    return user;
                },
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}