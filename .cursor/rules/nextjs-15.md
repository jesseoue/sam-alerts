---
title: Next.js 15 Best Practices
version: 15.1.4
description: Rules for building Next.js 15 applications with App Router, Server Components, and Server Actions
apply: intelligently
---

# Next.js 15 Rules

## App Router Architecture

- **ALWAYS use App Router** (`app/` directory) instead of Pages Router (`pages/`)
- **Server Components by default**: Components are Server Components unless marked with `'use client'`
- **Only add `'use client'` when necessary**: Use for interactivity (hooks, event handlers, browser APIs)
- **Use async Server Components** for data fetching: `async function Page() { const data = await fetch(...) }`

## Server Components Best Practices

- **Fetch data directly in Server Components**: Use `await` directly in component body, not `useEffect`
- **Never use hooks in Server Components**: `useState`, `useEffect`, `useContext` are client-only
- **Pass data as props**: Server Components can pass data to Client Components as props
- **Use `async`/`await` directly**: No need for separate data fetching functions in Server Components

```typescript
// ✅ GOOD: Server Component with direct data fetching
async function Page() {
  const data = await db.query();
  return <div>{data}</div>;
}

// ❌ BAD: Using useEffect in Server Component
function Page() {
  useEffect(() => { ... }); // This won't work!
}
```

## Server Actions

- **Use Server Actions for mutations**: Mark functions with `'use server'` directive
- **Always validate input**: Use Zod schemas for Server Action parameters
- **Handle errors gracefully**: Return proper error responses
- **Use `revalidatePath` or `revalidateTag`** after mutations to update cache

```typescript
// ✅ GOOD: Server Action with validation
'use server';
import { z } from 'zod';

const schema = z.object({ name: z.string().min(1) });

export async function createUser(formData: FormData) {
  const data = schema.parse({
    name: formData.get('name'),
  });
  // ... create user
  revalidatePath('/users');
}
```

## Route Handlers

- **Use Route Handlers** (`route.ts`) for API endpoints
- **Export named functions**: `GET`, `POST`, `PUT`, `DELETE`, etc.
- **Return `NextResponse`**: Use `NextResponse.json()` for JSON responses
- **Protect routes**: Always check authentication in protected routes

```typescript
// ✅ GOOD: Route Handler
import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ data: '...' });
}
```

## Metadata and SEO

- **Export `metadata` object** from page/layout files
- **Use dynamic metadata** with `generateMetadata` function for dynamic routes
- **React 19 supports native metadata**: Can render `<title>`, `<meta>` tags directly in components

```typescript
// ✅ GOOD: Static metadata
export const metadata: Metadata = {
  title: 'Page Title',
  description: 'Page description',
};

// ✅ GOOD: Dynamic metadata
export async function generateMetadata({ params }): Promise<Metadata> {
  const data = await fetchData(params.id);
  return {
    title: data.title,
  };
}
```

## Middleware

- **Use middleware for authentication**: Protect routes at the edge
- **Use `clerkMiddleware`** for Clerk authentication
- **Configure matcher properly**: Exclude static files and Next.js internals

```typescript
// ✅ GOOD: Middleware configuration
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtectedRoute = createRouteMatcher(['/dashboard(.*)']);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) await auth.protect();
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
```

## Performance Optimization

- **Use `loading.tsx`** for loading states
- **Use `error.tsx`** for error boundaries
- **Use `not-found.tsx`** for 404 pages
- **Lazy load Client Components**: Use `dynamic()` with `ssr: false` when appropriate
- **Optimize images**: Always use `next/image` component

## TypeScript Configuration

- **Strict mode enabled**: Keep `strict: true` in `tsconfig.json`
- **Use `NextConfig` type**: Import and use proper types for `next.config.ts`
- **Path aliases**: Use `@/*` for imports from `src/` directory

## File Organization

- **Co-locate components**: Keep related files together
- **Use route groups**: `(group)` for organization without affecting URLs
- **Use parallel routes**: `@slot` for advanced layouts
- **Use intercepting routes**: `(.)` for modals and overlays

## Caching and Revalidation

- **Understand caching strategies**: `force-cache`, `no-store`, `revalidate`
- **Use `revalidatePath`** after mutations
- **Use `revalidateTag`** for tagged revalidation
- **Set appropriate cache times**: Use `next: { revalidate: 3600 }` for ISR

## Error Handling

- **Use error boundaries**: `error.tsx` files catch errors
- **Handle async errors**: Use try/catch in Server Components
- **Return proper status codes**: 401 for unauthorized, 404 for not found, etc.

## Security

- **Never expose secrets**: Use environment variables, never commit `.env.local`
- **Validate all inputs**: Use Zod schemas for validation
- **Protect API routes**: Always check authentication
- **Use HTTPS in production**: Ensure secure connections
