import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { UserRole } from '../../../../core/auth/auth.models';
import { SettingsService } from '../../settings.service';
import { CompanyMemberItem } from '../../settings.models';

@Component({
  selector: 'app-team-members',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card p-6 space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 class="text-base font-semibold text-slate-900 dark:text-white">
            Equipo y Permisos por Empresa
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Gestiona los usuarios autorizados a operar en {{ authService.activeCompany()?.name }}.
          </p>
        </div>

        <!-- Formulario rápido para vincular un usuario existente por ID -->
        <form [formGroup]="addMemberForm" (ngSubmit)="addMember()" class="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min="1"
            placeholder="ID Usuario"
            formControlName="user_id"
            class="w-28 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          />
          <select
            formControlName="role"
            class="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          >
            <option value="ADMIN">ADMIN</option>
            <option value="SUPERVISOR">SUPERVISOR</option>
            <option value="SELLER">SELLER</option>
          </select>
          <button
            type="submit"
            [disabled]="addMemberForm.invalid || isAdding()"
            class="px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            + Vincular
          </button>
        </form>
      </div>

      @if (errorMsg()) {
        <div class="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {{ errorMsg() }}
        </div>
      }

      <!-- Vista Escritorio -->
      <div class="hidden md:block overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table class="w-full text-left border-collapse text-xs">
          <thead class="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase">
            <tr>
              <th class="py-3 px-4 font-semibold">Colaborador</th>
              <th class="py-3 px-4 font-semibold">Correo</th>
              <th class="py-3 px-4 font-semibold">Rol Local</th>
              <th class="py-3 px-4 font-semibold text-right">Estado</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
            @for (member of settingsService.members(); track member.id) {
              <tr>
                <td class="py-3 px-4 font-medium text-slate-900 dark:text-white">
                  {{ getMemberName(member) }}
                </td>
                <td class="py-3 px-4 text-slate-500 dark:text-slate-400">
                  {{ member.user?.email || member.email || '—' }}
                </td>
                <td class="py-3 px-4">
                  <select
                    [value]="member.role"
                    (change)="changeRole(member, $any($event.target).value)"
                    class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="SUPERVISOR">SUPERVISOR</option>
                    <option value="SELLER">SELLER</option>
                  </select>
                </td>
                <td class="py-3 px-4 text-right">
                  <button
                    type="button"
                    (click)="toggleMemberStatus(member)"
                    [class]="
                      member.is_active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900'
                        : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                    "
                    class="px-2.5 py-1 rounded-full border text-xs font-medium"
                  >
                    {{ member.is_active ? 'Activo' : 'Suspendido' }}
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4" class="py-8 text-center text-slate-500">
                  No hay miembros registrados en esta empresa.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Vista Móvil -->
      <div class="grid grid-cols-1 gap-3 md:hidden">
        @for (member of settingsService.members(); track member.id) {
          <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="font-semibold text-sm text-slate-900 dark:text-white">
                  {{ getMemberName(member) }}
                </p>
                <p class="text-xs text-slate-500">
                  {{ member.user?.email || member.email || '—' }}
                </p>
              </div>
              <button
                type="button"
                (click)="toggleMemberStatus(member)"
                [class]="
                  member.is_active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800'
                "
                class="px-2.5 py-1 rounded-full border text-xs font-medium"
              >
                {{ member.is_active ? 'Activo' : 'Suspendido' }}
              </button>
            </div>

            <div class="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span class="text-xs text-slate-500">Rol asignado:</span>
              <select
                [value]="member.role"
                (change)="changeRole(member, $any($event.target).value)"
                class="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
              >
                <option value="ADMIN">ADMIN</option>
                <option value="SUPERVISOR">SUPERVISOR</option>
                <option value="SELLER">SELLER</option>
              </select>
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class TeamMembersComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);
  readonly settingsService = inject(SettingsService);

  readonly isAdding = signal(false);
  readonly errorMsg = signal<string | null>(null);

  readonly addMemberForm = this.fb.group({
    user_id: [null as number | null, [Validators.required, Validators.min(1)]],
    role: ['SELLER' as UserRole, Validators.required],
  });

  ngOnInit(): void {
    const companyId = this.authService.activeCompanyId();
    if (companyId) {
      this.settingsService.loadCompanyMembers(companyId).subscribe();
    }
  }

  addMember(): void {
    const companyId = this.authService.activeCompanyId();
    if (!companyId || this.addMemberForm.invalid || this.isAdding()) return;

    this.isAdding.set(true);
    this.errorMsg.set(null);

    const raw = this.addMemberForm.getRawValue();
    this.settingsService
      .addCompanyMember(companyId, {
        user_id: Number(raw.user_id),
        role: raw.role!,
      })
      .subscribe({
        next: () => {
          this.addMemberForm.reset({ user_id: null, role: 'SELLER' });
          this.isAdding.set(false);
        },
        error: (err) => {
          this.isAdding.set(false);
          this.errorMsg.set(
            err?.error?.message ||
              'No se pudo vincular el usuario. Verifica que el ID exista y no sea miembro aún.'
          );
        },
      });
  }

  changeRole(member: CompanyMemberItem, role: UserRole): void {
    const companyId = this.authService.activeCompanyId();
    if (!companyId || member.role === role) return;

    this.settingsService
      .updateCompanyMember(companyId, member.id, { role })
      .subscribe();
  }

  toggleMemberStatus(member: CompanyMemberItem): void {
    const companyId = this.authService.activeCompanyId();
    if (!companyId) return;

    this.settingsService
      .updateCompanyMember(companyId, member.id, { is_active: !member.is_active })
      .subscribe();
  }

  getMemberName(member: CompanyMemberItem): string {
    if (member.full_name) return member.full_name;
    if (member.user) {
      const full = `${member.user.first_name ?? ''} ${member.user.last_name ?? ''}`.trim();
      return full || member.user.username;
    }
    return member.username ?? `Miembro #${member.id}`;
  }
}