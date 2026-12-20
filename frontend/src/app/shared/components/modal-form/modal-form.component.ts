import { Component, OnInit, inject, signal, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

import { BreakPointService } from '../../../core/services/break-point.service';
import { twMerge } from 'tailwind-merge';

export interface ModalFormClasses {
  backdrop?: string;
  panel?: string;
  panelContent?: string;
  header?: string;
  title?: string;
  closeButton?: string;
  description?: string;
  content?: string;
}

@Component({
  selector: 'app-modal-form',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './modal-form.component.html',
})
export class ModalFormComponent implements OnInit {
  public bp = inject(BreakPointService);

  public title = input<string>('');
  public description = input<string>('');
  public errorTitle = input<string>('');
  public errorMessage = input<string>('');
  public customClasses = input<ModalFormClasses>({});

  public onCloseClick = output<void>();

  public classes = signal<ModalFormClasses>({});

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
        ' bg-white dark:bg-slate-800 ',
        ' border border-slate-200 dark:border-slate-900 ',
        ' shadow-2xl ',
        this.modalFormSize(),
        this.customClasses().panel || '',
      ),
      panelContent: twMerge(
        this.customClasses().panelContent || '',
      ),
      header: twMerge(
        ' bg-amber-500 ',
        ' border-b border-slate-300 ',
        ' shadow-xs ',
        this.customClasses().header || '',
      ),
      title: twMerge(
        ' text-xl font-bold text-slate-900 ',
        this.customClasses().title || '',
      ),
      closeButton: twMerge(
        ' text-slate-600 hover:text-slate-800 text-3xl px-2 py-1 ',
        this.customClasses().closeButton || '',
      ),
      description: twMerge(
        ' text-slate-800 text-sm flex-wrap',
        this.customClasses().description || '',
      ),
      content: twMerge(
        this.customClasses().content || '',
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

