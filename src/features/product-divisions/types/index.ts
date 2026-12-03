/** A product division as the forms use it. */
export interface ProductDivision {
  id: number
  name: string
  /** Owning company (tenant) id; null for a global division. */
  companyId: number | null
}
