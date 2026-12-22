import type { CollectionBeforeOperationHook } from "payload"

const MAX_PUBLIC_LIMIT = 20

// Anonymous `?limit=0` returns a whole collection, uncached: a cheap way to burn the Vercel quota.
export const clampPublicLimit: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation !== "read" || req.user || req.payloadAPI !== "REST") return args

  const limit = Number((args as { limit?: number }).limit)
  return {
    ...args,
    limit: limit >= 1 ? Math.min(limit, MAX_PUBLIC_LIMIT) : MAX_PUBLIC_LIMIT,
    pagination: true,
  }
}
