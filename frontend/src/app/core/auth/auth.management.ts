import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiClient, ApiError } from '../api/api-client.service';

export interface SessionUser { readonly userId: string; readonly username: string; readonly expiresAt: string }
export interface Credentials { readonly username: string; readonly password: string }
export type AuthStatus = 'unknown' | 'authenticated' | 'guest' | 'error';
export interface AuthState { readonly status: AuthStatus; readonly user?: SessionUser; readonly error?: string }

/** Session state restored from the server cookie on startup, never from localStorage (FR-01-A05, data-model). */
@Injectable({ providedIn: 'root' })
export class AuthManagement {
  private readonly api = inject(ApiClient);
  readonly state = signal<AuthState>({ status: 'unknown' });
  readonly user = computed(() => this.state().user);
  private pending: Promise<void>;

  constructor() {
    this.api.onUnauthorized = () => this.expire();
    this.pending = this.check();
  }

  /** Resolves when the current session check (startup or retry) is done. */
  ready(): Promise<void> { return this.pending; }

  retry(): Promise<void> { this.pending = this.check(); return this.pending; }

  async login(credentials: Credentials): Promise<void> { this.authenticated(await this.api.post<SessionUser>('/api/auth/login', credentials)); }

  async register(credentials: Credentials): Promise<void> { this.authenticated(await this.api.post<SessionUser>('/api/auth/register', credentials)); }

  async logout(): Promise<void> {
    await this.api.post('/api/auth/logout');
    this.state.set({ status: 'guest' });
  }

  expire(): void { if (this.state().status === 'authenticated') this.state.set({ status: 'guest' }); }

  private authenticated(user: SessionUser): void { this.state.set({ status: 'authenticated', user }); }

  private async check(): Promise<void> {
    this.state.set({ status: 'unknown' });
    try { this.authenticated(await this.api.get<SessionUser>('/api/auth/me')); }
    catch (error) {
      const apiError = error as ApiError;
      this.state.set(apiError.kind === 'unauthorized' ? { status: 'guest' } : { status: 'error', error: apiError.message });
    }
  }
}
