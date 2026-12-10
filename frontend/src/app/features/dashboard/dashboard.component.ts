import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FinanzasService } from '../../core/services/finanzas.service';
import { MaestrosService } from '../../core/services/maestros.service';
import { AuthService } from '../../core/services/auth.service';
import { DashboardResumen } from '../../core/models/api.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  private readonly finanzasService = inject(FinanzasService);
  private readonly maestrosService = inject(MaestrosService);
  readonly auth = inject(AuthService);

  readonly data = signal<DashboardResumen | null>(null);
  readonly sincronizando = signal(false);

  ngOnInit(): void {
    this.cargarDashboard();
  }

  cargarDashboard(): void {
    this.finanzasService.getDashboard().subscribe((res) => this.data.set(res));
  }

  sincronizarTasas(): void {
    this.sincronizando.set(true);
    this.maestrosService.sincronizarTasasAutomaticas().subscribe({
      next: () => {
        this.sincronizando.set(false);
        this.cargarDashboard();
      },
      error: () => this.sincronizando.set(false),
    });
  }
}