import ReactGA from "react-ga4";

const GA_MEASUREMENT_ID = import.meta.env.GA_MEASUREMENT_ID;

export const initializeGA = () => {
  if (!GA_MEASUREMENT_ID) {
    console.warn("Google Analytics Measurement ID is missing.");
    return;
  }

  ReactGA.initialize(GA_MEASUREMENT_ID, {
    gaOptions: {
      send_page_view: false,
    },
  });
};

export const trackPageView = (path: string) => {
  if (!GA_MEASUREMENT_ID) return;

  ReactGA.send({
    hitType: "pageview",
    page: path,
    title: document.title,
  });
};
