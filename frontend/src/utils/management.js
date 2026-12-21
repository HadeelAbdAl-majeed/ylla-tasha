export function formatLabel(value) {
  return String(value ?? "-")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatDate(value) {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getApiError(error) {
  const response = error.response?.data;

  if (response?.errors) {
    return Object.values(response.errors).flat().join(" ");
  }

  return response?.message ??
    "Something went wrong. Please try again.";
}
