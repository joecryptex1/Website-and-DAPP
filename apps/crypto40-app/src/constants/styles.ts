export const HOMEPAGE_STYLES = {
  container: "min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800",
  innerContainer: "container mx-auto px-4 py-16",
  contentWrapper: "text-center",

  title: "text-5xl font-bold text-gray-900 dark:text-white mb-6",
  description: "text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto",

  buttonBase: "px-8 py-3 rounded-lg font-semibold text-white shadow-lg",
  buttonConnected: "bg-green-600 hover:bg-green-700",
  buttonDisconnected: "bg-blue-600 hover:bg-blue-700",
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
