import { Component, computed, forwardRef, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { twMerge } from 'tailwind-merge';

export type CheckboxSize = 'sm' | 'md' | 'lg';
export type CheckboxVariant = 'indigo' | 'emerald' | 'rose' | 'slate';

@Component({
  selector: 'app-checkbox',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CheckboxComponent),
      multi: true
    }
  ],
  templateUrl: './checkbox.component.html'
})
export class CheckboxComponent implements ControlValueAccessor {
  // ==========================================
  // INPUTS CONFIGURABLES
  // ==========================================
  public id = input<string>(`checkbox-${Math.random().toString(36).substring(2, 9)}`);
  public name = input<string>('');
  public label = input<string>('');
  public description = input<string>('');
  public required = input<boolean>(false);
  public indeterminate = input<boolean>(false);

  // Configuración visual
  public size = input<CheckboxSize>('md');
  public variant = input<CheckboxVariant>('indigo');
  public customClass = input<string>('');

  // Control directo (opcional si no se usa ControlValueAccessor)
  public checkedInput = input<boolean | undefined>(undefined, { alias: 'checked' });
  public disabledInput = input<boolean>(false, { alias: 'disabled' });

  // Eventos de salida
  public checkedChange = output<boolean>();

  // ==========================================
  // ESTADO INTERNO (SIGNALS)
  // ==========================================
  private internalChecked = signal<boolean>(false);
  private internalDisabled = signal<boolean>(false);

  // Fuente única de verdad (prioriza el input directo si fue definido)
  public isChecked = computed(() =>
    this.checkedInput() !== undefined ? Boolean(this.checkedInput()) : this.internalChecked()
  );

  public isDisabled = computed(() => this.disabledInput() || this.internalDisabled());

  // Callbacks de ControlValueAccessor
  private onChange: (val: boolean) => void = () => {};
  private onTouched: () => void = () => {};

  // ==========================================
  // CLASES DINÁMICAS (TAILWIND V4 + twMerge)
  // ==========================================
  public containerClass = computed(() =>
    twMerge(
      'inline-flex items-start gap-2.5 select-none ',
      this.isDisabled() ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
      this.customClass()
    )
  );

  public boxClass = computed(() => {
    const sizeStyles: Record<CheckboxSize, string> = {
      sm: 'w-4 h-4 rounded',
      md: 'w-4.5 h-4.5 rounded-md',
      lg: 'w-5 h-5 rounded-md'
    };

    const activeColors: Record<CheckboxVariant, string> = {
      indigo: twMerge('bg-indigo-600 ring-2 ring-transparent border-indigo-600 peer-focus-visible:ring-indigo-500'),
      emerald: 'bg-emerald-600 ring-2 ring-transparent border-emerald-600 peer-focus-visible:ring-emerald-500',
      rose: 'bg-rose-600 ring-2 ring-transparent border-rose-600 peer-focus-visible:ring-rose-500',
      slate: 'bg-slate-800 ring-2 ring-transparent border-slate-800 peer-focus-visible:ring-slate-500'
    };

    const isActive = this.isChecked() || this.indeterminate();

    return twMerge(
      'relative flex  items-center justify-center shrink-0 mt-0.5 border transition-colors duration-150',
      'peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2',
      sizeStyles[this.size()],
      isActive
        ? activeColors[this.variant()]
        : 'bg-white ring-2 ring-transparent ring-offset-transparent border-slate-300 hover:border-slate-400 peer-focus-visible:ring-indigo-500'
    );
  });

  public labelClass = computed(() => {
    const textSizes: Record<CheckboxSize, string> = {
      sm: 'text-xs',
      md: 'text-sm',
      lg: 'text-base'
    };

    return twMerge('font-medium text-slate-700 leading-tight', textSizes[this.size()]);
  });

  public iconSizeClass = computed(() => {
    const iconSizes: Record<CheckboxSize, string> = {
      sm: 'w-3 h-3',
      md: 'w-3.5 h-3.5',
      lg: 'w-4 h-4'
    };
    return iconSizes[this.size()];
  });

  // ==========================================
  // CONTROL VALUE ACCESSOR
  // ==========================================
  writeValue(val: boolean): void {
    this.internalChecked.set(Boolean(val));
  }

  registerOnChange(fn: (val: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.internalDisabled.set(isDisabled);
  }

  // ==========================================
  // MANEJADORES DE EVENTOS
  // ==========================================
  public onToggle(event: Event): void {
    if (this.isDisabled()) return;

    const inputEl = event.target as HTMLInputElement;
    const nextValue = inputEl.checked;

    this.internalChecked.set(nextValue);
    this.onChange(nextValue);
    this.onTouched();
    this.checkedChange.emit(nextValue);
  }

  public onBlur(): void {
    this.onTouched();
  }
}