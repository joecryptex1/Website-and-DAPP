import { forwardRef, HTMLAttributes, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BaseComponentProps } from "../types";

export interface CollapsibleProps extends HTMLAttributes<HTMLDivElement>, BaseComponentProps {
  title: string;
  defaultOpen?: boolean;
  badge?: string;
  contentClassName?: string;
  onOpenChange?: (isOpen: boolean) => void;
}

export const Collapsible = forwardRef<HTMLDivElement, CollapsibleProps>(
  (
    { children, className = "", title, defaultOpen = false, badge, contentClassName = "", onOpenChange, ...props },
    ref,
  ) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    const handleToggle = () => {
      const newIsOpen = !isOpen;
      setIsOpen(newIsOpen);
      onOpenChange?.(newIsOpen);
    };

    return (
      <div
        ref={ref}
        className={`rounded-lg border border-gray-200 dark:border-gray-700 ${className}`.trim()}
        {...props}
      >
        <button
          onClick={handleToggle}
          className="w-full px-4 py-3 flex items-center justify-between text-left focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50 rounded-lg"
        >
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{title}</span>
            {badge && (
              <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                {badge}
              </span>
            )}
          </div>
          <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="text-gray-400">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M2.5 4.5L6 8L9.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </motion.div>
        </button>
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className={`px-4 pb-3 ${contentClassName}`.trim()}>{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  },
);

Collapsible.displayName = "Collapsible";
