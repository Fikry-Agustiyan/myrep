export default function LoadingAdmin() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat panel admin"
      className="flex min-h-screen flex-col bg-surface-light-muted lg:flex-row"
    >
      <div className="h-16 w-full bg-rds-teal-25 lg:h-auto lg:min-h-screen lg:w-60 lg:shrink-0" />

      <div className="flex-1 p-4 sm:p-6">
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-6">
          <div className="h-10 w-64 rounded-lg bg-border-light" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((indeks) => (
              <div
                key={indeks}
                className="h-32 rounded-2xl border border-border-light bg-base-white p-6"
              />
            ))}
          </div>
          <div className="h-44 rounded-2xl border border-border-light bg-base-white p-6" />
        </div>
      </div>
    </div>
  );
}
