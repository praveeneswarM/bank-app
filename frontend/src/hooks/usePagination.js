import { useState, useMemo, useCallback } from 'react';
import { PAGINATION } from '@/utils/constants';

/**
 * Custom hook for pagination logic
 * @param {Object} options - Pagination options
 * @param {number} options.totalItems - Total number of items
 * @param {number} options.initialPage - Initial page
 * @param {number} options.initialLimit - Initial items per page
 * @returns {Object} Pagination state and methods
 */
const usePagination = ({
  totalItems = 0,
  initialPage = PAGINATION.DEFAULT_PAGE,
  initialLimit = PAGINATION.DEFAULT_LIMIT,
} = {}) => {
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);

  const totalPages = useMemo(() => Math.ceil(totalItems / limit), [totalItems, limit]);

  const nextPage = useCallback(() => {
    setPage((p) => Math.min(p + 1, totalPages));
  }, [totalPages]);

  const prevPage = useCallback(() => {
    setPage((p) => Math.max(p - 1, 1));
  }, []);

  const goToPage = useCallback(
    (newPage) => {
      setPage(Math.min(Math.max(newPage, 1), totalPages));
    },
    [totalPages]
  );

  const changeLimit = useCallback((newLimit) => {
    setLimit(newLimit);
    setPage(1); // Reset to first page when changing limit
  }, []);

  return {
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
    nextPage,
    prevPage,
    goToPage,
    changeLimit,
  };
};

export default usePagination;