import ReactGA from "react-ga4";
import { isGAConfigured } from "./ga";

export type AnalyticsLocation = string;
export type CurrencyCode = string;
export type ContactMethod = "email" | "phone" | "whatsapp" | "other";

type AnalyticsEventParameters = {
  download_click: { platform: string; location: AnalyticsLocation };
  support_click: { location: AnalyticsLocation };
  support_amount_select: { amount: number; currency: CurrencyCode };
  begin_checkout: { value: number; currency: CurrencyCode };
  purchase: {
    transaction_id: string;
    value: number;
    currency: CurrencyCode;
    items: Array<{ item_name: "Support Ziona" }>;
  };
  contact_click: { method: ContactMethod; location: AnalyticsLocation };
  generate_lead: { form_name: string };
  section_view: { section_id: string };
  social_click: { network: string; link: string; location: AnalyticsLocation };
  outbound_click: { link: string; link_domain: string };
  scroll: { percent_scrolled: 25 | 50 | 75 | 90 };
  cta_click: { cta_text: string; location: AnalyticsLocation };
  video_play: { video_id: string };
};

const sentPurchaseIds = new Set<string>();

const sendEvent = <EventName extends keyof AnalyticsEventParameters>(
  eventName: EventName,
  parameters: AnalyticsEventParameters[EventName],
) => {
  if (!isGAConfigured()) return;
  ReactGA.event(eventName, parameters);
};

export const trackDownloadClick = (platform: string, location: AnalyticsLocation) =>
  sendEvent("download_click", { platform, location });

export const trackSupportClick = (location: AnalyticsLocation) =>
  sendEvent("support_click", { location });

export const trackSupportAmountSelect = (amount: number, currency: CurrencyCode) =>
  sendEvent("support_amount_select", { amount, currency });

export const trackBeginCheckout = (value: number, currency: CurrencyCode) =>
  sendEvent("begin_checkout", { value, currency });

export const trackPurchase = (parameters: AnalyticsEventParameters["purchase"]): boolean => {
  const transactionId = parameters.transaction_id.trim();
  if (!isGAConfigured() || !transactionId || sentPurchaseIds.has(transactionId)) return false;

  sentPurchaseIds.add(transactionId);
  sendEvent("purchase", {
    ...parameters,
    transaction_id: transactionId,
    items: [{ item_name: "Support Ziona" }],
  });
  return true;
};

export const trackContactClick = (method: ContactMethod, location: AnalyticsLocation) =>
  sendEvent("contact_click", { method, location });

export const trackGenerateLead = (formName: string) =>
  sendEvent("generate_lead", { form_name: formName });

export const trackSectionView = (sectionId: string) =>
  sendEvent("section_view", { section_id: sectionId });

export const trackSocialClick = (
  network: string,
  link: string,
  location: AnalyticsLocation,
) => sendEvent("social_click", { network, link, location });

export const trackOutboundClick = (link: string, linkDomain: string) =>
  sendEvent("outbound_click", { link, link_domain: linkDomain });

export const trackScroll = (percentScrolled: 25 | 50 | 75 | 90) =>
  sendEvent("scroll", { percent_scrolled: percentScrolled });

export const trackCtaClick = (ctaText: string, location: AnalyticsLocation) =>
  sendEvent("cta_click", { cta_text: ctaText, location });

export const trackVideoPlay = (videoId: string) =>
  sendEvent("video_play", { video_id: videoId });
