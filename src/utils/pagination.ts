export interface PageQuery {
  limit: number
  page: number
}

export const toSkipTake = ({ page, limit }: PageQuery) => ({ skip: (page - 1) * limit, take: limit })

export const buildPageMeta = ({ page, limit }: PageQuery, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
})
