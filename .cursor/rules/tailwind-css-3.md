---
title: Tailwind CSS 3 Best Practices
version: 3.4.1
description: Rules for using Tailwind CSS 3 utility-first styling
apply: intelligently
---

# Tailwind CSS 3 Rules

## Utility-First Approach

- **Prefer utility classes**: Use Tailwind utilities instead of custom CSS
- **Compose utilities**: Combine multiple utilities for complex designs
- **Use arbitrary values**: `[value]` syntax when needed
- **Avoid custom CSS**: Only add custom CSS when utilities aren't sufficient

```tsx
// ✅ GOOD: Using utility classes
<div className="mx-auto flex max-w-sm items-center gap-x-4 rounded-xl bg-white p-6 shadow-lg">
  <h1 className="text-xl font-medium text-black">Title</h1>
</div>

// ❌ BAD: Custom CSS when utilities exist
<div className="card">
  <h1 className="title">Title</h1>
</div>
```

## Responsive Design

- **Mobile-first approach**: Base styles for mobile, then add breakpoints
- **Use breakpoint prefixes**: `sm:`, `md:`, `lg:`, `xl:`, `2xl:`
- **Logical breakpoints**: Use appropriate breakpoints for design
- **Container queries**: Use `@container` for component-level responsiveness

```tsx
// ✅ GOOD: Mobile-first responsive design
<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
  {/* content */}
</div>
```

## Dark Mode

- **Use class strategy**: Configure `darkMode: ['class']` in config
- **Toggle with class**: Add/remove `dark` class on `<html>` element
- **Use dark: prefix**: Apply dark mode styles with `dark:` variant
- **Consistent theming**: Use CSS variables for theme colors

```tsx
// ✅ GOOD: Dark mode support
<div className="bg-white dark:bg-slate-800 text-black dark:text-white">
  Content
</div>
```

## Color System

- **Use semantic colors**: Leverage theme colors (primary, secondary, etc.)
- **Use opacity modifiers**: `bg-blue-500/50` for 50% opacity
- **Custom color palette**: Extend theme in `tailwind.config.ts`
- **Accessible contrast**: Ensure WCAG AA contrast ratios

```tsx
// ✅ GOOD: Using semantic colors with opacity
<button className="bg-primary/90 hover:bg-primary text-primary-foreground">
  Button
</button>
```

## Spacing and Layout

- **Consistent spacing scale**: Use Tailwind's spacing scale (4px base)
- **Use gap utilities**: `gap-4` instead of margins for flex/grid
- **Logical properties**: Use `ms-`, `me-`, `ps-`, `pe-` for RTL support
- **Container utilities**: Use `container` class for max-width containers

```tsx
// ✅ GOOD: Consistent spacing
<div className="flex gap-4 p-6">
  <div className="ps-4 pe-2">Item 1</div>
  <div className="ps-2 pe-4">Item 2</div>
</div>
```

## Typography

- **Use font utilities**: `text-sm`, `text-base`, `text-lg`, etc.
- **Font weight**: `font-normal`, `font-medium`, `font-semibold`, `font-bold`
- **Line height**: `leading-tight`, `leading-normal`, `leading-relaxed`
- **Text alignment**: `text-left`, `text-center`, `text-right`

```tsx
// ✅ GOOD: Typography utilities
<h1 className="text-3xl font-bold leading-tight text-gray-900">
  Heading
</h1>
<p className="text-base leading-relaxed text-gray-600">
  Paragraph text
</p>
```

## State Variants

- **Hover states**: `hover:bg-blue-600`
- **Focus states**: `focus:ring-2 focus:ring-blue-500`
- **Active states**: `active:bg-blue-700`
- **Disabled states**: `disabled:opacity-50 disabled:cursor-not-allowed`

```tsx
// ✅ GOOD: Interactive states
<button className="bg-blue-500 hover:bg-blue-600 focus:ring-2 focus:ring-blue-500 active:bg-blue-700 disabled:opacity-50">
  Click me
</button>
```

## Customization

- **Extend theme**: Don't replace, extend in `tailwind.config.ts`
- **Use CSS variables**: For dynamic theming
- **Custom utilities**: Add via `@layer utilities` when needed
- **Plugin system**: Use plugins for complex patterns

```typescript
// ✅ GOOD: Extending theme
export default {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
      },
    },
  },
};
```

## Performance

- **Content configuration**: Always configure `content` paths correctly
- **Purge unused styles**: Tailwind automatically removes unused classes
- **JIT mode**: Enabled by default in Tailwind 3
- **Avoid dynamic classes**: Don't construct class names dynamically

```tsx
// ✅ GOOD: Static class names
<div className="bg-blue-500 text-white">Content</div>

// ❌ BAD: Dynamic class construction
<div className={`bg-${color}-500`}>Content</div>
```

## Component Patterns

- **Extract repeated patterns**: Create reusable components
- **Use clsx/tailwind-merge**: For conditional classes
- **Component variants**: Use libraries like `class-variance-authority`

```tsx
// ✅ GOOD: Using clsx and tailwind-merge
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function Button({ className, variant, ...props }) {
  return (
    <button
      className={twMerge(
        clsx(
          'px-4 py-2 rounded',
          variant === 'primary' && 'bg-blue-500 text-white',
          variant === 'secondary' && 'bg-gray-200 text-gray-900',
          className
        )
      )}
      {...props}
    />
  );
}
```

## Accessibility

- **Focus indicators**: Always include focus styles
- **Color contrast**: Ensure sufficient contrast ratios
- **Screen reader support**: Use `sr-only` for visually hidden text
- **Semantic HTML**: Use proper HTML elements

```tsx
// ✅ GOOD: Accessible button
<button className="focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
  <span className="sr-only">Close dialog</span>
  <span aria-hidden="true">×</span>
</button>
```

## Best Practices

- **Group related utilities**: Organize classes logically
- **Use arbitrary values sparingly**: Prefer theme values when possible
- **Consistent naming**: Follow Tailwind's naming conventions
- **Document custom utilities**: Comment complex utility combinations

```tsx
// ✅ GOOD: Well-organized utilities
<div
  className={`
    /* Layout */
    flex items-center gap-4
    /* Spacing */
    p-6 m-4
    /* Appearance */
    bg-white rounded-lg shadow-md
    /* Responsive */
    sm:p-8 lg:flex-row
  `}
>
  Content
</div>
```

## Configuration

- **Content paths**: Include all template files
- **Plugins**: Add plugins like `tailwindcss-animate`
- **Theme extension**: Extend, don't replace default theme
- **Custom properties**: Use CSS variables for dynamic values

```typescript
// ✅ GOOD: Tailwind configuration
export default {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Extend theme here
    },
  },
  plugins: [require('tailwindcss-animate')],
};
```
