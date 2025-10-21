import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.string().optional().default('1').transform(Number),
  limit: z.string().optional().default('10').transform(Number),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type PaginationParams = z.infer<typeof paginationSchema>;

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder: 'asc' | 'desc';
}

export const getPaginationOptions = (params: PaginationParams): PaginationOptions => {
  const page = Math.max(1, params.page);
  const limit = Math.min(100, Math.max(1, params.limit)); // Max 100 items per page

  return {
    page,
    limit,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  };
};

export const calculateSkip = (page: number, limit: number): number => {
  return (page - 1) * limit;
};

export interface PaginationResult<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export const createPaginationResult = <T>(
  data: T[],
  page: number,
  limit: number,
  total: number
): PaginationResult<T> => {
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};
