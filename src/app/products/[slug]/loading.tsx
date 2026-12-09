export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="h-96 rounded-2xl bg-slate-200" />
        <div className="space-y-4">
          <div className="h-4 w-32 rounded bg-slate-200" />
          <div className="h-9 w-3/4 rounded bg-slate-200" />
          <div className="h-8 w-40 rounded bg-slate-200" />
          <div className="h-24 rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
