---
title: TypeScript 5 Best Practices
version: 5.x
description: Rules for TypeScript 5 with strict mode and type safety
apply: intelligently
---

# TypeScript 5 Rules

## Strict Mode Configuration

- **ALWAYS enable strict mode**: Set `"strict": true` in `tsconfig.json`
- **Enable all strict checks**: Use `strictNullChecks`, `strictFunctionTypes`, etc.
- **No implicit any**: Always explicitly type variables
- **Strict property initialization**: Initialize class properties

```json
// ✅ GOOD: Strict TypeScript configuration
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictPropertyInitialization": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true
  }
}
```

## Type Definitions

- **Always type function parameters**: Never use `any` for parameters
- **Use explicit return types**: Especially for public APIs
- **Prefer interfaces for objects**: Use `interface` for object shapes
- **Use type aliases for unions**: Use `type` for union/intersection types

```typescript
// ✅ GOOD: Explicit types
interface User {
  id: string;
  name: string;
  email: string;
}

function getUser(id: string): User | null {
  // ...
}

// ❌ BAD: Using any
function getUser(id: any): any {
  // ...
}
```

## Null and Undefined Handling

- **Use strict null checks**: Always handle `null` and `undefined`
- **Use optional chaining**: `obj?.prop` instead of `obj && obj.prop`
- **Use nullish coalescing**: `value ?? defaultValue`
- **Type guards**: Use type guards to narrow types

```typescript
// ✅ GOOD: Proper null handling
function processUser(user: User | null): string {
  if (!user) {
    return 'No user';
  }
  return user.name;
}

// ✅ GOOD: Optional chaining and nullish coalescing
const name = user?.name ?? 'Unknown';
const email = user?.email?.toLowerCase() ?? '';
```

## Generic Types

- **Use generics for reusable code**: Make functions/components type-safe
- **Constrain generics**: Use `extends` to constrain generic types
- **Use default generic parameters**: When appropriate

```typescript
// ✅ GOOD: Generic function with constraints
function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

// ✅ GOOD: Generic component
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
}

function List<T>({ items, renderItem }: ListProps<T>) {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>{renderItem(item)}</li>
      ))}
    </ul>
  );
}
```

## Utility Types

- **Use built-in utility types**: `Partial`, `Pick`, `Omit`, `Record`, etc.
- **Create custom utility types**: When needed for domain logic
- **Use `as const`**: For literal types and readonly arrays

```typescript
// ✅ GOOD: Using utility types
type UserUpdate = Partial<Pick<User, 'name' | 'email'>>;
type UserKeys = keyof User;
type UserRecord = Record<string, User>;

// ✅ GOOD: Using as const
const colors = ['red', 'green', 'blue'] as const;
type Color = (typeof colors)[number]; // 'red' | 'green' | 'blue'
```

## Type Guards

- **Use type guards**: Narrow types safely
- **Create custom type guards**: For complex type narrowing
- **Use `in` operator**: Check for property existence

```typescript
// ✅ GOOD: Type guard function
function isUser(obj: unknown): obj is User {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'name' in obj &&
    'email' in obj
  );
}

function processData(data: unknown) {
  if (isUser(data)) {
    // TypeScript knows data is User here
    console.log(data.name);
  }
}
```

## Async and Promises

- **Type async functions**: Return `Promise<T>` explicitly
- **Handle promise errors**: Use try/catch or `.catch()`
- **Use `Awaited` utility type**: For unwrapping promise types

```typescript
// ✅ GOOD: Typed async function
async function fetchUser(id: string): Promise<User | null> {
  try {
    const response = await fetch(`/api/users/${id}`);
    if (!response.ok) return null;
    return response.json() as Promise<User>;
  } catch (error) {
    console.error('Failed to fetch user:', error);
    return null;
  }
}

// ✅ GOOD: Using Awaited
type UserData = Awaited<ReturnType<typeof fetchUser>>;
```

## Module System

- **Use ES modules**: `import`/`export` instead of `require`
- **Type imports**: Use `import type` for type-only imports
- **Barrel exports**: Create index files for clean imports

```typescript
// ✅ GOOD: Type-only import
import type { User } from './types';
import { fetchUser } from './api';

// ✅ GOOD: Barrel export
// types/index.ts
export type { User } from './user';
export type { Post } from './post';
```

## Error Handling

- **Type errors**: Create custom error classes
- **Use Result types**: For functional error handling
- **Never use `any` for errors**: Type error objects properly

```typescript
// ✅ GOOD: Typed error handling
class ValidationError extends Error {
  constructor(
    message: string,
    public field: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

function validateUser(data: unknown): User {
  if (!isUser(data)) {
    throw new ValidationError('Invalid user data', 'user');
  }
  return data;
}
```

## Configuration Best Practices

- **Set target appropriately**: Use `ES2017` or higher
- **Use module resolution**: `bundler` for Next.js
- **Enable incremental compilation**: Faster builds
- **Configure paths**: Use path aliases (`@/*`)

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

## Common Patterns

- **Discriminated unions**: For type-safe state machines
- **Branded types**: For type safety at runtime
- **Template literal types**: For string manipulation types

```typescript
// ✅ GOOD: Discriminated union
type Result<T> = { success: true; data: T } | { success: false; error: string };

// ✅ GOOD: Branded type
type UserId = string & { readonly brand: unique symbol };
function createUserId(id: string): UserId {
  return id as UserId;
}

// ✅ GOOD: Template literal type
type Route = `/${string}`;
type ApiRoute = `/api${Route}`;
```

## Code Quality

- **No unused variables**: Enable `noUnusedLocals`
- **No unused parameters**: Enable `noUnusedParameters`
- **No implicit returns**: Enable `noImplicitReturns`
- **Use ESLint**: Configure ESLint with TypeScript rules

## Next.js Specific

- **Type route params**: Use `generateStaticParams` return types
- **Type metadata**: Use `Metadata` type from `next`
- **Type server actions**: Properly type Server Action parameters
- **Type API routes**: Type request/response properly

```typescript
// ✅ GOOD: Typed Next.js route
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Title',
};

export default async function Page({ params }: { params: { id: string } }) {
  // ...
}
```
