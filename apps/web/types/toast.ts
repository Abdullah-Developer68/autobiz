// Web-only toast notification types.
export type ToastVariant = "default" | "success" | "error";

export type ToastItem = {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
};
