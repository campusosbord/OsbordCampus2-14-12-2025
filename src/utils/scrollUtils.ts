
/**
 * Scrolls smoothly to an element with the given ID
 * @param elementId - The ID of the element to scroll to
 * @param offset - Optional offset from the top (default: 100px)
 */
export const scrollToElement = (elementId: string, offset: number = 100) => {
  // Check if auto-scroll is globally disabled
  if (window.LMS_DISABLE_AUTO_SCROLL) {
    return;
  }
  
  // Small delay to ensure DOM has updated after state changes
  setTimeout(() => {
    const element = document.getElementById(elementId);
    if (element) {
      const elementPosition = element.offsetTop;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });

      // Add a more visible green highlight effect
      element.classList.add('ring-4', 'ring-green-500', 'bg-green-50', 'transition-all', 'duration-300');
      setTimeout(() => {
        element.classList.remove('ring-4', 'ring-green-500', 'bg-green-50', 'transition-all', 'duration-300');
      }, 2000);
    } else {
      // Fallback: try to scroll to main content area if lesson-content doesn't exist
      const mainContent = document.querySelector('[data-main-content]') || document.querySelector('main');
      if (mainContent) {
        mainContent.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, 200);
};

// Enhanced function to disable scroll with more robust prevention
export const disableAutoScroll = (duration: number = 1000) => {
  // Set the global flag
  window.LMS_DISABLE_AUTO_SCROLL = true;
  
  // Store original scroll functions
  const originalScrollTo = window.scrollTo;
  const originalScrollBy = window.scrollBy;
  
  // Override scroll functions to do nothing
  window.scrollTo = function() {
    // Do nothing - completely prevent scrolling
    return;
  };
  
  window.scrollBy = function() {
    // Do nothing - completely prevent scrolling
    return;
  };
  
  // Restore original functions after duration
  setTimeout(() => {
    window.scrollTo = originalScrollTo;
    window.scrollBy = originalScrollBy;
    window.LMS_DISABLE_AUTO_SCROLL = false;
  }, duration);
};

// Declare the global variable for TypeScript
declare global {
  interface Window {
    LMS_DISABLE_AUTO_SCROLL?: boolean;
  }
}
