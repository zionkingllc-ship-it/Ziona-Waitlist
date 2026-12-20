import { StrictMode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const analyticsMocks = vi.hoisted(() => ({
  trackPageView: vi.fn(),
  trackSectionView: vi.fn(),
  trackScroll: vi.fn(),
  getSafeAnalyticsLink: vi.fn((link: string) => link),
}));

vi.mock("../analytics/ga", () => ({
  getSafeAnalyticsLink: analyticsMocks.getSafeAnalyticsLink,
  trackPageView: analyticsMocks.trackPageView,
}));

vi.mock("../analytics/events", () => ({
  trackContactClick: vi.fn(),
  trackCtaClick: vi.fn(),
  trackDownloadClick: vi.fn(),
  trackOutboundClick: vi.fn(),
  trackScroll: analyticsMocks.trackScroll,
  trackSectionView: analyticsMocks.trackSectionView,
  trackSocialClick: vi.fn(),
  trackSupportClick: vi.fn(),
}));

import AnalyticsTracker from "../analytics/AnalyticsTracker";

class TestIntersectionObserver implements IntersectionObserver {
  static instances: TestIntersectionObserver[] = [];
  readonly root = null;
  readonly rootMargin = "0px";
  readonly scrollMargin = "0px";
  readonly thresholds: number[] = [0.5];
  private targets = new Set<Element>();

  constructor(private readonly callback: IntersectionObserverCallback) {
    TestIntersectionObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.add(target);
  }

  unobserve(target: Element) {
    this.targets.delete(target);
  }

  disconnect() {
    this.targets.clear();
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  trigger(target: Element, ratio: number) {
    if (!this.targets.has(target)) return;
    const bounds = target.getBoundingClientRect();
    this.callback(
      [{
        boundingClientRect: bounds,
        intersectionRect: bounds,
        intersectionRatio: ratio,
        isIntersecting: ratio > 0,
        rootBounds: null,
        target,
        time: 0,
      }],
      this,
    );
  }
}

const TrackedPage = () => {
  const location = useLocation();

  return (
    <main>
      <Link to="/next?utm_source=link">Next page</Link>
      <section id="tracked-section" data-analytics-section={location.pathname} />
    </main>
  );
};

describe("AnalyticsTracker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    TestIntersectionObserver.instances = [];
    vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
  });

  it("tracks each route once in Strict Mode and sections once at 50% visibility per route", () => {
    render(
      <StrictMode>
        <MemoryRouter initialEntries={["/?utm_source=campaign"]}>
          <AnalyticsTracker />
          <TrackedPage />
        </MemoryRouter>
      </StrictMode>,
    );

    expect(analyticsMocks.trackPageView).toHaveBeenCalledTimes(1);
    expect(analyticsMocks.trackPageView).toHaveBeenCalledWith("/?utm_source=campaign");

    const firstSection = document.querySelector("main section");
    const firstObserver = TestIntersectionObserver.instances.at(-1);
    expect(firstSection).not.toBeNull();
    expect(firstObserver).toBeDefined();

    act(() => firstObserver?.trigger(firstSection!, 0.49));
    expect(analyticsMocks.trackSectionView).not.toHaveBeenCalled();

    act(() => firstObserver?.trigger(firstSection!, 0.5));
    act(() => firstObserver?.trigger(firstSection!, 1));
    expect(analyticsMocks.trackSectionView).toHaveBeenCalledTimes(1);
    expect(analyticsMocks.trackSectionView).toHaveBeenCalledWith("/");

    fireEvent.click(screen.getByRole("link", { name: "Next page" }));

    expect(analyticsMocks.trackPageView).toHaveBeenCalledTimes(2);
    expect(analyticsMocks.trackPageView).toHaveBeenLastCalledWith("/next?utm_source=link");

    const nextSection = document.querySelector("main section");
    const nextObserver = TestIntersectionObserver.instances.at(-1);
    expect(nextSection).not.toBeNull();

    act(() => nextObserver?.trigger(nextSection!, 0.5));
    expect(analyticsMocks.trackSectionView).toHaveBeenCalledTimes(2);
    expect(analyticsMocks.trackSectionView).toHaveBeenLastCalledWith("/next");
  });

  it("tracks scroll thresholds once per route and resets them after navigation", () => {
    const queuedFrames: FrameRequestCallback[] = [];
    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 2000,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 500,
    });
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 0,
    });
    Object.defineProperty(window, "requestAnimationFrame", {
      configurable: true,
      value: (callback: FrameRequestCallback) => {
        queuedFrames.push(callback);
        return queuedFrames.length;
      },
    });
    Object.defineProperty(window, "cancelAnimationFrame", {
      configurable: true,
      value: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <AnalyticsTracker />
        <TrackedPage />
      </MemoryRouter>,
    );

    act(() => queuedFrames.shift()?.(0));

    Object.defineProperty(window, "scrollY", { configurable: true, value: 1200 });
    fireEvent.scroll(window);
    act(() => queuedFrames.shift()?.(0));
    fireEvent.scroll(window);
    act(() => queuedFrames.shift()?.(0));

    expect(analyticsMocks.trackScroll.mock.calls.map(([event]) => event)).toEqual([
      25,
      50,
      75,
    ]);

    fireEvent.click(screen.getByRole("link", { name: "Next page" }));
    act(() => queuedFrames.shift()?.(0));

    Object.defineProperty(window, "scrollY", { configurable: true, value: 1400 });
    fireEvent.scroll(window);
    act(() => queuedFrames.shift()?.(0));
    fireEvent.scroll(window);
    act(() => queuedFrames.shift()?.(0));

    expect(analyticsMocks.trackScroll.mock.calls.map(([event]) => event)).toEqual([
      25,
      50,
      75,
      25,
      50,
      75,
      90,
    ]);
  });
});
