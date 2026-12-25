import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from "@angular/core";
import { NbInputModule } from "@nebular/theme";

/** "7:5" and "abc" stay as typed (and invalid); "7:05", "730" and "7h30" become HH:mm. */
export function normalizeTime(text: string): string {
  const m = /^(\d{1,2})\s*[:h.]\s*(\d{2})$|^(\d{1,2})(\d{2})$/i.exec(
    text.trim(),
  );
  if (!m) return text;
  const hour = m[1] ?? m[3],
    minute = m[2] ?? m[4];
  return +hour < 24 && +minute < 60
    ? hour.padStart(2, "0") + ":" + minute
    : text;
}
export const isTime = (text: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(text);

/**
 * 24-hour HH:mm text field with half-hour suggestions. It reports what is typed, valid or not, so the page can say
 * what is wrong; the Nebular time picker silently puts the previous time back.
 */
@Component({
  selector: "app-time-field",
  imports: [NbInputModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<input
      #box
      nbInput
      fullWidth
      autocomplete="off"
      placeholder="HH:mm"
      maxlength="5"
      [id]="fieldId()"
      [attr.list]="fieldId() + '-list'"
      [value]="value()"
      (input)="changed.emit(box.value)"
      (change)="changed.emit(normalize(box.value))"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [attr.aria-describedby]="describedBy() || null"
    /><datalist [id]="fieldId() + '-list'">
      @for (time of suggestions; track time) {
        <option [value]="time"></option>
      }
    </datalist>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
  `,
})
export class TimeFieldComponent {
  readonly fieldId = input.required<string>();
  readonly value = input.required<string>();
  readonly invalid = input(false);
  readonly describedBy = input("");
  readonly changed = output<string>();
  readonly normalize = normalizeTime;
  readonly suggestions = Array.from(
    { length: 48 },
    (_, i) => String(i >> 1).padStart(2, "0") + (i % 2 ? ":30" : ":00"),
  );
}
