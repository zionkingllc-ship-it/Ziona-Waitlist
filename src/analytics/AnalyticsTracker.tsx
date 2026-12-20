import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  trackContactClick,
  trackCtaClick,
  trackDownloadClick,
  trackOutboundClick,
  trackScroll,
  trackSectionView,
  trackSocialClick,
  trackSupportClick,
} from "./events";
import { getSafeAnalyticsLink, trackPageView } from "./ga";

const getAnalyticsLocation = (element: Element) =>
  element.closest<HTMLElement>("[data-analytics-location]")?.dataset.analyticsLocation;

const getContactMethod = (value: string | undefined) => {
  if (value === "email" || value === "phone" || value === "whatsapp" || value === "other") {
    return value;
  }
  return undefined;
};

const getSocialNetwork = (hostname: string) => {
  const networks: Array<[string, string]> = [
    ["instagram.com", "Instagram"],
    ["facebook.com", "Facebook"],
    ["x.com", "X"],
    ["twitter.com", "X"],
    ["linkedin.com", "LinkedIn"],
    ["tiktok.com", "TikTok"],
    ["youtube.com", "YouTube"],
    ["youtu.be", "YouTube"],
  ];

  return networks.find(([domain]) => hostname === domain || hostname.endsWith(`.${domain}`))?.[1];
};

const AnalyticsTracker = () => {
  const location = useLocation();
  const pageKey = location.pathname + location.search;
  const lastPageViewRef = useRef<string | null>(null);
  const activePageRef = useRef<string | null>(null);
  const seenSectionsRef = useRef(new Set<string>());
  const seenScrollThresholdsRef = useRef(new Set<number>());

  useEffect(() => {
    if (lastPageViewRef.current === pageKey) return;
    lastPageViewRef.current = pageKey;
    trackPageView(pageKey);
  }, [pageKey]);

  useEffect(() => {
    if (activePageRef.current !== pageKey) {
      activePageRef.current = pageKey;
      seenSectionsRef.current = new Set();
      seenScrollThresholdsRef.current = new Set();
    }

    let animationFrame: number | null = null;
    const thresholds = [25, 50, 75, 90] as const;
    const handleScroll = () => {
      if (document.documentElement.scrollHeight - window.innerHeight <= 0) return;
      if (animationFrame !== null) return;
      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = null;
        if (activePageRef.current !== pageKey) return;

        const scrollableHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        if (scrollableHeight <= 0) return;

        const percentScrolled = (window.scrollY / scrollableHeight) * 100;
        thresholds.forEach((threshold) => {
          if (
            percentScrolled >= threshold &&
            !seenScrollThresholdsRef.current.has(threshold)
          ) {
            seenScrollThresholdsRef.current.add(threshold);
            trackScroll(threshold);
          }
        });
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
    };
  }, [pageKey]);

  useEffect(() => {
    if (activePageRef.current !== pageKey) return;
    if (typeof IntersectionObserver === "undefined") return;

    const sections = document.querySelectorAll<HTMLElement>(
      "main [data-analytics-section], main section[id]",
    );
    const observer = new IntersectionObserver(
      (entries) => {
        if (activePageRef.current !== pageKey) return;

        entries.forEach((entry) => {
          const section = entry.target as HTMLElement;
          const sectionId = section.dataset.analyticsSection || section.id;
          if (
            entry.isIntersecting &&
            entry.intersectionRatio >= 0.5 &&
            sectionId &&
            !seenSectionsRef.current.has(sectionId)
          ) {
            seenSectionsRef.current.add(sectionId);
            trackSectionView(sectionId);
            observer.unobserve(section);
          }
        });
      },
      { threshold: 0.5 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [pageKey]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>(
        "a[href], button, [role='button']",
      );
      if (!target) return;

      const analyticsLocation = getAnalyticsLocation(target);
      const locationName = analyticsLocation || "page";

      if (target.dataset.analyticsSupport === "true") {
        trackSupportClick(locationName);
      }

      if (target.dataset.analyticsPlatform) {
        trackDownloadClick(target.dataset.analyticsPlatform, locationName);
      }

      const explicitContactMethod = getContactMethod(target.dataset.analyticsContactMethod);

      if (target.dataset.analyticsCta === "true") {
        const ctaText =
          target.dataset.analyticsCtaText ||
          target.textContent?.trim().replace(/\s+/g, " ").slice(0, 100);
        if (ctaText) trackCtaClick(ctaText, locationName);
      }

      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) {
        if (explicitContactMethod) {
          trackContactClick(explicitContactMethod, locationName);
        }
        return;
      }

      let destination: URL;
      try {
        destination = new URL(anchor.href);
      } catch {
        return;
      }

      const method = destination.protocol === "mailto:"
        ? "email"
        : destination.protocol === "tel:"
          ? "phone"
          : destination.hostname === "wa.me" || destination.hostname.endsWith(".whatsapp.com")
            ? "whatsapp"
            : null;
      const contactMethod = explicitContactMethod || method;
      if (contactMethod) trackContactClick(contactMethod, locationName);

      const network = getSocialNetwork(destination.hostname);
      if (network) {
        trackSocialClick(network, getSafeAnalyticsLink(destination.href), locationName);
      }

      const isWebLink =
        destination.protocol === "http:" || destination.protocol === "https:";
      const isZionaDomain =
        destination.hostname === "ziona.app" ||
        destination.hostname.endsWith(".ziona.app");
      if (isWebLink && !isZionaDomain) {
        trackOutboundClick(getSafeAnalyticsLink(destination.href), destination.hostname);
      }
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
};

export default AnalyticsTracker;