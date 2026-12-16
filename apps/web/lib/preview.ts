// Where generated sites are served (the API's preview proxy on its own origin, SPEC 13).
export const PREVIEW_URL = (process.env.NEXT_PUBLIC_PREVIEW_URL ?? "http://localhost:4100").replace(
  /\/+$/,
  "",
);
export const PREVIEW_ORIGIN = new URL(PREVIEW_URL).origin;

export function previewSrc(previewPath: string): string {
  return `${PREVIEW_URL}${previewPath}`;
}
