import { Component, OnInit, inject, signal, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

import { BreakPointService } from '../../../core/services/break-point.service';
import { twMerge } from 'tailwind-merge';
import { NgIcon } from '@ng-icons/core';

export interface TooltipInfoClasses {
  backdrop?: string;
  panel?: string;
  icon?: string;
  iconContainer?: string;
  title?: string;
  closeButton?: string;
  description?: string;
}

@Component({
  selector: 'app-tooltip-info',
  standalone: true,
  imports: [CommonModule, NgIcon],
  templateUrl: './tooltip-info.component.html',
})
export class TooltipInfoComponent implements OnInit {
  public bp = inject(BreakPointService);

  public icon = input<string>('');
  public title = input<string>('');
  public description = input<string>('');
  public customClasses = input<TooltipInfoClasses>({});

  public onCloseClick = output<void>();

  public classes = signal<TooltipInfoClasses>({});

  ngOnInit(): void {
    this.setClasses();
  }

  public setClasses() {
    this.classes.set({
      backdrop: twMerge(
        ' bg-slate-900/70 ',
        this.customClasses().backdrop || '',
      ),
      panel: twMerge(
        ' font-roboto ',
        ' bg-amber-700 ',
        // ' bg-white dark:bg-slate-800 ',
        // ' border border-slate-200 dark:border-slate-900 ',
        ' border-2 border-amber-600 ',
        ' shadow-2xl ',
        this.modalFormSize(),
        this.customClasses().panel || '',
      ),
      icon: twMerge(
        this.customClasses().icon || '',
      ),
      iconContainer: twMerge(
        ' mx-auto text-6xl text-slate-200 ',
        this.customClasses().iconContainer || '',
      ),
      title: twMerge(
        ' text-xl font-bold text-slate-200 ',
        this.customClasses().title || '',
      ),
      closeButton: twMerge(
        ' text-slate-200 hover:text-slate-400 text-3xl px-2 py-1 ',
        this.customClasses().closeButton || '',
      ),
      description: twMerge(
        ' text-slate-200 text-sm flex-wrap text-justify',
        this.customClasses().description || '',
      ),
    })
  }

  public closeClickEvent(): void {
    this.onCloseClick.emit();
  }

  public modalFormSize = computed(() => {
    if (this.bp.isMobile_h()) {
      return twMerge('h-full');
    }
    else if (this.bp.isMobile()) {
      return twMerge('h-full');
    }
    return '';
  })

}

