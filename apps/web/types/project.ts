// Web-only project filter and view mode types.
import type { ProjectStatus } from "@autobiz/types";

export type ProjectFilter = "all" | ProjectStatus;
export type ProjectViewMode = "grid" | "list";
