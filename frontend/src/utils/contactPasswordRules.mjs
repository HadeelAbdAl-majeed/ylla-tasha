export const emptyContactPasswords = () => ({ "/email": "", "/phone": "" });
export function isContactChange(suffix) { return suffix === "/email" || suffix === "/phone"; }

// Match the existing backend confirmation requirement; never trim passwords.
export function validContactPassword(value) {
    return typeof value === "string" && value.length > 0 &&
        new TextEncoder().encode(value).length <= 72;
}

export function contactPasswordError(response) {
    return response?.status === 422 && Boolean(response.data?.errors?.current_password);
}
