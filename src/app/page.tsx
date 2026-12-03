import { Suspense } from "react";
import { DocumentWorkspace } from "@/components/document-workspace";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
          Memuat STS Doc Studio...
        </div>
      }
    >
      <DocumentWorkspace />
    </Suspense>
  );
}
