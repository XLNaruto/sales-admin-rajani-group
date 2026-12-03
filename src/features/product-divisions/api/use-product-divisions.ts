import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { fetchAllProductDivisions } from './product-division-api'

/**
 * Every active product division (all pages loaded), plus ready-made dropdown
 * options (`value` = stringified id, `label` = name).
 */
export function useProductDivisions() {
  const query = useQuery({
    queryKey: queryKeys.productDivisions.list(),
    queryFn: fetchAllProductDivisions,
    staleTime: 5 * 60 * 1000,
  })

  const options = useMemo(
    () => (query.data ?? []).map((d) => ({ value: String(d.id), label: d.name })),
    [query.data],
  )

  return { ...query, divisions: query.data ?? [], options }
}
