import '@testing-library/jest-dom/vitest';

// jsdom has no WebGL; the unit tests never mount the 3D canvas.
if (!window.matchMedia) {
  window.matchMedia = () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {}
  });
}
