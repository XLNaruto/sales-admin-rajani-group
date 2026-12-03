import { http } from '@/lib/http'
import { endpoints } from '@/lib/endpoints'
import { asApiError } from '@/lib/api-error'
import { productDivisionListResponseSchema } from '../schemas'
import type { ProductDivision } from '../types'

/** The API caps `page_size` at 100. */
const PAGE_SIZE = 100
/** Safety stop so a misbehaving `total_pages` can't loop forever. */
const MAX_PAGES = 50

/**
 * GET /sales-incharge-admin/product-divisions — every active division, across
 * all pages. No `company_id` filter is sent, so divisions of every company
 * (plus the global ones) come back.
 */
export async function fetchAllProductDivisions(): Promise<ProductDivision[]> {
  try {
    const out: ProductDivision[] = []
    let page = 1
    let totalPages = 1
    do {
      const raw = await http.get<unknown>(endpoints.PRODUCT_DIVISIONS.LIST, {
        params: { page, page_size: PAGE_SIZE },
      })
      const res = productDivisionListResponseSchema.parse(raw)
      for (const d of res.product_divisions) {
        out.push({ id: d.id, name: d.name, companyId: d.company_id ?? null })
      }
      totalPages = res.total_pages ?? 1
      page += 1
    } while (page <= totalPages && page <= MAX_PAGES)
    return out
  } catch (error) {
    throw asApiError(error, "Couldn't load the product divisions.")
  }
}
