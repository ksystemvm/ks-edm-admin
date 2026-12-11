import { ChangeDetectionStrategy, Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { MaestrosService, MaestrosEndpoints } from '../core/services/maestros.service';
import { LayoutService } from '../core/services/layout.service';
import { Edificio } from '../core/models/api.models';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly layoutService = inject(LayoutService);
  readonly maestrosService = inject(MaestrosService);
  
  protected readonly env = environment;

  readonly edificio = signal<Edificio | null>(null);
  readonly menuMovilAbierto = signal(false);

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