import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthManagement } from "./auth.management";

/** Waits for the session check; guests (and an unreachable server) go to login with the internal target (FR-01-A04/A07). */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthManagement),
    router = inject(Router);
  await auth.ready();
  return (
    auth.state().status === "authenticated" ||
    router.createUrlTree(["/login"], { queryParams: { returnUrl: state.url } })
  );
};

/** Prefixes of pages that show account data; leaving them is required before logout clears the UI (FR-01-A06). */
export const PRIVATE_PREFIXES = [
  "/tools/notes",
  "/tools/reminders",
  "/tools/svg-library/account",
  "/tools/daily-info",
  "/settings",
] as const;
