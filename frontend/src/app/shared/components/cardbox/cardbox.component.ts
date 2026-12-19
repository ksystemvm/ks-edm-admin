import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { twMerge } from 'tailwind-merge';

export type CardVariant = 'default' | 'elevated' | 'outlined' | 'flat';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardImageAspect = 'square' | 'video' | 'auto';
export type CardBadgeVariant = 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';

@Component({
  selector: 'app-cardbox',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cardbox.component.html'
})
export class CardboxComponent {
  // Contenido base (opcional si usas ng-content)
  public title = input<string>('');
  public subtitle = input<string>('');
  public badgeText = input<string>('');
  public badgeVariant = input<CardBadgeVariant>('indigo');

  // Imagen opcional
  public imageUrl = input<string>('');
  public imageAlt = input<string>('');
  public imageAspect = input<CardImageAspect>('video');

  // Configuración visual y comportamiento
  public variant = input<CardVariant>('default');
  public padding = input<CardPadding>('md');
  public hoverable = input<boolean>(false);
  public clickable = input<boolean>(false);
  public selected = input<boolean>(false);
  public loading = input<boolean>(false);
  public customClass = input<string>('');

  // Evento al pulsar la tarjeta (solo si clickable es true)
  public cardClick = output<void>();

  // Clases dinámicas del contenedor principal
  public cardClass = computed(() => {
    const variantStyles: Record<CardVariant, string> = {
      default: 'bg-white border border-slate-200 shadow-xs',
      elevated: 'bg-white border border-slate-100 shadow-md',
      outlined: 'bg-white border-2 border-slate-200',
      flat: 'bg-slate-50 border border-transparent'
    };

    const isInteractive = this.hoverable() || this.clickable();

    return twMerge(
      'relative flex flex-col rounded-xl overflow-hidden transition-all duration-200',
      variantStyles[this.variant()],
      isInteractive ? 'hover:shadow-md hover:border-slate-300' : '',
      this.clickable() ? 'cursor-pointer active:scale-[0.99]' : '',
      this.selected() ? 'ring-2 ring-indigo-500 border-indigo-500' : '',
      this.customClass()
    );
  });

  // Clases de espaciado interno
  public bodyClass = computed(() => {
    const paddingStyles: Record<CardPadding, string> = {
      none: 'p-0',
      sm: 'p-3',
      md: 'p-4',
      lg: 'p-6'
    };

    return twMerge('flex-1 flex flex-col', paddingStyles[this.padding()]);
  });

  // Clases para la proporción de la imagen
  public imageContainerClass = computed(() => {
    const aspectStyles: Record<CardImageAspect, string> = {
      square: 'aspect-square',
      video: 'aspect-video',
      auto: 'h-auto'
    };

    return twMerge('relative w-full overflow-hidden bg-slate-100 shrink-0', aspectStyles[this.imageAspect()]);
  });

  // Clases para el badge opcional
  public badgeClass = computed(() => {
    const colors: Record<CardBadgeVariant, string> = {
      indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
      emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      amber: 'bg-amber-50 text-amber-700 border-amber-100',
      rose: 'bg-rose-50 text-rose-700 border-rose-100',
      slate: 'bg-slate-100 text-slate-700 border-slate-200'
    };

    return twMerge(
      'inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full border shrink-0',
      colors[this.badgeVariant()]
    );
  });

  public onCardClick(): void {
    if (this.clickable() && !this.loading()) {
      this.cardClick.emit();
    }
  }
}