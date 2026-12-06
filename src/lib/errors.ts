export class AppError extends Error {
  constructor(
    message: string,
    readonly code:
      | "unauthenticated"
      | "forbidden"
      | "not_found"
      | "validation"
      | "conflict"
      | "not_configured"
      | "provider_error",
    readonly status: number,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const unauthenticated = () => new AppError("Sign in to continue", "unauthenticated", 401);
export const forbidden = (what = "You do not have access to this resource") =>
  new AppError(what, "forbidden", 403);
export const notFound = (what = "Not found") => new AppError(what, "not_found", 404);
export const validation = (message: string) => new AppError(message, "validation", 422);
export const conflict = (message: string) => new AppError(message, "conflict", 409);
export const notConfigured = (what: string) =>
  new AppError(`${what} is not configured. Add the credentials to the environment to enable it.`, "not_configured", 503);
