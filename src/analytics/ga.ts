import ReactGA from "react-ga4";

const GA_MEASUREMENT_ID = import.meta.env.GA_MEASUREMENT_ID;
let isInitialized = false;
const campaignParameterPattern = /^utm_[a-z0-9_]+$/i;
const campaignParameters = new Set(["gclid", "dclid", "gbraid", "wbraid", "fbclid"]);

export const getSafePagePath = (path: string) => {
  const url = new URL(path, window.location.origin);
  const safeParameters = new URLSearchParams();

  url.searchParams.forEach((value, key) => {
    const isCampaignParameter =
      campaignParameterPattern.test(key) || campaignParameters.has(key.toLowerCase());
    const containsPersonalData = value.includes("@") || /^\+?[\d\s().-]{7,}$/.test(value);
    if (isCampaignParameter && !containsPersonalData) {
      safeParameters.append(key, value);
    }
  });

  const search = safeParameters.toString();
  return `${url.pathname}${search ? `?${search}` : ""}`;
};

export const getSafeAnalyticsLink = (link: string) => {
  const url = new URL(link);
  url.search = "";
  url.hash = "";
  return url.href;
};

export const initializeGA = () => {
  if (isInitialized) return;

  if (!GA_MEASUREMENT_ID) {
    console.warn("Google Analytics Measurement ID is missing.");
    return;
  }

  const debugMode = new URLSearchParams(window.location.search).get("ga_debug") === "1";
  ReactGA.initialize(GA_MEASUREMENT_ID, {
    gaOptions: {
      send_page_view: false,
      ...(debugMode ? { debug_mode: true } : {}),
    },
  });
  isInitialized = true;
};

export const isGAConfigured = () => Boolean(GA_MEASUREMENT_ID);

export const trackPageView = (path: string) => {
  if (!GA_MEASUREMENT_ID) return;

  const safePagePath = getSafePagePath(path);
  ReactGA.event("page_view", {
    page_location: new URL(safePagePath, window.location.origin).href,
    page_path: safePagePath,
    page_title: document.title,
  });
};
