import { z } from 'zod'

/**
 * One row from GET /sales-incharge-admin/product-divisions. `company_id` is
 * null for a global division that belongs to no company.
 */
export const productDivisionSchema = z.object({
  id: z.number(),
  company_id: z.number().nullish(),
  name: z.string(),
  description: z.string().nullish(),
})

/** The list envelope: a page of divisions plus the standard pagination fields. */
export const productDivisionListResponseSchema = z.object({
  product_divisions: z.array(productDivisionSchema),
  total: z.number().optional(),
  page: z.number().optional(),
  page_size: z.number().optional(),
  total_pages: z.number().optional(),
})

export type ProductDivisionRow = z.infer<typeof productDivisionSchema>
