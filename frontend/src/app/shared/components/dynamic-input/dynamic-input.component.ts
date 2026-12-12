import { Component, forwardRef, input, signal, computed, ElementRef, viewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { twMerge } from 'tailwind-merge';

export type InputType = 'text' | 'password' | 'search' | 'email' | 'tel' | 'number' | 'decimal';
export interface DynamicInputClasses {
  container?: string;
  label?: string;
  input?: string;
  prefix?: string;
  searchIconSize?: string;
  clearButton?: string;
  suffix?: string;
  errorMessage?: string;
}

@Component({
  selector: 'app-dynamic-input',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DynamicInputComponent),
      multi: true
    }
  ],
  templateUrl: './dynamic-input.component.html'
})
export class DynamicInputComponent implements ControlValueAccessor, OnInit {
  // Inputs configurables
  public id = input<string>(`input-${Math.random().toString(36).substring(2, 9)}`);
  public type = input<InputType>('text');
  public label = input<string>('');
  public placeholder = input<string>('');
  public required = input<boolean>(false);
  public readonly = input<boolean>(false);
  public customErrorMessage = input<string>('');
  public maxLength = input<number | null>(null);
  public classes = input<DynamicInputClasses | null>(null);

  // Configuración numérica / decimal
  public thousandSeparator = input<string>('.');
  public decimalSeparator = input<string>(',');
  public decimals = input<number>(2);
  public integerDigits = input<number>(10);
  public allowNegative = input<boolean>(false);

  // Adornos visuales y alineación
  public prefix = input<string>('');
  public suffix = input<string>('');
  public alignRight = input<boolean | null>(null); // null = automático según el tipo

  // Referencia al elemento HTML input
  public inputElement = viewChild<ElementRef<HTMLInputElement>>('inputElement');

  // ==========================================
  // ESTADO INTERNO (SIGNALS)
  // ==========================================
  public displayValue = signal<string>('');
  public disabled = signal<boolean>(false);
  public isFocused = signal<boolean>(false);
  public showPassword = signal<boolean>(false);

  private numericValue: number | null = null;
  private stringValue: string = '';

