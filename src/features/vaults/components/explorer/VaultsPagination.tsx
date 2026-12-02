"use client";

import React from "react";

interface VaultsPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  displayedItemsCount: number;
  onPageChange: (page: number) => void;
}

export function VaultsPagination({
  currentPage,
  totalPages,
  totalItems,
  displayedItemsCount,
  onPageChange,
}: VaultsPaginationProps) {
  return (
    <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between text-xs text-secondary">
      <div>
        <span>
          Showing {displayedItemsCount} of {totalItems} opportunities.
        </span>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            className="rounded-md border border-border bg-surface px-3 py-1.5 font-medium text-primary transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-muted cursor-pointer"
          >
            Previous
          </button>
          <span className="px-2 font-medium text-primary tabular-nums">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            className="rounded-md border border-border bg-surface px-3 py-1.5 font-medium text-primary transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-muted cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
