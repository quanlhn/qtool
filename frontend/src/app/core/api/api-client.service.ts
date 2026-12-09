import {
  HttpClient,
  HttpErrorResponse,
  HttpParams,
} from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable, firstValueFrom } from "rxjs";

/** Service-core for /api (CODING-PRINCIPLES §7, research R11). Errors become ApiError; bodies never reach logs. */
export type ApiErrorKind =
  | "network"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "validation"
  | "quota"
  | "server";
export interface FieldError {
  readonly field: string;
  readonly message: string;
}
export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors: readonly FieldError[] = [],
    readonly body: Record<string, unknown> = {},
  ) {
    super(message);
  }
  fieldMessage(field: string): string {
    return this.fieldErrors.find((e) => e.field === field)?.message ?? "";
  }
}
const KIND: Readonly<Record<number, ApiErrorKind>> = {
  400: "validation",
  401: "unauthorized",
  403: "forbidden",
  404: "not-found",
  409: "conflict",
  422: "quota",
};
export const NETWORK_MESSAGE =
  "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof HttpErrorResponse))
    return new ApiError("network", 0, "NETWORK", NETWORK_MESSAGE);
  const body =
    error.error && typeof error.error === "object" && "code" in error.error
      ? (error.error as Record<string, unknown>)
      : null;
  if (error.status === 0 || (!body && error.status >= 500))
    return new ApiError(
      error.status ? "server" : "network",
      error.status,
      "NETWORK",
      error.status ? "Máy chủ đang gặp lỗi, hãy thử lại." : NETWORK_MESSAGE,
    );
  const kind = KIND[error.status] ?? "server";
  return new ApiError(
    kind,
    error.status,
    String(body?.["code"] ?? "ERROR"),
    String(body?.["message"] ?? "Máy chủ đang gặp lỗi, hãy thử lại."),
    (body?.["fieldErrors"] as FieldError[] | undefined) ?? [],
    body ?? {},
  );
}

@Injectable({ providedIn: "root" })
export class ApiClient {
  private readonly http = inject(HttpClient);
  /** Set by AuthManagement: a private request got 401, so the session is gone (FR-01-A05). */
  onUnauthorized?: () => void;

  get<T>(path: string, params?: Record<string, string>): Promise<T> {
    return this.send(
      () =>
        this.http.get<T>(path, {
          params: new HttpParams({ fromObject: params ?? {} }),
        }),
      path,
    );
  }
  post<T>(path: string, body: unknown = null): Promise<T> {
    return this.send(() => this.http.post<T>(path, body), path);
  }
  put<T>(path: string, body: unknown): Promise<T> {
    return this.send(() => this.http.put<T>(path, body), path);
  }
  delete(path: string): Promise<void> {
    return this.send(() => this.http.delete<void>(path), path);
  }
  getBlob(path: string): Promise<Blob> {
    return this.send(() => this.http.get(path, { responseType: "blob" }), path);
  }

  private async send<T>(
    request: () => Observable<T>,
    path: string,
    retried = false,
  ): Promise<T> {
    try {
      return await firstValueFrom(request());
    } catch (raw) {
      const error = toApiError(raw);
      // The first state-changing request may run before the XSRF-TOKEN cookie exists; the 403 response sets it.
      if (error.code === "CSRF_REJECTED" && !retried)
        return this.send(request, path, true);
      if (error.kind === "unauthorized" && !path.startsWith("/api/auth/"))
        this.onUnauthorized?.();
      throw error;
    }
  }
}
