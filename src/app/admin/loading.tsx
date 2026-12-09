export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-8">
      <div className="flex gap-6">
        <div className="h-64 w-52 shrink-0 rounded-xl bg-slate-200" />
        <div className="flex-1 space-y-4">
          <div className="h-8 w-48 rounded bg-slate-200" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-slate-200" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
