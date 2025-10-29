import { forwardRef, useEffect, HTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { BaseComponentProps } from "../types";

export interface ModalProps extends HTMLAttributes<HTMLDivElement>, BaseComponentProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export const Modal = forwardRef<HTMLDivElement, ModalProps>(
  ({ children, className = "", isOpen, onClose, title, size = "md", ...props }, ref) => {
    useEffect(() => {
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          onClose();
        }
      };

      if (isOpen) {
        document.addEventListener("keydown", handleEscape);
        document.body.style.overflow = "hidden";
      }

      return () => {
        document.removeEventListener("keydown", handleEscape);
        document.body.style.overflow = "unset";
      };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const sizeClasses = {
      sm: "max-w-md",
      md: "max-w-lg",
      lg: "max-w-2xl",
      xl: "max-w-4xl",
    };

    const modalContent = (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black bg-opacity-50 transition-opacity" onClick={onClose} />

        {/* Modal */}
        <div
          ref={ref}
          className={`relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full ${sizeClasses[size]} ${className}`.trim()}
          {...props}
        >
          {/* Header */}
          {title && (
            <div className="px-6 py-4">
              <div className="flex items-center justify-center relative">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white text-center">{title}</h3>
                <button
                  onClick={onClose}
                  className="absolute right-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  aria-label="Close modal"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Content */}
          <div className="px-6 py-4">{children}</div>
        </div>
      </div>
    );

    // This form of Render fixes a bug where the modal is missing the top part
    return createPortal(modalContent, document.body);
  },
);

Modal.displayName = "Modal";
