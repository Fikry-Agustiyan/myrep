export default function Memuat() {
  return (
    <div role="status" aria-busy="true" className="mx-auto w-full max-w-6xl px-4 py-10">
      <div aria-hidden="true" className="h-8 w-2/3 animate-pulse rounded bg-secondary" />
      <div
        aria-hidden="true"
        className="mt-6 aspect-[4/1] w-full animate-pulse rounded-lg bg-secondary"
      />
      <div aria-hidden="true" className="mt-6 h-4 w-full animate-pulse rounded bg-secondary" />
      <div aria-hidden="true" className="mt-3 h-4 w-5/6 animate-pulse rounded bg-secondary" />
      <p className="sr-only">Memuat halaman…</p>
    </div>
  );
}
