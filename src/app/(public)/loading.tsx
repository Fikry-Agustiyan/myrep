export default function LoadingPublik() {
  return (
    <div role="status" aria-busy="true" aria-label="Memuat halaman" className="w-full">
      <p className="sr-only">Memuat halaman…</p>
      <div aria-hidden="true" className="bg-rds-teal-25 py-16">
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col items-center gap-6 px-4 sm:px-6">
          <div className="h-12 w-full max-w-2xl rounded-xl bg-rds-teal-300" />
          <div className="h-14 w-full max-w-[649px] rounded-xl bg-rds-teal-300" />
        </div>
      </div>

      <div aria-hidden="true" className="bg-base-white py-12 lg:py-20">
        <div className="mx-auto max-w-[var(--container-max-width)] px-4 sm:px-6">
          <div className="mb-6 h-8 w-64 rounded-lg bg-surface-light-muted" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((indeks) => (
              <div
                key={indeks}
                className="min-h-[380px] rounded-2xl border border-border-light bg-surface-light-muted p-6"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
