import { beforeEach, describe, expect, it, vi } from "vitest";

const reactGaMocks = vi.hoisted(() => ({
  event: vi.fn(),
}));

vi.mock("react-ga4", () => ({
  default: {
    event: reactGaMocks.event,
  },
}));

describe("GA4 custom events", () => {
  beforeEach(() => {
    vi.stubEnv("GA_MEASUREMENT_ID", "G-TEST");
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("sends typed custom events and deduplicates purchases by transaction ID", async () => {
    const {
      trackDownloadClick,
      trackGenerateLead,
      trackPurchase,
    } = await import("../analytics/events");

    trackDownloadClick("android", "hero");
    trackGenerateLead("waitlist");

    const purchase = {
      transaction_id: "txn-123",
      value: 12.5,
      currency: "USD",
      items: [{ item_name: "Support Ziona" as const }],
    };

    expect(trackPurchase(purchase)).toBe(true);
    expect(trackPurchase(purchase)).toBe(false);
    expect(reactGaMocks.event).toHaveBeenCalledTimes(3);
    expect(reactGaMocks.event).toHaveBeenNthCalledWith(1, "download_click", {
      platform: "android",
      location: "hero",
    });
    expect(reactGaMocks.event).toHaveBeenNthCalledWith(2, "generate_lead", {
      form_name: "waitlist",
    });
    expect(reactGaMocks.event).toHaveBeenNthCalledWith(3, "purchase", purchase);
  });

  it("preserves UTM campaign parameters while excluding personal query values from page views", async () => {
    const { trackPageView } = await import("../analytics/ga");

    trackPageView("/contact?utm_campaign=spring&email=person%40example.com");

    expect(reactGaMocks.event).toHaveBeenCalledWith("page_view", {
      page_location: `${window.location.origin}/contact?utm_campaign=spring`,
      page_path: "/contact?utm_campaign=spring",
      page_title: document.title,
    });
  });
});
