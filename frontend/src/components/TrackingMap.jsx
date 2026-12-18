import { lazy, Suspense } from "react";

const LiveMap = lazy(() => import("./LiveMap"));

export default function TrackingMap(props) {
  return (
    <Suspense fallback={<p role="status" className="bg-paper p-4 text-sm">Loading map...</p>}>
      <LiveMap {...props} />
    </Suspense>
  );
}
