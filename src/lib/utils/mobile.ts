/**
 * Mobile utility functions and constants
 */

export const MOBILE_BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;

/**
 * Check if current viewport is mobile
 */
export function isMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < MOBILE_BREAKPOINTS.md;
}

/**
 * Check if current viewport is tablet
 */
export function isTablet(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= MOBILE_BREAKPOINTS.md && window.innerWidth < MOBILE_BREAKPOINTS.lg;
}

/**
 * Check if current viewport is desktop
 */
export function isDesktop(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth >= MOBILE_BREAKPOINTS.lg;
}

/**
 * Get responsive class names for common patterns
 */
export const mobileClasses = {
  container: 'container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4 lg:px-6',
  pageContainer: 'container mx-auto py-4 sm:py-6 lg:py-8 px-3 sm:px-4 lg:px-6',
  heading: 'text-2xl sm:text-3xl lg:text-4xl font-bold',
  subheading: 'text-xl sm:text-2xl lg:text-3xl font-semibold',
  cardGrid: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6',
  cardGrid2: 'grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 lg:gap-6',
  cardGrid4: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4',
  buttonGroup: 'flex flex-col sm:flex-row flex-wrap gap-2 sm:gap-3',
  button: 'min-h-[44px] min-w-[44px] touch-manipulation text-sm sm:text-base',
  buttonLarge: 'min-h-[48px] sm:min-h-[52px] touch-manipulation text-base sm:text-lg px-4 sm:px-6 py-3 sm:py-4',
  tableWrapper: 'overflow-x-auto -mx-3 sm:mx-0',
  table: 'min-w-full text-sm sm:text-base',
  spacing: 'space-y-3 sm:space-y-4 lg:space-y-6',
  input: 'min-h-[44px] text-base sm:text-sm px-3 sm:px-4 py-2 sm:py-3',
  textarea: 'min-h-[120px] text-base sm:text-sm px-3 sm:px-4 py-2 sm:py-3',
  card: 'p-4 sm:p-6 shadow-sm sm:shadow-md',
  section: 'py-8 sm:py-12 lg:py-16',
  sectionSmall: 'py-6 sm:py-8 lg:py-12',
} as const;

