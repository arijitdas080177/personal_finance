import "@testing-library/jest-dom";

// Silence recharts ResizeObserver errors in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
