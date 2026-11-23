// Loading, error (with retry) and empty states, used on every page (SPECS §7).

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="animate-pulse space-y-3">
      <div className="h-5 w-1/3 bg-stone-200 rounded" />
      <div className="h-40 bg-stone-200 rounded" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="border border-red-300 bg-red-50 rounded p-4 text-sm">
      <p className="font-semibold">Could not load the data.</p>
      <p className="text-stone-700">
        {String(error)}. The API may be waking up (the free server sleeps and takes about a minute).
      </p>
      <button onClick={retry} className="mt-2 px-3 py-1 rounded bg-red-700 text-white focus:outline focus:outline-2">
        Try again
      </button>
    </div>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <p className="text-stone-600 italic">{text}</p>;
}
