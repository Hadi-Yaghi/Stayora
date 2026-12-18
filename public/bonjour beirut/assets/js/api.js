export const DEMO_MODE = false;

const API_BASE_URL = "/api";

export class ApiError extends Error {
    constructor(message, status, data = {}) {
        super(message);

        this.name = "ApiError";
        this.status = status;
        this.data = data;
        this.errors = data.errors || {};
    }
}

function getCookie(name) {
    const cookie = document.cookie
        .split("; ")
        .find(item => item.startsWith(`${name}=`));

    return cookie
        ? decodeURIComponent(cookie.substring(name.length + 1))
        : null;
}

export async function initializeCsrf() {
    const response = await fetch("/sanctum/csrf-cookie", {
        method: "GET",
        credentials: "same-origin",
        headers: {
            Accept: "application/json"
        }
    });

    if (!response.ok) {
        throw new ApiError(
            "Unable to initialize secure session.",
            response.status
        );
    }
}

export async function apiRequest(
    endpoint,
    options = {},
    retry = true
) {
    const method = (options.method || "GET").toUpperCase();

    const headers = new Headers(options.headers || {});

    headers.set("Accept", "application/json");

    let body = options.body;

    const requiresCsrf = !["GET", "HEAD", "OPTIONS"]
        .includes(method);

    if (requiresCsrf) {
        if (!getCookie("XSRF-TOKEN")) {
            await initializeCsrf();
        }

        const token = getCookie("XSRF-TOKEN");

        if (!token) {
            throw new ApiError("CSRF token unavailable.", 419);
        }

        headers.set("X-XSRF-TOKEN", token);
    }

    if (body instanceof FormData) {
        headers.delete("Content-Type");
    } else if (body !== undefined && body !== null) {
        headers.set("Content-Type", "application/json");

        if (typeof body !== "string") {
            body = JSON.stringify(body);
        }
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        method,
        headers,
        body,
        credentials: "same-origin"
    });

    if (response.status === 419 && requiresCsrf && retry) {
        await initializeCsrf();

        return apiRequest(endpoint, options, false);
    }

    const text = await response.text();

    let data = {};

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            throw new ApiError(
                "Invalid server response.",
                response.status
            );
        }
    }

    if (!response.ok) {
        throw new ApiError(
            data.message || "Request failed.",
            response.status,
            data
        );
    }

    return data;
}


// Authentication

export async function login(credentials) {
    return apiRequest("/auth/login", {
        method: "POST",
        body: credentials
    });
}

export async function register(userData) {
    return apiRequest("/auth/register", {
        method: "POST",
        body: userData
    });
}

export async function logout() {
    return apiRequest("/auth/logout", {
        method: "POST"
    });
}

export async function getCurrentUser() {
    return apiRequest("/auth/me");
}


// Account verification

export async function verifyEmail(code) {
    return apiRequest("/auth/verify-email", {
        method: "POST",
        body: { code }
    });
}

export async function resendVerificationCode() {
    return apiRequest("/auth/resend-code", {
        method: "POST"
    });
}


// Public rooms

export async function listRooms(filters = {}) {
    const params = new URLSearchParams(filters);

    const query = params.toString();

    const data = await apiRequest(
        `/rooms${query ? `?${query}` : ""}`
    );

    return data.rooms || [];
}

export async function getRoom(id) {
    try {
        const data = await apiRequest(`/rooms/${id}`);

        return data.room;
    } catch (error) {
        if (error.status === 404) {
            return null;
        }

        throw error;
    }
}

export async function getAvailableRooms(filters) {
    const params = new URLSearchParams(filters);

    const data = await apiRequest(
        `/rooms/available?${params.toString()}`
    );

    return data.rooms || [];
}
