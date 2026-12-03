import { ApiError, errorCode } from '@/lib/api-error'
import type { ProductDivision } from '../types'

export const PRODUCT_DIVISION_NOT_FOUND = 'PRODUCT_DIVISION_NOT_FOUND'

/**
 * Company ids (as strings) covered by the selected divisions — unique, in
 * selection order. Global divisions (no company) contribute nothing.
 */
export function companyIdsOfDivisions(
  divisionIds: readonly string[],
  divisions: readonly ProductDivision[],
): string[] {
  const byId = new Map(divisions.map((d) => [String(d.id), d.companyId]))
  const out: string[] = []
  for (const id of divisionIds) {
    const companyId = byId.get(id)
    if (companyId == null) continue
    const key = String(companyId)
    if (!out.includes(key)) out.push(key)
  }
  return out
}

/**
 * For a PRODUCT_DIVISION_NOT_FOUND error, the ids (as strings) of the divisions
 * that no longer exist; null for any other error.
 */
export function missingDivisionIds(error: unknown): string[] | null {
  if (errorCode(error) !== PRODUCT_DIVISION_NOT_FOUND) return null
  const details = error instanceof ApiError ? error.details : undefined
  const ids =
    details && typeof details === 'object' && 'division_ids' in details
      ? (details as { division_ids: unknown }).division_ids
      : undefined
  return Array.isArray(ids) ? ids.map(String) : []
}
