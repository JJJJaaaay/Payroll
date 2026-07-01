import { Directive, ElementRef, HostListener, Input } from '@angular/core';
import { NgControl } from '@angular/forms';

export type CapitalizeMode = 'words' | 'sentence' | 'first' | 'none';

@Directive({
  selector: '[autoCapitalize]',
  standalone: true,
})
export class AutoCapitalizeDirective {
  @Input() autoCapitalizeMode: CapitalizeMode = 'words';
  @Input() autoCapitalizeOnBlur: boolean = true;

  constructor(
    private el: ElementRef,
    private ngControl: NgControl,
  ) {}

  @HostListener('input', ['$event'])
  onInput(event: Event): void {
    if (this.autoCapitalizeMode === 'none') return;
    const input = event.target as HTMLInputElement;
    let value = input.value;
    const cursorPosition = input.selectionStart || 0;
    let formatted = this.capitalize(value);
    if (value !== formatted) {
      this.updateValue(formatted, cursorPosition);
    }
  }

  @HostListener('blur')
  onBlur(): void {
    if (!this.autoCapitalizeOnBlur) return;
    const currentValue = this.el.nativeElement.value;
    if (currentValue) {
      const formatted = this.capitalize(currentValue.trim());
      if (currentValue !== formatted) {
        this.updateValue(formatted);
      }
    }
  }

  private capitalize(value: string): string {
    if (!value) return value;
    switch (this.autoCapitalizeMode) {
      case 'words':
        return value.replace(/\b\w/g, (char) => char.toUpperCase());
      case 'sentence':
        return value
          .replace(/[.!?]\s*\w/g, (match) => match.toUpperCase())
          .replace(/^\w/, (char) => char.toUpperCase());
      case 'first':
        return value.charAt(0).toUpperCase() + value.slice(1);
      default:
        return value;
    }
  }

  private updateValue(newValue: string, cursorPosition?: number): void {
    this.ngControl.control?.setValue(newValue, { emitEvent: false });
    this.el.nativeElement.value = newValue;
    if (cursorPosition !== undefined) {
      this.el.nativeElement.setSelectionRange(cursorPosition, cursorPosition);
    }
  }
}
