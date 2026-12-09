import {
  ChangeDetectionStrategy,
  Component,
  Injectable,
  inject,
} from "@angular/core";
import { A11yModule } from "@angular/cdk/a11y";
import {
  NbButtonModule,
  NbCardModule,
  NbDialogRef,
  NbDialogService,
} from "@nebular/theme";

@Component({
  selector: "app-confirmation-dialog",
  imports: [A11yModule, NbCardModule, NbButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<nb-card
    role="dialog"
    aria-modal="true"
    aria-labelledby="confirmation-title"
    cdkTrapFocus
    [cdkTrapFocusAutoCapture]="true"
  >
    <nb-card-header id="confirmation-title">{{
      title
    }}</nb-card-header><nb-card-body>{{ message }}</nb-card-body>
    <nb-card-footer
      ><button
        nbButton
        type="button"
        cdkFocusInitial
        (click)="ref.close(false)"
      >
        {{ cancelLabel }}
      </button>
      @if (confirmLabel) {
        <button
          nbButton
          status="primary"
          type="button"
          (click)="ref.close(true)"
        >
          {{ confirmLabel }}
        </button>
      }
    </nb-card-footer></nb-card
  >`,
  styles: [
    `
      nb-card {
        width: min(28rem, calc(100vw - 2rem));
        margin: 0;
      }
      nb-card-footer {
        display: flex;
        flex-wrap: wrap;
        gap: var(--pt-space-3);
      }
    `,
  ],
})
export class ConfirmationDialogComponent {
  readonly ref = inject(NbDialogRef<ConfirmationDialogComponent>);
  title = "Xác nhận";
  message = "";
  cancelLabel = "Ở lại";
  confirmLabel = "Tiếp tục";
}
@Injectable({ providedIn: "root" })
export class ConfirmationService {
  private readonly dialogs = inject(NbDialogService);
  private pending?: Promise<boolean>;
  ask(
    title: string,
    message: string,
    confirmLabel = "Tiếp tục",
    cancelLabel = "Ở lại",
  ): Promise<boolean> {
    if (this.pending) return this.pending;
    const trigger = document.activeElement as HTMLElement | null;
    const ref = this.dialogs.open(ConfirmationDialogComponent, {
      context: { title, message, confirmLabel, cancelLabel },
      closeOnEsc: true,
      closeOnBackdropClick: false,
      autoFocus: true,
    });
    this.pending = new Promise((resolve) =>
      ref.onClose.subscribe((value) => {
        this.pending = undefined;
        if (trigger?.isConnected) trigger.focus();
        resolve(value === true);
      }),
    );
    return this.pending;
  }
}
