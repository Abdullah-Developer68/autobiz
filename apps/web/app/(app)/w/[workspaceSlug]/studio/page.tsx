// Video Studio (Module 9: AI video): storyboard, editor and AI clip screens.
import { Suspense } from "react";
import { StudioView } from "@/components/studio";

export default function StudioPage() {
  return (
    <Suspense fallback={null}>
      <StudioView />
    </Suspense>
  );
}
