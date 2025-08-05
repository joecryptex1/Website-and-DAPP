"use strict";
var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) =>
  key in obj
    ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value })
    : (obj[key] = value);
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {})) if (__hasOwnProp.call(b, prop)) __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop)) __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
var __objRest = (source, exclude) => {
  var target = {};
  for (var prop in source)
    if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0) target[prop] = source[prop];
  if (source != null && __getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(source)) {
      if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop)) target[prop] = source[prop];
    }
  return target;
};
var __export = (target, all) => {
  for (var name in all) __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if ((from && typeof from === "object") || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, {
          get: () => from[key],
          enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable,
        });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  Button: () => Button,
  Card: () => Card,
  Modal: () => Modal,
});
module.exports = __toCommonJS(index_exports);

// src/components/Button.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
var Button = (0, import_react.forwardRef)((_a, ref) => {
  var _b = _a,
    { children, className = "", variant = "primary", size = "md", isLoading = false, disabled } = _b,
    props = __objRest(_b, ["children", "className", "variant", "size", "isLoading", "disabled"]);
  const baseClasses =
    "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2";
  const variantClasses = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500",
    secondary: "bg-gray-600 text-white hover:bg-gray-700 focus:ring-gray-500",
    outline: "border border-gray-300 bg-transparent text-gray-700 hover:bg-gray-50 focus:ring-blue-500",
    ghost: "bg-transparent text-gray-700 hover:bg-gray-100 focus:ring-blue-500",
  };
  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-base",
    lg: "px-6 py-3 text-lg",
  };
  const disabledClasses = disabled || isLoading ? "opacity-50 cursor-not-allowed" : "";
  const combinedClasses =
    `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${disabledClasses} ${className}`.trim();
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "button",
    __spreadProps(__spreadValues({ ref, className: combinedClasses, disabled: disabled || isLoading }, props), {
      children: [
        isLoading &&
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
            className: "animate-spin -ml-1 mr-2 h-4 w-4",
            xmlns: "http://www.w3.org/2000/svg",
            fill: "none",
            viewBox: "0 0 24 24",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
                className: "opacity-25",
                cx: "12",
                cy: "12",
                r: "10",
                stroke: "currentColor",
                strokeWidth: "4",
              }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
                className: "opacity-75",
                fill: "currentColor",
                d: "M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z",
              }),
            ],
          }),
        children,
      ],
    }),
  );
});
Button.displayName = "Button";

// src/components/Card.tsx
var import_react2 = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
var Card = (0, import_react2.forwardRef)((_a, ref) => {
  var _b = _a,
    { children, className = "", variant = "default", padding = "md" } = _b,
    props = __objRest(_b, ["children", "className", "variant", "padding"]);
  const baseClasses = "rounded-lg";
  const variantClasses = {
    default: "bg-white dark:bg-gray-800",
    elevated: "bg-white dark:bg-gray-800 shadow-lg",
    outlined: "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700",
  };
  const paddingClasses = {
    none: "",
    sm: "p-3",
    md: "p-6",
    lg: "p-8",
  };
  const combinedClasses = `${baseClasses} ${variantClasses[variant]} ${paddingClasses[padding]} ${className}`.trim();
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "div",
    __spreadProps(__spreadValues({ ref, className: combinedClasses }, props), { children }),
  );
});
Card.displayName = "Card";

// src/components/Modal.tsx
var import_react3 = require("react");
var import_jsx_runtime3 = require("react/jsx-runtime");
var Modal = (0, import_react3.forwardRef)((_a, ref) => {
  var _b = _a,
    { children, className = "", isOpen, onClose, title, size = "md" } = _b,
    props = __objRest(_b, ["children", "className", "isOpen", "onClose", "title", "size"]);
  (0, import_react3.useEffect)(() => {
    const handleEscape = (e) => {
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
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", {
    className: "fixed inset-0 z-50 flex items-center justify-center p-4",
    children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", {
        className: "absolute inset-0 bg-black bg-opacity-50 transition-opacity",
        onClick: onClose,
      }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "div",
        __spreadProps(
          __spreadValues(
            {
              ref,
              className:
                `relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full ${sizeClasses[size]} ${className}`.trim(),
            },
            props,
          ),
          {
            children: [
              title &&
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", {
                  className: "px-6 py-4 border-b border-gray-200 dark:border-gray-700",
                  children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", {
                    className: "flex items-center justify-between",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", {
                        className: "text-lg font-semibold text-gray-900 dark:text-white",
                        children: title,
                      }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", {
                        onClick: onClose,
                        className: "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors",
                        "aria-label": "Close modal",
                        children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("svg", {
                          className: "h-6 w-6",
                          fill: "none",
                          viewBox: "0 0 24 24",
                          stroke: "currentColor",
                          children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", {
                            strokeLinecap: "round",
                            strokeLinejoin: "round",
                            strokeWidth: 2,
                            d: "M6 18L18 6M6 6l12 12",
                          }),
                        }),
                      }),
                    ],
                  }),
                }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "px-6 py-4", children }),
            ],
          },
        ),
      ),
    ],
  });
});
Modal.displayName = "Modal";
// Annotate the CommonJS export names for ESM import in node:
0 &&
  (module.exports = {
    Button,
    Card,
    Modal,
  });
