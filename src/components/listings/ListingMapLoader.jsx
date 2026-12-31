import { Suspense, lazy } from "react";
import { loadFile } from "@/services/files/PageFileService";
import { cn } from "@/utils/styles/ClassNameUtility";

const MapCanvas = lazy(() =>
  loadFile(() => import("@/components/listings/ListingMap")),
);

export default function ListingMapLoader({ className, ...props }) {
  return (
    <Suspense
      fallback={
        <div className={cn("min-h-[26rem]", className)}>
          <div className="h-full min-h-[26rem] w-full animate-pulse rounded-2xl border border-surface-line bg-surface-sunken" />
        </div>
      }
    >
      <MapCanvas className={className} {...props} />
    </Suspense>
  );
}
