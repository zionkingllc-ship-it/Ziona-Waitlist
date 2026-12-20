// import ReactGA from "react-ga4";

// const GA_MEASUREMENT_ID = import.meta.env.GA_MEASUREMENT_ID;

// export const initializeGA = () => {
//   if (!GA_MEASUREMENT_ID) {
//     console.warn("Google Analytics Measurement ID is missing.");
//     return;
//   }

//   ReactGA.initialize(GA_MEASUREMENT_ID, {
//     gaOptions: {
//       send_page_view: false,
//     },
//   });
// };

// export const trackPageView = (path: string) => {
//   if (!GA_MEASUREMENT_ID) return;

//   ReactGA.send({
//     hitType: "pageview",
//     page: path,
//     title: document.title,
//   });
// };


import ReactGA from "react-ga4";

const GA_MEASUREMENT_ID = import.meta.env.GA_MEASUREMENT_ID;

export const initializeGA = () => {
  if (!GA_MEASUREMENT_ID) {
    console.error("GA4: Measurement ID is missing.");
    return;
  }

  console.log("GA4: Initializing...", GA_MEASUREMENT_ID);

  ReactGA.initialize(GA_MEASUREMENT_ID, {
    gaOptions: {
      send_page_view: false,
    },
  });

  console.log("GA4: Initialized successfully.");
};

export const trackPageView = (path: string) => {
  if (!GA_MEASUREMENT_ID) {
    console.error("GA4: Cannot track page view. Missing ID.");
    return;
  }

  console.log("GA4: Sending page view:", path);

  ReactGA.send({
    hitType: "pageview",
    page: path,
    title: document.title,
    debug_mode: true,
  });
};
