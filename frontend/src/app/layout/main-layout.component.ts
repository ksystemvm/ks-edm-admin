import { ChangeDetectionStrategy, Component, inject, signal, OnInit, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { MaestrosService, MaestrosEndpoints } from '../core/services/maestros.service';
import { BreakPointService } from '../core/services/break-point.service';
import { LayoutService } from '../core/services/layout.service';
import { LayoutMainViewClasses } from '../shared/components/components.interface';
import { Edificio } from '../core/models/api.models';
import { environment } from '../../environments/environment';
import { twMerge } from 'tailwind-merge';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly bp = inject(BreakPointService);
  readonly layout = inject(LayoutService);
  readonly maestrosService = inject(MaestrosService);
  
  protected readonly env = environment;

  public title = input<string>('');
  public subtitle = input<string>('');

  readonly edificio = signal<Edificio | null>(null); 

  public classes = signal<LayoutMainViewClasses>({
    mainContainer: twMerge(
      ' bg-slate-100 dark:bg-slate-800 ',
    ),
    headerMobile: twMerge(
      ' bg-white dark:bg-slate-900 ',
      ' border-b border-slate-200 dark:border-slate-700 ',
      ' shadow-xs '
    ),
    headerMobileTitle: twMerge(
      ' text-slate-900 dark:text-slate-100 ',
      ' select-none cursor-pointer ',
      ' font-semibold text-xl',
    )
  })

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.maestrosService.listar<Edificio>(MaestrosEndpoints.Edificio, { page_size: 20 }).subscribe((res) => {
      if (res.results[0]) {
        this.edificio.set({ ...res.results[0] });
      }
    });
  }

  
}