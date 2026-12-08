
import "@testing-library/jest-dom";

class ResizeObserverMock {
  constructor(callback) {
    this.callback = callback;
  }

  observe(element) {
    this.callback?.(
      [{ target: element, contentRect: { width: 800, height: 400 } }],
      this
    );
  }

  unobserve() {}

  disconnect() {}
}

Object.defineProperty(globalThis, "ResizeObserver", {
  writable: true,
  configurable: true,
  value: ResizeObserverMock
});

Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  configurable: true,
  value: ResizeObserverMock
});
