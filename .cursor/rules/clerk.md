---
title: Clerk Authentication Best Practices
version: 6.9.3
description: Rules for Clerk authentication integration with Next.js App Router
apply: intelligently
---

# Clerk Rules

## Next.js App Router Integration

- **Use `auth()` helper**: Use `await auth()` in Server Components and Route Handlers
- **Use `getAuth()` for Pages Router**: Use `getAuth(req)` in Pages Router API routes
- **Protect routes with middleware**: Use `clerkMiddleware` for route protection
- **Use `auth.protect()`**: For automatic redirects on unauthenticated access

```typescript
// ✅ GOOD: Server Component authentication
import { auth } from '@clerk/nextjs/server';

export default async function Page() {
  const { userId } = await auth();

  if (!userId) {
    return <div>Please sign in</div>;
  }

  return <div>Welcome, {userId}</div>;
}

// ✅ GOOD: Route Handler authentication
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({ userId });
}
```

## Middleware Configuration

- **Use `clerkMiddleware`**: Wrap your middleware with Clerk's middleware
- **Use `createRouteMatcher`**: Define protected routes clearly
- **Configure matcher properly**: Exclude static files and Next.js internals
- **Use `auth.protect()`**: For automatic protection and redirects

```typescript
// ✅ GOOD: Middleware setup
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/settings(.*)',
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
```

## Client Components

- **Use `useAuth()` hook**: Access auth state in Client Components
- **Use `useUser()` hook**: Get user object in Client Components
- **Use Clerk components**: `<SignedIn>`, `<SignedOut>`, `<UserButton>`, etc.
- **Get tokens**: Use `getToken()` for API calls

```typescript
// ✅ GOOD: Client Component with Clerk
'use client';
import { useAuth, useUser } from '@clerk/nextjs';

export default function ClientComponent() {
  const { userId, isSignedIn } = useAuth();
  const { user } = useUser();

  if (!isSignedIn) {
    return <div>Please sign in</div>;
  }

  return <div>Welcome, {user?.firstName}</div>;
}
```

## Server Actions

- **Check authentication**: Always verify `userId` in Server Actions
- **Use `auth()` helper**: Get auth state in Server Actions
- **Handle errors**: Return proper error responses
- **Use `has()` for permissions**: Check user permissions when needed

```typescript
// ✅ GOOD: Protected Server Action
'use server';
import { auth } from '@clerk/nextjs/server';

export async function updateProfile(formData: FormData) {
  const { userId } = await auth();

  if (!userId) {
    return { error: 'Unauthorized' };
  }

  // Update profile logic
  return { success: true };
}
```

## Route Protection Patterns

- **Redirect to sign-in**: Use `redirectToSignIn()` for unauthenticated users
- **Check permissions**: Use `has()` for authorization checks
- **Use `auth.protect()`**: For automatic protection with redirects
- **Handle organization context**: Check `orgId` and `orgRole` when needed

```typescript
// ✅ GOOD: Protected page with redirect
import { auth } from '@clerk/nextjs/server';

export default async function ProtectedPage() {
  const { isAuthenticated, redirectToSignIn, userId } = await auth();

  if (!isAuthenticated) {
    return redirectToSignIn();
  }

  return <div>Protected content for {userId}</div>;
}

// ✅ GOOD: Permission-based protection
import { auth } from '@clerk/nextjs/server';

export default async function AdminPage() {
  const { has, userId } = await auth();

  if (!has({ permission: 'org:admin:manage' })) {
    return <div>Access denied</div>;
  }

  return <div>Admin panel</div>;
}
```

## API Route Protection

- **Always check authentication**: Verify `userId` in API routes
- **Return proper status codes**: 401 for unauthorized, 403 for forbidden
- **Use `currentUser()`**: Get full user object when needed
- **Handle errors gracefully**: Return JSON error responses

```typescript
// ✅ GOOD: Protected API route
import { auth, currentUser } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await currentUser();

  return NextResponse.json({ user });
}
```

## Environment Variables

- **Use `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`**: For client-side Clerk
- **Use `CLERK_SECRET_KEY`**: For server-side operations
- **Never expose secret key**: Keep `CLERK_SECRET_KEY` server-only
- **Configure webhooks**: Set up webhook endpoints properly

## Best Practices

- **Check auth early**: Verify authentication at the start of functions
- **Use type guards**: Type-check auth state properly
- **Handle loading states**: Show loading UI while checking auth
- **Cache user data**: Don't fetch user data unnecessarily

```typescript
// ✅ GOOD: Type-safe auth check
import { auth } from '@clerk/nextjs/server';

export default async function Page() {
  const authResult = await auth();

  if (!authResult.userId) {
    return <div>Please sign in</div>;
  }

  // TypeScript knows userId is string here
  return <div>User ID: {authResult.userId}</div>;
}
```

## Webhooks

- **Verify webhook signatures**: Always verify webhook requests
- **Handle webhook events**: Process user/organization events
- **Use webhook endpoints**: Create dedicated webhook route handlers
- **Handle errors**: Log and handle webhook processing errors

```typescript
// ✅ GOOD: Webhook handler
import { Webhook } from 'svix';
import { headers } from 'next/headers';

export async function POST(req: Request) {
  const headerPayload = await headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Error occurred', { status: 400 });
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);

  let evt: any;
  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    });
  } catch (err) {
    return new Response('Error occurred', { status: 400 });
  }

  // Process webhook event
  return new Response('', { status: 200 });
}
```

## Organization Features

- **Check organization membership**: Use `orgId` and `orgRole`
- **Use organization permissions**: Check permissions with `has()`
- **Handle organization context**: Switch between organizations properly
- **Protect org routes**: Verify organization membership

```typescript
// ✅ GOOD: Organization-based protection
import { auth } from '@clerk/nextjs/server';

export default async function OrgPage() {
  const { orgId, orgRole, has } = await auth();

  if (!orgId) {
    return <div>Please select an organization</div>;
  }

  if (!has({ permission: 'org:settings:read' })) {
    return <div>Insufficient permissions</div>;
  }

  return <div>Organization: {orgId}, Role: {orgRole}</div>;
}
```
