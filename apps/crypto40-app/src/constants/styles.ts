export const HOMEPAGE_STYLES = {
  container: "min-h-screen bg-gradient-to-br from-purple-deep to-purple-vibrant dark:from-gray-900 dark:to-gray-800",
  innerContainer: "container mx-auto px-4 py-16",
  contentWrapper: "text-center",

  title: "text-5xl font-bold text-gray-900 dark:text-white mb-6",
  description: "text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto",

  buttonBase: "px-8 py-3 rounded-lg font-semibold text-white shadow-lg",
  buttonConnected: "bg-green-600 hover:bg-green-700",
  buttonDisconnected: "bg-purple-deep hover:bg-purple-vibrant",
  buttonDisabled: "bg-gray-400 cursor-not-allowed",
  buttonAnimation: "transition-all duration-200 hover:shadow-xl transform hover:scale-105",

  walletCard: "max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg",
  walletInfoLabel: "text-gray-600 dark:text-gray-400",
  walletInfoValue: "font-mono text-sm text-gray-900 dark:text-white",

  statusIndicator: "text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2",
  statusDot: "w-2 h-2 bg-green-500 rounded-full animate-pulse",
} as const;

export const COMMON_STYLES = {
  flexCenter: "flex items-center justify-center",
  flexBetween: "flex items-center justify-between",
} as const;

export const TYPOGRAPHY_STYLES = {
  // Headings
  h1: "text-5xl font-bold text-gray-900 dark:text-white",
  h2: "text-2xl font-bold text-gray-900 dark:text-white",
  h3: "text-lg font-semibold text-gray-900 dark:text-white",

  // Body text
  bodyLarge: "text-lg font-semibold text-gray-900 dark:text-white",
  bodyMedium: "text-base font-medium text-gray-700 dark:text-gray-300",
  bodySmall: "text-sm font-medium text-gray-600 dark:text-gray-400",

  // Labels and form elements
  label: "text-sm font-medium text-gray-700 dark:text-gray-300",
  inputLabel: "text-sm font-medium text-gray-700 dark:text-gray-300",

  // Status and information text
  status: "text-sm text-gray-600 dark:text-gray-400",
  statusSuccess: "text-green-600 dark:text-green-400 font-semibold",
  statusError: "text-red-600 dark:text-red-400 text-sm font-medium",
  statusInfo: "text-blue-600 dark:text-blue-400",

  // Navigation and tabs
  tab: "text-center font-medium transition-colors",
  tabActive: "text-purple-deep dark:text-purple-vibrant border-b-2 border-purple-deep dark:border-purple-vibrant",
  tabInactive: "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300",

  // Button text
  buttonText: "font-medium text-white",
  buttonTextSecondary: "font-medium text-gray-800",

  // Monospace text (for addresses, etc.)
  mono: "font-mono text-sm text-gray-900 dark:text-white",

  // Price and value displays
  price: "text-2xl font-bold text-green-600 dark:text-green-400",
  value: "text-lg font-semibold text-gray-900 dark:text-white",

  // Loading and placeholder text
  loading: "text-gray-600 dark:text-gray-400",
} as const;
