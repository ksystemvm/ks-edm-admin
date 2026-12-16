import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { twMerge } from 'tailwind-merge';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'full';
export type ButtonRounded = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

export interface Button {
  id?: string;
  type?: 'button' | 'submit' | 'reset';
  variant?: ButtonVariant;
  size?: ButtonSize;
  rounded?: ButtonRounded;
  disabled?: boolean;
  loading?: boolean;
  customClasses?: string;
  onClickEvent?: (event: MouseEvent) => void;
}

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [id]="id()"
      [type]="type()"
      [disabled]="disabled() || loading()"
      (click)="onClick($event)"
      [class]="buttonClasses()"
    >
      @if (loading()) {
        <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      }
      <ng-content></ng-content>
    </button>
  `
})
export class ButtonComponent {
  id = input<string>('');
  type = input<'button' | 'submit' | 'reset'>('button');
  variant = input<ButtonVariant>('primary');
  size = input<ButtonSize>('md');
  rounded = input<ButtonRounded>('lg');
  disabled = input<boolean>(false);
  loading = input<boolean>(false);
  classes = input<string>('');
  onClickEvent = output<MouseEvent>();

  readonly buttonClasses = computed(() => {
    const base = twMerge(
      ' inline-flex items-center justify-center ',
      ' font-medium transition-colors ',
      ' focus:outline-none focus:ring-2 focus:ring-offset-1 ',
      ' disabled:opacity-50 disabled:cursor-not-allowed ',
      ' cursor-pointer outline-0 transition-all',
    );
    
    const sizeClasses: Record<ButtonSize, string> = {
      sm: twMerge(' px-3 py-1.5 text-xs '),
      md: twMerge(' px-4 py-2 text-sm '),
      lg: twMerge(' px-5 py-2.5 text-base '),
      full: twMerge(' px-4 py-2.5 text-lg rounded-xl gap-2 w-full '),
    };

    const roundedClasses: Record<ButtonRounded, string> = {
      sm: twMerge(' rounded-sm '),
      md: twMerge(' rounded-md '),
      lg: twMerge(' rounded-lg '),
      xl: twMerge(' rounded-xl '),
      '2xl': twMerge(' rounded-2xl '),
      'full': twMerge(' rounded-full '),
    };

    const variantClasses: Record<ButtonVariant, string> = {
      primary: twMerge(
        ' bg-blue-600 dark:bg-sky-700 ', 
        ' text-white dark:text-slate-100 ', 
        ' hover:bg-blue-600/80 dark:hover:bg-sky-700/90 ',
        ' focus:ring-blue-500/50 dark:focus:ring-sky-300/80 dark:focus:ring-offset-slate-800 ', 
        ' dark:shadow-sky-300/70 hover:dark:shadow-sky-300/80 ',
        ' font-semibold shadow-2xs ',
        ' shadow-blue-600/20  '
      ),
      secondary: twMerge(
        ' bg-slate-200 dark:bg-slate-800 ', 
        ' text-slate-800 dark:text-slate-200 ', 
        ' hover:bg-slate-300 dark:hover:bg-slate-700 ',
        ' focus:ring-slate-300 dark:focus:ring-slate-700 dark:focus:ring-offset-slate-800 ', 
      ),
      danger: twMerge(
        ' bg-rose-600 dark:bg-rose-700 ', 
        ' text-white dark:text-slate-100 ', 
        ' hover:bg-rose-500 dark:hover:bg-rose-600 ',
        ' focus:ring-rose-500 dark:focus:ring-rose-600 ', 
      ),
      outline: twMerge(
        ' bg-transparent ', 
        ' text-slate-700 dark:text-slate-300 ', 
        ' border border-slate-300 dark:border-slate-700 ',
        ' hover:bg-slate-100 dark:hover:bg-slate-900 ',
        ' focus:ring-indigo-500 dark:focus:ring-indigo-700 ', 
      ),
      ghost: twMerge(
        ' bg-transparent ', 
        ' text-slate-600 dark:text-slate-400 ', 
        ' hover:bg-slate-100 dark:hover:bg-slate-900 ',
        ' focus:ring-slate-400 dark:focus:ring-slate-600 ', 
      ),

    };

    return twMerge(
      base, 
      sizeClasses[this.size()],
      variantClasses[this.variant()],
      roundedClasses[this.rounded()],
      this.classes(),
    )
  });

  onClick(event: MouseEvent): void {
    if (!this.disabled() && !this.loading()) {
      this.onClickEvent.emit(event);
    }
  }
}