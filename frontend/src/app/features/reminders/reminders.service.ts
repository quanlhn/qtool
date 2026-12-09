import { Injectable, inject } from "@angular/core";
import { ApiClient } from "../../core/api/api-client.service";

export type ReminderStatus = "PENDING" | "DUE" | "COMPLETED";
export interface ReminderInput {
  readonly title: string;
  readonly content: string;
  readonly localDueAt: string;
  readonly timeZone: string;
}
export interface Reminder extends ReminderInput {
  readonly id: string;
  readonly dueAt: string;
  readonly status: ReminderStatus;
  readonly scheduleVersion: number;
  readonly completedAt: string | null;
}

/** FR-02 API calls (docs/openapi.yaml tag reminders). */
@Injectable({ providedIn: "root" })
export class RemindersService {
  private readonly api = inject(ApiClient);
  list(): Promise<Reminder[]> {
    return this.api.get("/api/reminders");
  }
  create(input: ReminderInput): Promise<Reminder> {
    return this.api.post("/api/reminders", input);
  }
  update(id: string, input: ReminderInput): Promise<Reminder> {
    return this.api.put(`/api/reminders/${encodeURIComponent(id)}`, input);
  }
  complete(id: string): Promise<Reminder> {
    return this.api.post(`/api/reminders/${encodeURIComponent(id)}/complete`);
  }
  delete(id: string): Promise<void> {
    return this.api.delete(`/api/reminders/${encodeURIComponent(id)}`);
  }
}
