/**
 * Route-level loading skeleton for the owner dashboard. Streamed instantly on
 * navigation while the Server Component fetches summary/arrears/room-grid data.
 */
const SKELETON_CELLS = Array.from({ length: 12 }, (_, i) => `cell-${i}`);
const SKELETON_CARDS = ["hunian", "unpaid", "proofs"];

export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse" aria-hidden="true">
      <div className="h-8 w-56 bg-muted" />
      <div className="mt-2 h-4 w-72 bg-muted" />

      <div className="mt-6 grid gap-px border bg-border sm:grid-cols-3">
        {SKELETON_CARDS.map((id) => (
          <div key={id} className="bg-background p-4">
            <div className="h-3 w-24 bg-muted" />
            <div className="mt-3 h-7 w-28 bg-muted" />
            <div className="mt-2 h-3 w-20 bg-muted" />
          </div>
        ))}
      </div>

      <div className="mt-10 h-6 w-40 bg-muted" />
      <div className="mt-4 h-40 border bg-muted/40" />

      <div className="mt-10 h-6 w-40 bg-muted" />
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {SKELETON_CELLS.map((id) => (
          <div key={id} className="h-11 border bg-muted/40" />
        ))}
      </div>
    </div>
  );
}
