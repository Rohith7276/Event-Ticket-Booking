export default function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}) {
  if (totalPages <= 1 || totalItems <= 0) {
    return null;
  }

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
      <p className="font-mono text-xs text-[var(--text-muted)]">
        Showing {startItem}&ndash;{endItem} of {totalItems}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#C82323] dark:hover:border-[#E03E3E] hover:text-[#C82323] dark:hover:text-[#E03E3E] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
        >
          Previous
        </button>

        {pageNumbers.map((pageNum) => {
          const isCurrent = pageNum === currentPage;
          return (
            <button
              key={pageNum}
              type="button"
              aria-current={isCurrent ? "page" : undefined}
              onClick={() => onPageChange(pageNum)}
              className={`min-w-8 rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                isCurrent
                  ? "bg-[#C82323] dark:bg-[#E03E3E] text-white"
                  : "border border-[var(--border-input)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[#C82323] dark:hover:border-[#E03E3E] hover:text-[var(--text-primary)]"
              }`}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="rounded-lg border border-[var(--border-input)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[#C82323] dark:hover:border-[#E03E3E] hover:text-[#C82323] dark:hover:text-[#E03E3E] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
        >
          Next
        </button>
      </div>
    </div>
  );
}
