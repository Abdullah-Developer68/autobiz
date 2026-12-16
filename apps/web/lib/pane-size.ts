// Shared limits and viewport width for the resizable desktop panes.
"use client";

import { useSyncExternalStore } from "react";

export const SIDEBAR_WIDTH = { min: 200, max: 360, defaultValue: 248 } as const;
export const CHAT_WIDTH = { min: 300, max: 720, defaultValue: 388 } as const;
export const PREVIEW_MIN_WIDTH = 360;

export function clampPaneWidth(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

// Keeps the preview at least 360px wide when the chat pane is dragged
export function maxChatPaneWidth(viewportWidth: number, sidebarWidth: number): number {
  return Math.max(
    CHAT_WIDTH.min,
    Math.min(CHAT_WIDTH.max, viewportWidth - sidebarWidth - PREVIEW_MIN_WIDTH),
  );
}

function subscribeViewport(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function getViewportWidth(): number {
  return window.innerWidth;
}

function getServerViewportWidth(): number {
  return 1440;
}

export function useViewportWidth(): number {
  return useSyncExternalStore(subscribeViewport, getViewportWidth, getServerViewportWidth);
}
