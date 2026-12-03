export default function Loading() {
  return (
    <div className="animate-pulse space-y-8" aria-label="Loading">
      <div className="h-24 w-2/3 rounded-3xl bg-panel" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[4/5] rounded-[28px] bg-panel" />
        ))}
      </div>
    </div>
  );
}
