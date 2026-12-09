import { inject, Pipe, PipeTransform } from "@angular/core";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";

/** Renders trusted inline SVG/text: catalog `symbol`s and shared/icons.ts. Only static constants, never user input. */
@Pipe({ name: "toolSymbol", pure: true })
export class ToolSymbolPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);
  transform(symbol: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(symbol);
  }
}
