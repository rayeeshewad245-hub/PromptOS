---
name: API server auth user typing
description: How to access req.user.id in Express routes given the broken AuthUser type in api-zod.
---

`AuthUser` is imported from `@workspace/api-zod` in `authMiddleware.ts` and `auth.ts`, but it is NOT exported from that package — pre-existing TS error. As a result, `Express.User` (which extends AuthUser) has no known properties at the TypeScript level, so `req.user.id` fails to type-check.

**Fix:** Add a local uid helper in any route file that needs the user id:

```typescript
const uid = (u: Express.User) => (u as unknown as { id: string }).id;
```

Then use `uid(req.user)` after the `req.isAuthenticated()` guard.

**Why:** The session data always has `user.id` at runtime (validated in authMiddleware line 72: `session.user?.id`). The TypeScript gap is purely a missing export in api-zod — not a runtime issue.

**How to apply:** Any new route that reads `req.user.id` should define this one-liner helper at the top of the file.
