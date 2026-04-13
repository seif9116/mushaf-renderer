import { Suspense } from "react";
import { MushafViewer } from "@/components/mushaf-viewer";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-dvh text-foreground/30">
          Loading...
        </div>
      }
    >
      <MushafViewer />
    </Suspense>
  );
}
