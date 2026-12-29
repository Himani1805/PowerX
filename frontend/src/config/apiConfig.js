const LOCAL_API_URL = "http://localhost:8000/api/v1";
const PRODUCTION_API_URL = "https://powerx-v3pk.onrender.com/api/v1";

const trimTrailingSlash = (value) => value.replace(/\/+$/, "");

const isLocalUrl = (value = "") => /localhost|127\.0\.0\.1/i.test(value);

const envApiUrl = import.meta.env.VITE_API_URL;
const envSocketUrl = import.meta.env.VITE_SOCKET_URL;
const defaultApiUrl = import.meta.env.PROD ? PRODUCTION_API_URL : LOCAL_API_URL;

const resolvedApiUrl =
  import.meta.env.PROD && isLocalUrl(envApiUrl)
    ? PRODUCTION_API_URL
    : envApiUrl || defaultApiUrl;

export const apiBaseUrl = trimTrailingSlash(resolvedApiUrl);

const derivedSocketUrl = apiBaseUrl.replace(/\/api\/v\d+$/, "");
const resolvedSocketUrl =
  import.meta.env.PROD && isLocalUrl(envSocketUrl)
    ? derivedSocketUrl
    : envSocketUrl || derivedSocketUrl;

export const socketUrl = trimTrailingSlash(resolvedSocketUrl);
