import '@testing-library/jest-dom/vitest'

window.scrollTo = () => {}

if (typeof window.ResizeObserver === 'undefined') {
  window.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

if (typeof URL.createObjectURL === 'undefined') {
  URL.createObjectURL = () => ''
}
