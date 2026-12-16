// Draggable vertical separator for resizable desktop panes (lg+ only).
"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "@/lib/utils";

type ResizeHandleProps = {
  value: number;
  min: number;
  max: number;
  defaultValue: number;
  onChange: (value: number) => void;
  side?: "left" | "right";
  label: string;
};

const KEYBOARD_STEP = 16;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function ResizeHandle({
  value,
  min,
  max,
  defaultValue,
  onChange,
  side = "right",
  label,
}: ResizeHandleProps) {
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    startX: number;
    startValue: number;
    originalUserSelect: string;
  } | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Window listeners keep the drag smooth over the preview iframe
  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = event.clientX - drag.startX;
      const next = side === "left" ? drag.startValue - dx : drag.startValue + dx;
      onChangeRef.current(clamp(next, min, max));
    };
    const finish = () => {
      const drag = dragRef.current;
      if (drag) document.body.style.userSelect = drag.originalUserSelect;
      dragRef.current = null;
      setDragging(false);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [dragging, min, max, side]);

  // Restore text selection if unmounted mid-drag
  useEffect(
    () => () => {
      if (dragRef.current) {
        document.body.style.userSelect = dragRef.current.originalUserSelect;
        dragRef.current = null;
      }
    },
    [],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    dragRef.current = {
      startX: event.clientX,
      startValue: value,
      originalUserSelect: document.body.style.userSelect,
    };
    document.body.style.userSelect = "none";
    setDragging(true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = side === "left" ? -1 : 1;
    const delta = (event.key === "ArrowRight" ? direction : -direction) * KEYBOARD_STEP;
    onChange(clamp(value + delta, min, max));
  };

  return (
    <>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={min}
        aria-valuemax={max}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
        onDoubleClick={() => onChange(clamp(defaultValue, min, max))}
        className={cn(
          "group relative hidden h-full w-[6px] shrink-0 cursor-col-resize touch-none outline-none lg:block",
          "focus-visible:bg-ab-accent/10",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors",
            dragging ? "bg-ab-accent" : "bg-ab-line group-hover:bg-ab-accent",
          )}
        />
      </div>
      {dragging && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-50 cursor-col-resize bg-transparent"
        />
      )}
    </>
  );
}
