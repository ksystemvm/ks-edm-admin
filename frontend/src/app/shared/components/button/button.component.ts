import { Component, OnInit, input, output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { twMerge } from 'tailwind-merge';
import { NgIcon } from '@ng-icons/core';

export type ButtonType = 'button' | 'submit' | 'reset';
export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost' | 'custom';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'full';
export type ButtonRounded = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

export interface ButtonClasses {
  button?: string;
  icon?: string;
  iconContainer?: string;
  label?: string;
  customButton?: string;
}

export interface Button {
  id?: string;
  type?: ButtonType;
  variant?: ButtonVariant;
  size?: ButtonSize;
  rounded?: ButtonRounded;
  icon?: string;
  label?: string;
  labelOnLoading?: string;
  isDisabled?: boolean;
  isLoading?: boolean;
  customClasses?: ButtonClasses;
  onClick?: () => void;
}

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule, NgIcon],
  templateUrl: './button.component.html',
})
export class ButtonComponent implements OnInit {
  public id = input<string>('');
  public type = input<ButtonType>('button');
  public variant = input<ButtonVariant>('primary');
  public size = input<ButtonSize>('md');
  public rounded = input<ButtonRounded>('lg');
  public isDisabled = input<boolean>(false);
  public isLoading = input<boolean>(false);
  public icon = input<string>('');
  public label = input<string>('');
  public labelOnLoading = input<string>('');
  public customClasses = input<ButtonClasses>({});

  public onClick = output<void>();

  public classes = signal<ButtonClasses>({});

  ngOnInit(): void {
    this.setButtonClasses();
  }

  private sizeClasses(size?: ButtonSize): string { 
    const buttonSize: Record<ButtonSize, string> = {
      sm: twMerge(' px-3 py-1.5 text-xs '),
      md: twMerge(' px-4 py-2 text-sm '),
      lg: twMerge(' px-5 py-2.5 text-base '),
      full: twMerge(' px-4 py-2.5 text-lg rounded-xl gap-2 w-full '),
    };  
    
    return buttonSize[size ? size : 'sm']
  }

  private roundedClasses(rounded?: ButtonRounded): string { 
    const buttonRounded: Record<ButtonRounded, string> = {
      sm: twMerge(' rounded-sm '),
      md: twMerge(' rounded-md '),
      lg: twMerge(' rounded-lg '),
      xl: twMerge(' rounded-xl '),
      '2xl': twMerge(' rounded-2xl '),
      'full': twMerge(' rounded-full '),
    };

    return buttonRounded[rounded ? rounded : 'lg']
  }

  private variantClasses(variant?: ButtonVariant): string {
    const buttonVariant: Record<ButtonVariant, string> = {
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
      custom: ''
    };

    return buttonVariant[variant ? variant : 'primary']
  }

  readonly setButtonClasses = computed(() => {
    this.classes.set({
      button: twMerge(
        ' inline-flex items-center justify-center ',
        ' font-medium transition-colors ',
        ' focus:outline-none focus:ring-2 focus:ring-offset-1 ',
        ' disabled:opacity-50 disabled:cursor-default ',
        ' cursor-pointer outline-0 ',
        this.sizeClasses(this.size()),
        this.roundedClasses(this.rounded()),
        this.variantClasses(this.variant()),
        this.customClasses().button || '',
        this.variant() === 'custom' ? this.customClasses().customButton : ''
      ),
      icon: twMerge(

      ),
      label: twMerge(

      ),
    })
  });

  onClickEvent(): void {
    if (!this.isDisabled() && !this.isLoading()) {
      this.onClick.emit()
    }
  }

  // onClickMouseEvent(event: MouseEvent): void {
  //   if (!this.isDisabled() && !this.isLoading()) {
  //     this.onMouseEvent.emit(event);
  //   }
  // }

}