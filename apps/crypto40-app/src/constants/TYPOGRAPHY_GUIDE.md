# Typography Style Guide

This document outlines the centralized typography system for the Crypto40 application. All text styling should use these predefined classes to maintain consistency across the application.

## Import

```typescript
import { TYPOGRAPHY_STYLES } from "../constants/styles";
```

## Usage

Instead of hardcoding text classes, use the centralized styles:

```typescript
// ❌ Don't do this
<h2 className="text-2xl font-bold text-gray-900 dark:text-white">Title</h2>

// ✅ Do this instead
<h2 className={TYPOGRAPHY_STYLES.h2}>Title</h2>
```

## Available Styles

### Headings

| Style | Class                                                 | Use Case           |
| ----- | ----------------------------------------------------- | ------------------ |
| `h1`  | `text-5xl font-bold text-gray-900 dark:text-white`    | Main page titles   |
| `h2`  | `text-2xl font-bold text-gray-900 dark:text-white`    | Section headers    |
| `h3`  | `text-lg font-semibold text-gray-900 dark:text-white` | Subsection headers |

### Body Text

| Style        | Class                                                    | Use Case            |
| ------------ | -------------------------------------------------------- | ------------------- |
| `bodyLarge`  | `text-lg font-semibold text-gray-900 dark:text-white`    | Important body text |
| `bodyMedium` | `text-base font-medium text-gray-700 dark:text-gray-300` | Standard body text  |
| `bodySmall`  | `text-sm font-medium text-gray-600 dark:text-gray-400`   | Secondary body text |

### Form Elements

| Style        | Class                                                  | Use Case           |
| ------------ | ------------------------------------------------------ | ------------------ |
| `label`      | `text-sm font-medium text-gray-700 dark:text-gray-300` | Form labels        |
| `inputLabel` | `text-sm font-medium text-gray-700 dark:text-gray-300` | Input field labels |

### Status and Information

| Style           | Class                                                | Use Case             |
| --------------- | ---------------------------------------------------- | -------------------- |
| `status`        | `text-sm text-gray-600 dark:text-gray-400`           | General status text  |
| `statusSuccess` | `text-green-600 dark:text-green-400 font-semibold`   | Success messages     |
| `statusError`   | `text-red-600 dark:text-red-400 text-sm font-medium` | Error messages       |
| `statusInfo`    | `text-blue-600 dark:text-blue-400`                   | Information messages |

### Navigation

| Style         | Class                                                                              | Use Case           |
| ------------- | ---------------------------------------------------------------------------------- | ------------------ |
| `tab`         | `text-center font-medium transition-colors`                                        | Base tab styling   |
| `tabActive`   | `text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400` | Active tab state   |
| `tabInactive` | `text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300`    | Inactive tab state |

### Buttons

| Style                 | Class                       | Use Case              |
| --------------------- | --------------------------- | --------------------- |
| `buttonText`          | `font-medium text-white`    | Primary button text   |
| `buttonTextSecondary` | `font-medium text-gray-800` | Secondary button text |

### Special Text

| Style     | Class                                                   | Use Case                   |
| --------- | ------------------------------------------------------- | -------------------------- |
| `mono`    | `font-mono text-sm text-gray-900 dark:text-white`       | Addresses, code, numbers   |
| `price`   | `text-2xl font-bold text-green-600 dark:text-green-400` | Price displays             |
| `value`   | `text-lg font-semibold text-gray-900 dark:text-white`   | Value displays             |
| `loading` | `text-gray-600 dark:text-gray-400`                      | Loading text, placeholders |

## Examples

### Tab Navigation

```typescript
<button
  className={`flex-1 py-3 ${TYPOGRAPHY_STYLES.tab} ${
    isActive ? TYPOGRAPHY_STYLES.tabActive : TYPOGRAPHY_STYLES.tabInactive
  }`}
>
  Tab Label
</button>
```

### Error Messages

```typescript
{errorMessage && (
  <div className={TYPOGRAPHY_STYLES.statusError}>
    {errorMessage}
  </div>
)}
```

### Info Cards

```typescript
<div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
  <div className={TYPOGRAPHY_STYLES.status}>Label</div>
  <div className={TYPOGRAPHY_STYLES.value}>Value</div>
</div>
```

## Benefits

1. **Consistency**: All text styling follows the same patterns
2. **Maintainability**: Changes to text styles can be made in one place
3. **Dark Mode Support**: All styles include proper dark mode variants
4. **Type Safety**: TypeScript ensures only valid styles are used
5. **Performance**: Reduces bundle size by avoiding duplicate class strings

## Adding New Styles

When adding new typography styles:

1. Add the style to `TYPOGRAPHY_STYLES` in `src/constants/styles.ts`
2. Include both light and dark mode variants
3. Use semantic naming (e.g., `statusWarning` instead of `yellowText`)
4. Document the new style in this guide
5. Update existing components to use the new style if applicable

## Migration

To migrate existing components:

1. Import `TYPOGRAPHY_STYLES`
2. Replace hardcoded text classes with the appropriate style constant
3. Test both light and dark modes
4. Ensure accessibility is maintained