  // Callbacks de ControlValueAccessor
  private onChange: (val: number | string | null) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    if (this.type() === "search") {

    }
  }

  // ==========================================
  // COMPUTED PROPERTIES
  // ==========================================
  public isNumericType = computed(() => this.type() === 'decimal' || this.type() === 'number');

  // Tipo real que se renderiza en el <input> del DOM
  public nativeInputType = computed<string>(() => {
    const t = this.type();
    if (t === 'password') {
      return this.showPassword() ? 'text' : 'password';
    }
    // Para decimal y number usamos 'text' con inputmode para permitir formateo con comas/puntos
    if (t === 'decimal' || t === 'number' || t === 'search') {
      return 'text';
    }
    return t;
  });

  // Sugerencia de teclado virtual en dispositivos móviles
  public inputMode = computed<string>(() => {
    switch (this.type()) {
      case 'decimal': return 'decimal';
      case 'number': return 'numeric';
      case 'email': return 'email';
      case 'tel': return 'tel';
      case 'search': return 'search';
      default: return 'text';
    }
  });

  // Alineación automática (derecha para números, izquierda para texto)
  public shouldAlignRight = computed<boolean>(() => {
    if (this.alignRight() !== null) {
      return this.alignRight()!;
    }
    return this.isNumericType();
  });

  // Clases dinámicas con Tailwind
  public inputClass = computed(() => {
    const hasRightAction = this.type() === 'password' || (this.type() === 'search' && this.displayValue().length > 0);

    return twMerge(
      'w-full py-2.5 outline-none transition rounded-lg text-sm',
      'border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400',
      'focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
      'dark:focus:ring-offset-1',
      'disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed',
      this.isNumericType() ? 'font-mono' : 'font-sans',
      this.shouldAlignRight() ? 'text-right' : 'text-left',
      this.prefix() ? 'pl-10' : 'pl-3.5',
      this.type() === "search" ? 'pl-10' : 'pl-3.5',
      this.suffix() || hasRightAction ? 'pr-10' : 'pr-3.5'
    );
  });

  // ==========================================
  // CONTROL VALUE ACCESSOR
  // ==========================================
  writeValue(val: number | string | null): void {
    if (val === null || val === undefined || val === '') {
      this.numericValue = null;
      this.stringValue = '';
      this.displayValue.set('');
      return;
    }

    if (this.isNumericType()) {
      const num = typeof val === 'string' ? parseFloat(val) : val;
      this.numericValue = isNaN(num) ? null : num;
      this.updateFormattedDisplay();
    } else {
      this.stringValue = String(val);
      this.displayValue.set(this.stringValue);
    }
  }

  registerOnChange(fn: (val: number | string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  // ==========================================
  // MANEJADORES DE EVENTOS Y ACCIONES
  // ==========================================
  public onInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const raw = inputEl.value;

    if (this.isNumericType()) {
      this.handleNumericInput(raw, inputEl);
    } else {
      this.handleTextInput(raw);
    }
  }

  private handleNumericInput(raw: string, inputEl: HTMLInputElement): void {
    const isDecimal = this.type() === 'decimal';
    let cleaned = raw;

    // Detectar signo negativo si está permitido
    const isNegative = this.allowNegative() && cleaned.startsWith('-');
    cleaned = cleaned.replace(/-/g, '');

    if (isDecimal) {
      // Normalizar el separador decimal configurado a punto '.'
      const decSep = this.decimalSeparator();
      if (decSep !== '.') {
        cleaned = cleaned.split(decSep).join('.');
      }
      cleaned = cleaned.replace(',', '.');

      const parts = cleaned.split('.');
      let integers = parts[0].replace(/\D/g, '');
      let decimalsPart = parts.length > 1 ? parts.slice(1).join('').replace(/\D/g, '') : null;

      if (integers.length > this.integerDigits()) {
        integers = integers.substring(0, this.integerDigits());
      }
      if (decimalsPart !== null && decimalsPart.length > this.decimals()) {
        decimalsPart = decimalsPart.substring(0, this.decimals());
      }

      let sanitized = (isNegative ? '-' : '') + integers;
      if (decimalsPart !== null) {
        sanitized += this.decimalSeparator() + decimalsPart;
      }

      this.displayValue.set(sanitized);
      inputEl.value = sanitized;

      // Para parseFloat siempre usamos punto estándar
      const parseable = (isNegative ? '-' : '') + integers + (decimalsPart !== null ? '.' + decimalsPart : '');
      const parsedNum = parseFloat(parseable);
      this.numericValue = isNaN(parsedNum) ? null : parsedNum;
      this.onChange(this.numericValue);

    } else {
      // Modo 'number' (solo enteros)
      let integers = cleaned.replace(/\D/g, '');
      if (integers.length > this.integerDigits()) {
        integers = integers.substring(0, this.integerDigits());
      }

      const sanitized = (isNegative ? '-' : '') + integers;
      this.displayValue.set(sanitized);
      inputEl.value = sanitized;

      const parsedInt = parseInt(sanitized, 10);
      this.numericValue = isNaN(parsedInt) ? null : parsedInt;
      this.onChange(this.numericValue);
    }
  }

  private handleTextInput(raw: string): void {
    this.stringValue = raw;
    this.displayValue.set(raw);
    this.onChange(raw === '' ? null : raw);
  }

  public onFocus(): void {
    this.isFocused.set(true);

    if (this.numericValue !== null && this.isNumericType()) {
      if (this.type() === 'decimal') {
        // Mostrar sin separadores de miles usando el separador decimal configurado
        const rawEditable = this.numericValue
          .toFixed(this.decimals())
          .replace('.', this.decimalSeparator());
        this.displayValue.set(rawEditable);
      } else {
        this.displayValue.set(String(Math.trunc(this.numericValue)));
      }
    }
  }

  public onBlur(): void {
    this.isFocused.set(false);
    this.onTouched();

    if (this.isNumericType()) {
      this.updateFormattedDisplay();
    } else if (this.type() === 'email' || this.type() === 'text') {
      // Limpiar espacios accidentales en los extremos al salir del campo
      const trimmed = this.stringValue.trim();
      if (trimmed !== this.stringValue) {
        this.stringValue = trimmed;
        this.displayValue.set(trimmed);
        this.onChange(trimmed === '' ? null : trimmed);
      }
    }
  }

  public togglePasswordVisibility(): void {
    this.showPassword.update(v => !v);
    this.inputElement()?.nativeElement.focus();
  }

  public clearInput(): void {
    this.numericValue = null;
    this.stringValue = '';
    this.displayValue.set('');
    this.onChange(null);
    this.inputElement()?.nativeElement.focus();
  }

  private updateFormattedDisplay(): void {
    if (this.numericValue === null || isNaN(this.numericValue)) {
      this.displayValue.set('');
      return;
    }

    const fractionDigits = this.type() === 'decimal' ? this.decimals() : 0;

    // Formateo personalizado respetando thousandSeparator y decimalSeparator
    const isNegative = this.numericValue < 0;
    const absValue = Math.abs(this.numericValue);
    const fixed = absValue.toFixed(fractionDigits);
    const [intPart, decPart] = fixed.split('.');

    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, this.thousandSeparator());
    const sign = isNegative ? '-' : '';

    const result = decPart !== undefined
      ? `${sign}${formattedInt}${this.decimalSeparator()}${decPart}`
      : `${sign}${formattedInt}`;

    this.displayValue.set(result);
  }

  ContainerClasses = computed(() => {

  });
}