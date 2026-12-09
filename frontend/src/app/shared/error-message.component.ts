import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from "@angular/core";
import { NbButtonModule } from "@nebular/theme";

@Component({
  selector: "app-error-message",
  imports: [NbButtonModule],
  template: `
    <div class="error-message" role="alert">
      <p>{{ message() }}</p>
      @if (retryable()) {
        <button nbButton status="basic" type="button" (click)="retry.emit()">
          Thử lại
        </button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorMessageComponent {
  readonly message = input.required<string>();
  readonly retryable = input(false);
  readonly retry = output<void>();
}
