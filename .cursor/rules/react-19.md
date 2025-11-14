---
title: React 19 Best Practices
version: 19.0.0
description: Rules for React 19 including Server Components, hooks, and component patterns
apply: intelligently
---

# React 19 Rules

## Component Architecture

- **Server Components by default**: Components are Server Components unless marked with `'use client'`
- **Minimize Client Components**: Only use `'use client'` when you need interactivity
- **Compose Server and Client Components**: Server Components can import and render Client Components
- **Never import Server-only code in Client Components**: Database clients, file system, etc.

```typescript
// ✅ GOOD: Server Component importing Client Component
import InteractiveButton from './InteractiveButton';

async function Page() {
  const data = await fetchData();
  return (
    <div>
      <p>{data}</p>
      <InteractiveButton />
    </div>
  );
}

// ✅ GOOD: Client Component
'use client';
import { useState } from 'react';

export default function InteractiveButton() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

## Hooks Rules

- **Only call hooks in Client Components**: Hooks only work in components marked with `'use client'`
- **Call hooks at top level**: Never call hooks conditionally or in loops
- **Follow Rules of Hooks**: Always call hooks in the same order
- **Use `use` hook for promises**: React 19's `use` hook can consume promises conditionally

```typescript
// ✅ GOOD: Hooks at top level
'use client';
function Component({ shouldFetch, fetchPromise }) {
  const [state, setState] = useState(0);

  if (shouldFetch) {
    const data = use(fetchPromise); // ✅ use can be conditional
    return <div>{data}</div>;
  }

  return <div>{state}</div>;
}

// ❌ BAD: Conditional hook call
function Component({ condition }) {
  if (condition) {
    const [state, setState] = useState(0); // ❌ Can't conditionally call hooks
  }
}
```

## React 19 New Features

- **Native metadata support**: Can render `<title>`, `<meta>`, `<link>` directly in components
- **`useFormStatus` hook**: Access form submission status in child components
- **`useActionState` hook**: Handle async actions with state management
- **`useOptimistic` hook**: Optimistic updates for better UX

```typescript
// ✅ GOOD: Native metadata in React 19
function BlogPost({ post }) {
  return (
    <article>
      <title>{post.title}</title>
      <meta name="author" content={post.author} />
      <h1>{post.title}</h1>
      <p>{post.content}</p>
    </article>
  );
}

// ✅ GOOD: useFormStatus hook
'use client';
import { useFormStatus } from 'react-dom';

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}>Submit</button>;
}
```

## State Management

- **Use `useState` for local state**: Simple component state
- **Use `useReducer` for complex state**: Multiple related state values
- **Lift state up**: Share state between components via props
- **Use Context sparingly**: Only for truly global state

## Effects and Side Effects

- **Minimize `useEffect` usage**: Prefer Server Components for data fetching
- **Clean up effects**: Always return cleanup function from `useEffect`
- **Include dependencies**: Always include all dependencies in dependency array
- **Use `useSyncExternalStore`**: For subscribing to external stores

```typescript
// ✅ GOOD: Proper useEffect with cleanup
'use client';
import { useEffect } from 'react';

function ChatRoom({ roomId }) {
  useEffect(() => {
    const connection = createConnection(roomId);
    connection.connect();
    return () => {
      connection.disconnect(); // ✅ Cleanup
    };
  }, [roomId]); // ✅ Dependencies included
}
```

## Performance Optimization

- **Use `memo` for expensive components**: Prevent unnecessary re-renders
- **Use `useMemo` for expensive calculations**: Cache computed values
- **Use `useCallback` for stable function references**: Prevent child re-renders
- **Lazy load components**: Use `React.lazy()` and `Suspense`

```typescript
// ✅ GOOD: Memoization
'use client';
import { memo, useMemo, useCallback } from 'react';

const ExpensiveComponent = memo(function ExpensiveComponent({ data }) {
  const processed = useMemo(() => {
    return expensiveCalculation(data);
  }, [data]);

  return <div>{processed}</div>;
});

function Parent({ items }) {
  const handleClick = useCallback((id) => {
    console.log(id);
  }, []);

  return items.map(item => (
    <ExpensiveComponent key={item.id} data={item} onClick={handleClick} />
  ));
}
```

## Component Patterns

- **Keep components pure**: Same props = same output
- **Extract custom hooks**: Reuse logic across components
- **Use composition**: Prefer composition over inheritance
- **Single responsibility**: Each component should do one thing

```typescript
// ✅ GOOD: Custom hook for reusable logic
'use client';
function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    function handleOnline() { setIsOnline(true); }
    function handleOffline() { setIsOnline(false); }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

// ✅ GOOD: Using the custom hook
function StatusBar() {
  const isOnline = useOnlineStatus();
  return <h1>{isOnline ? '✅ Online' : '❌ Disconnected'}</h1>;
}
```

## TypeScript with React

- **Type component props**: Always define prop types/interfaces
- **Use `React.ReactNode`** for children: Most flexible type
- **Use generic components**: For reusable component patterns
- **Type event handlers**: Properly type onClick, onChange, etc.

```typescript
// ✅ GOOD: Typed component props
interface ButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

function Button({ children, onClick, disabled = false }: ButtonProps) {
  return (
    <button onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
```

## Error Handling

- **Use Error Boundaries**: Catch errors in component tree
- **Handle async errors**: Use try/catch in async functions
- **Provide fallback UI**: Show user-friendly error messages

## Accessibility

- **Use semantic HTML**: `<button>`, `<nav>`, `<main>`, etc.
- **Add ARIA labels**: When semantic HTML isn't enough
- **Keyboard navigation**: Ensure all interactive elements are keyboard accessible
- **Focus management**: Manage focus for modals and dynamic content

## Best Practices

- **Never mutate props**: Props are read-only
- **Never mutate state directly**: Always use setState or updater functions
- **Key prop for lists**: Always provide stable, unique keys
- **Avoid index as key**: Use IDs when possible

```typescript
// ✅ GOOD: Using ID as key
{items.map(item => (
  <Item key={item.id} data={item} />
))}

// ❌ BAD: Using index as key
{items.map((item, index) => (
  <Item key={index} data={item} />
))}
```
