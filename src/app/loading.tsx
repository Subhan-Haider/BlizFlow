export default function Loading() {
  return (
    <div role="status" className="mx-auto w-full max-w-5xl px-5 py-12 text-sm text-muted-foreground">
      <div className="mb-4 h-1 w-16 rounded-full bg-emerald-700 motion-safe:animate-pulse" aria-hidden="true" />
      Loading page…
    </div>
  );
}
