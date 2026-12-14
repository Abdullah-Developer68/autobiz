// Compile-time guarded dev-only mock mode check (dead-code eliminated in production builds).
export function isDevMockModeEnabled(): boolean {
  return process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_API_MOCKS === "1";
}
