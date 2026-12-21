import {
  Component,
  ElementRef,
  HostListener,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { twMerge } from 'tailwind-merge';

export type InputType = 'text' | 'password' | 'search' | 'email' | 'tel' | 'number' | 'decimal' | 'autocomplete';

export interface AutocompleteOption<T = any> {
  label: string;
  value: T;
  description?: string;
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
export class DynamicInputComponent implements ControlValueAccessor {
  private hostRef = inject(ElementRef);

  // ==========================================
  // INPUTS CONFIGURABLES
  // ==========================================
  public id = input<string>(`input-${Math.random().toString(36).substring(2, 9)}`);
  public type = input<InputType>('text');
  public label = input<string>('');
  public placeholder = input<string>('');
  public required = input<boolean>(false);
  public readonly = input<boolean>(false);
  public customErrorMessage = input<string>('');
  public maxLength = input<number | null>(null);

  // Configuración numérica / decimal
  public thousandSeparator = input<string>('.');
  public decimalSeparator = input<string>(',');
  public decimals = input<number>(2);
  public integerDigits = input<number>(10);
  public allowNegative = input<boolean>(false);

  // Adornos visuales y alineación
  public prefix = input<string>('');
  public suffix = input<string>('');
  public alignRight = input<boolean | null>(null);

  // Configuración de Autocompletado / Dropdown
  public options = input<(AutocompleteOption | string)[]>([]);
  public filterLocally = input<boolean>(true);       // false si filtras desde la API de Django
  public openOnFocus = input<boolean>(true);         // Abre el menú al hacer foco
  public allowCustomValue = input<boolean>(true);    // Permite escribir valores fuera de la lista
  public noResultsText = input<string>('No results found');
  public isLoadingOptions = input<boolean>(false);

  // Eventos de salida adicionales
  public optionSelected = output<AutocompleteOption>();
  public searchQueryChanged = output<string>();

  // Referencia al elemento HTML input
  public inputElement = viewChild<ElementRef<HTMLInputElement>>('inputElement');

  // ==========================================
  // ESTADO INTERNO (SIGNALS)
  // ==========================================
  public displayValue = signal<string>('');
  public disabled = signal<boolean>(false);
  public isFocused = signal<boolean>(false);
  public showPassword = signal<boolean>(false);

  // Estado del menú desplegable
  public isDropdownOpen = signal<boolean>(false);
  public highlightedIndex = signal<number>(-1);

  private numericValue: number | null = null;
  private rawValue: any = '';

  // Callbacks de ControlValueAccessor
  private onChange: (val: any) => void = () => {};
  private onTouched: () => void = () => {};

  // ==========================================
  // COMPUTED PROPERTIES
  // ==========================================
  public isNumericType = computed(() => this.type() === 'decimal' || this.type() === 'number');

  // Habilita el comportamiento de autocompletado si type === 'autocomplete' o si se pasan opciones
  public hasAutocomplete = computed(() => this.type() === 'autocomplete' || this.options().length > 0);

  // Normaliza strings u objetos a AutocompleteOption[]
  public normalizedOptions = computed<AutocompleteOption[]>(() => {
    return this.options().map((opt) =>
      typeof opt === 'string' ? { label: opt, value: opt } : opt
    );
  });

  // Opciones filtradas según el texto escrito
  public filteredOptions = computed<AutocompleteOption[]>(() => {
    const opts = this.normalizedOptions();
    if (!this.filterLocally()) return opts;

    const query = this.displayValue().trim().toLowerCase();
    if (!query) return opts;

    return opts.filter(
      (opt) =>
        opt.label.toLowerCase().includes(query) ||
        (opt.description && opt.description.toLowerCase().includes(query))
    );
  });

  public nativeInputType = computed<string>(() => {
    const t = this.type();
    if (t === 'password') return this.showPassword() ? 'text' : 'password';
    if (t === 'decimal' || t === 'number' || t === 'autocomplete' || t === 'search') return 'text';
    return t;
  });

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

  public shouldAlignRight = computed<boolean>(() => {
    if (this.alignRight() !== null) return this.alignRight()!;
    return this.isNumericType();
  });

  public inputClass = computed(() => {
    const hasClearButton =
      (this.type() === 'search' || this.hasAutocomplete()) &&
      this.displayValue().length > 0 &&
      !this.disabled() &&
      !this.readonly();

    const hasRightAction =
      this.type() === 'password' ||
      hasClearButton ||
      this.hasAutocomplete() ||
      Boolean(this.suffix());

    return twMerge(
      'w-full py-2.5 outline-none transition rounded-lg text-sm',
      'border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400',
      'focus:ring-1 focus:ring-indigo-700/50 focus:border-indigo-700',
      'disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed',
      this.isNumericType() ? 'font-mono' : 'font-sans',
      this.shouldAlignRight() ? 'text-right' : 'text-left',
      this.prefix() || this.type() === 'search' ? 'pl-9' : 'pl-3.5',
      hasRightAction ? (this.hasAutocomplete() && hasClearButton ? 'pr-14' : 'pr-10') : 'pr-3.5'
    );
  });

  // ==========================================
  // CONTROL VALUE ACCESSOR
  // ==========================================
  writeValue(val: any): void {
    if (val === null || val === undefined || val === '') {
      this.numericValue = null;
      this.rawValue = '';
      this.displayValue.set('');
      return;
    }

    if (this.isNumericType()) {
      const num = typeof val === 'string' ? parseFloat(val) : val;
      this.numericValue = isNaN(num) ? null : num;
      this.updateFormattedDisplay();
      return;
    }

    this.rawValue = val;
    // Si es autocompletado, buscar el label correspondiente al value recibido
    if (this.hasAutocomplete()) {
      const matched = this.normalizedOptions().find((opt) => opt.value === val);
      this.displayValue.set(matched ? matched.label : String(val));
    } else {
      this.displayValue.set(String(val));
    }
  }

  registerOnChange(fn: (val: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
    if (isDisabled) this.isDropdownOpen.set(false);
  }

  // ==========================================
  // CIERRE AL PULSAR FUERA DEL COMPONENTE
  // ==========================================
  @HostListener('document:click', ['$event'])
  public onDocumentClick(event: MouseEvent): void {
    if (!this.isDropdownOpen()) return;
    if (!this.hostRef.nativeElement.contains(event.target)) {
      this.closeDropdown();
    }
  }

  // ==========================================
  // MANEJADORES DE EVENTOS Y TECLADO
  // ==========================================
  public onInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const raw = inputEl.value;

    if (this.isNumericType()) {
      this.handleNumericInput(raw, inputEl);
      return;
    }

    this.displayValue.set(raw);
    this.searchQueryChanged.emit(raw);

    if (this.hasAutocomplete()) {
      this.isDropdownOpen.set(true);
      this.highlightedIndex.set(0);

      if (this.allowCustomValue()) {
        this.rawValue = raw;
        this.onChange(raw === '' ? null : raw);
      } else if (raw === '') {
        this.rawValue = null;
        this.onChange(null);
      }
    } else {
      this.rawValue = raw;
      this.onChange(raw === '' ? null : raw);
    }
  }

  public onKeyDown(event: KeyboardEvent): void {
    if (!this.hasAutocomplete() || this.disabled() || this.readonly()) return;

    const list = this.filteredOptions();

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.isDropdownOpen()) {
          this.isDropdownOpen.set(true);
          this.highlightedIndex.set(0);
        } else if (list.length > 0) {
          this.highlightedIndex.update((i) => (i + 1) % list.length);
        }
        break;

      case 'ArrowUp':
        event.preventDefault();
        if (this.isDropdownOpen() && list.length > 0) {
          this.highlightedIndex.update((i) => (i <= 0 ? list.length - 1 : i - 1));
        }
        break;

      case 'Enter':
        if (this.isDropdownOpen() && this.highlightedIndex() >= 0 && list[this.highlightedIndex()]) {
          event.preventDefault();
          this.selectOption(list[this.highlightedIndex()]);
        }
        break;

      case 'Escape':
        if (this.isDropdownOpen()) {
          event.preventDefault();
          this.closeDropdown();
        }
        break;
    }
  }

  public selectOption(option: AutocompleteOption): void {
    this.rawValue = option.value;
    this.displayValue.set(option.label);
    this.onChange(option.value);
    this.optionSelected.emit(option);
    this.closeDropdown();
  }

  public toggleDropdown(): void {
    if (this.disabled() || this.readonly()) return;
    this.isDropdownOpen.update((v) => !v);
    if (this.isDropdownOpen()) {
      this.highlightedIndex.set(0);
      this.inputElement()?.nativeElement.focus();
    }
  }

  public closeDropdown(): void {
    this.isDropdownOpen.set(false);
    this.highlightedIndex.set(-1);

    // Si no se permiten valores libres, restaurar el último valor válido seleccionado
    if (this.hasAutocomplete() && !this.allowCustomValue()) {
      const matched = this.normalizedOptions().find((opt) => opt.value === this.rawValue);
      this.displayValue.set(matched ? matched.label : '');
      if (!matched) {
        this.rawValue = null;
        this.onChange(null);
      }
    }
  }

  public onFocus(): void {
    this.isFocused.set(true);

    if (this.hasAutocomplete() && this.openOnFocus() && !this.readonly()) {
      this.isDropdownOpen.set(true);
      this.highlightedIndex.set(0);
    }

    if (this.numericValue !== null && this.isNumericType()) {
      if (this.type() === 'decimal') {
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
    this.closeDropdown();

    if (this.isNumericType()) {
      this.updateFormattedDisplay();
    } else if ((this.type() === 'email' || this.type() === 'text') && !this.hasAutocomplete()) {
      const trimmed = String(this.rawValue ?? '').trim();
      if (trimmed !== this.rawValue) {
        this.rawValue = trimmed;
        this.displayValue.set(trimmed);
        this.onChange(trimmed === '' ? null : trimmed);
      }
    }
  }

  public togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
    this.inputElement()?.nativeElement.focus();
  }

  public clearInput(): void {
    this.numericValue = null;
    this.rawValue = null;
    this.displayValue.set('');
    this.onChange(null);
    this.searchQueryChanged.emit('');
    this.highlightedIndex.set(0);
    this.inputElement()?.nativeElement.focus();
  }

  // ==========================================
  // FORMATEO NUMÉRICO INTERNO
  // ==========================================
  private handleNumericInput(raw: string, inputEl: HTMLInputElement): void {
    const isDecimal = this.type() === 'decimal';
    let cleaned = raw;

    const isNegative = this.allowNegative() && cleaned.startsWith('-');
    cleaned = cleaned.replace(/-/g, '');

    if (isDecimal) {
      const decSep = this.decimalSeparator();
      if (decSep !== '.') cleaned = cleaned.split(decSep).join('.');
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

      const parseable = (isNegative ? '-' : '') + integers + (decimalsPart !== null ? '.' + decimalsPart : '');
      const parsedNum = parseFloat(parseable);
      this.numericValue = isNaN(parsedNum) ? null : parsedNum;
      this.onChange(this.numericValue);
    } else {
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

  private updateFormattedDisplay(): void {
    if (this.numericValue === null || isNaN(this.numericValue)) {
      this.displayValue.set('');
      return;
    }

    const fractionDigits = this.type() === 'decimal' ? this.decimals() : 0;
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
}