---
title: React Hook Form Best Practices
version: 7.54.2
description: Rules for React Hook Form with Zod validation and form management
apply: intelligently
---

# React Hook Form Rules

## Basic Setup

- **Use `useForm` hook**: Core hook for form management
- **Register fields**: Use `register()` function for inputs
- **Handle submission**: Use `handleSubmit()` wrapper
- **Access form state**: Use `formState` for errors, validation, etc.

```typescript
// ✅ GOOD: Basic form setup
'use client';
import { useForm } from 'react-hook-form';

function MyForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    console.log(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('name', { required: 'Name is required' })} />
      {errors.name && <span>{errors.name.message}</span>}
      <button type="submit" disabled={isSubmitting}>
        Submit
      </button>
    </form>
  );
}
```

## Zod Integration

- **Use `zodResolver`**: Integrate Zod schemas with React Hook Form
- **Define schemas**: Create Zod schemas for validation
- **Infer types**: Use `z.infer` to get TypeScript types
- **Handle validation errors**: Display Zod error messages

```typescript
// ✅ GOOD: Zod integration
'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  age: z.number().min(18, 'Must be 18+'),
});

type FormData = z.infer<typeof schema>;

function MyForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data: FormData) => {
    console.log(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('name')} />
      {errors.name && <span>{errors.name.message}</span>}

      <input {...register('email')} type="email" />
      {errors.email && <span>{errors.email.message}</span>}

      <input {...register('age', { valueAsNumber: true })} type="number" />
      {errors.age && <span>{errors.age.message}</span>}

      <button type="submit">Submit</button>
    </form>
  );
}
```

## Validation Modes

- **Choose appropriate mode**: `onChange`, `onBlur`, `onSubmit`, `onTouched`, `all`
- **Use `onBlur` for better UX**: Validate on blur for less aggressive validation
- **Use `onChange` for real-time**: For immediate feedback
- **Default to `onSubmit`**: Most performant default

```typescript
// ✅ GOOD: Validation mode configuration
const { register, handleSubmit } = useForm({
  mode: 'onBlur', // Validate on blur
  reValidateMode: 'onChange', // Re-validate on change after first error
});
```

## Form State Management

- **Use `formState`**: Access errors, isValid, isDirty, isSubmitting, etc.
- **Track field state**: Use `getFieldState()` for individual fields
- **Use `watch`**: Watch specific fields for conditional logic
- **Use `setValue`**: Programmatically set field values

```typescript
// ✅ GOOD: Form state usage
const {
  register,
  watch,
  setValue,
  formState: { errors, isValid, isDirty, isSubmitting },
  getFieldState,
} = useForm();

const email = watch('email');
const emailState = getFieldState('email');

if (emailState.isDirty && !emailState.invalid) {
  // Field is valid and has been modified
}
```

## Error Handling

- **Display errors**: Show error messages next to fields
- **Use `setError`**: Set errors manually (e.g., from server)
- **Clear errors**: Use `clearErrors()` when needed
- **Handle server errors**: Map server validation errors to form fields

```typescript
// ✅ GOOD: Server error handling
const {
  register,
  handleSubmit,
  setError,
  formState: { errors },
} = useForm();

const onSubmit = async (data) => {
  try {
    const response = await fetch('/api/submit', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const serverErrors = await response.json();
      if (serverErrors.email) {
        setError('email', {
          type: 'server',
          message: serverErrors.email,
        });
      }
      return;
    }
  } catch (error) {
    setError('root', {
      type: 'server',
      message: 'Something went wrong',
    });
  }
};
```

## Default Values

- **Set default values**: Use `defaultValues` option
- **Use `reset`**: Reset form to default values
- **Reset after submission**: Reset form after successful submission
- **Use function for defaults**: Use function for dynamic defaults

```typescript
// ✅ GOOD: Default values
const { register, reset } = useForm({
  defaultValues: {
    name: '',
    email: '',
    age: 18,
  },
});

// Reset after successful submission
const onSubmit = async (data) => {
  await submitData(data);
  reset(); // Reset to default values
};
```

## Controlled Components

- **Use `Controller`**: For controlled components (e.g., React Select)
- **Use `useController`**: Hook version of Controller
- **Handle value changes**: Properly manage controlled component values

```typescript
// ✅ GOOD: Controlled component
import { Controller, useForm } from 'react-hook-form';

function MyForm() {
  const { control } = useForm();

  return (
    <Controller
      name="select"
      control={control}
      render={({ field }) => (
        <Select
          {...field}
          options={options}
          onChange={(value) => field.onChange(value)}
        />
      )}
    />
  );
}
```

## Performance Optimization

- **Minimize re-renders**: Use `shouldUnregister` for better performance
- **Use `useFormState`**: Subscribe to specific form state changes
- **Debounce validation**: Use `delayError` option
- **Avoid unnecessary watches**: Only watch fields you need

```typescript
// ✅ GOOD: Optimized form
const { register, control } = useForm({
  shouldUnregister: true, // Unregister fields on unmount
  delayError: 500, // Delay error display
});

// Subscribe to specific state
const { isSubmitting } = useFormState({ control });
```

## Server Actions Integration

- **Use with Server Actions**: React Hook Form works great with Next.js Server Actions
- **Handle FormData**: Use `formData` from Server Actions
- **Validate on server**: Always validate on server even with client validation
- **Handle server errors**: Map server errors back to form

```typescript
// ✅ GOOD: Server Action integration
'use client';
import { useForm } from 'react-hook-form';
import { createUser } from './actions';

function MyForm() {
  const { register, handleSubmit, setError } = useForm();

  const onSubmit = async (data) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      formData.append(key, value);
    });

    const result = await createUser(formData);

    if (result.error) {
      setError('root', { message: result.error });
    }
  };

  return <form onSubmit={handleSubmit(onSubmit)}>...</form>;
}
```

## Best Practices

- **Validate on both client and server**: Client for UX, server for security
- **Show loading states**: Use `isSubmitting` for submit button state
- **Handle async validation**: Use `validate` option for async checks
- **Use proper input types**: Set correct `type` attributes for better UX

```typescript
// ✅ GOOD: Complete form example
'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type FormData = z.infer<typeof schema>;

function LoginForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
  });

  const onSubmit = async (data: FormData) => {
    // Handle submission
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div>
        <input
          {...register('email')}
          type="email"
          placeholder="Email"
        />
        {errors.email && (
          <span className="error">{errors.email.message}</span>
        )}
      </div>

      <div>
        <input
          {...register('password')}
          type="password"
          placeholder="Password"
        />
        {errors.password && (
          <span className="error">{errors.password.message}</span>
        )}
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  );
}
```
