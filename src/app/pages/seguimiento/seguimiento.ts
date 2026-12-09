import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, merge, switchMap, timer } from 'rxjs';
import { Navegacion } from '../../components/navegacion/navegacion';
import { AutenticacionService } from '../../services/autenticacion-service';
import { CoffeeStationService, SeguimientoPedidoDTO } from '../../services/coffee-station-service';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';

const PASOS_PEDIDO = [
  { codigo: 'pendiente', nombre: 'Pendiente', icono: 'bi-receipt' },
  { codigo: 'en_preparacion', nombre: 'En preparación', icono: 'bi-cup-hot' },
  { codigo: 'listo', nombre: 'Listo para recoger', icono: 'bi-bell' }
];

@Component({
  selector: 'app-seguimiento',
  standalone: true,
  imports: [DatePipe, RouterLink, Navegacion, ButtonModule, CardModule, MessageModule, ProgressSpinnerModule, TagModule],
  template: `
    <app-navegacion />
    <main class="container py-5 mt-5 tracking-page">
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p class="eyebrow mb-1">TU TURNO</p>
          <h1 class="display-5 mb-0">Seguimiento del pedido</h1>
          <p class="text-secondary mt-2 mb-0">El estado se actualiza automáticamente cada 10 segundos.</p>
        </div>
        <button pButton outlined rounded class="px-4" type="button"
                (click)="actualizar()" [disabled]="cargando()">
          <i class="bi bi-arrow-clockwise me-2"></i>Actualizar
        </button>
      </div>

      @if (error()) {
        <p-message severity="error" styleClass="w-100 mb-3" role="alert">{{ error() }}</p-message>
      }

      @if (cargando() && !pedido()) {
        <div class="text-center py-5" role="status">
          <p-progress-spinner ariaLabel="Consultando el turno" />
          <p class="text-secondary mt-3">Consultando tu pedido...</p>
        </div>
      } @else if (pedido(); as actual) {
        <p-card styleClass="tracking-card border-0 shadow-sm" aria-live="polite">
          <div class="card-body p-4 p-md-5 text-center">
            <p class="text-uppercase small fw-bold text-secondary mb-2">Tu número de turno</p>
            <p class="turn-number mb-2">{{ actual.numeroTurno }}</p>
            <p class="text-secondary mb-4">Pedido #{{ actual.id }}</p>

            <p-tag [severity]="actual.estado.toLowerCase() === 'listo' ? 'success' : 'info'"
                   styleClass="status-badge mb-4" [value]="nombreEstado(actual.estado)" />

            <div class="tracking-steps">
              @for (paso of pasos; track paso.codigo; let indice = $index) {
                <div class="tracking-step"
                     [class.step-done]="indice <= indiceEstado(actual.estado)"
                     [class.step-current]="indice === indiceEstado(actual.estado)">
                  <span class="step-icon"><i [class]="'bi ' + paso.icono"></i></span>
                  <span>{{ paso.nombre }}</span>
                </div>
              }
            </div>

            @if (actual.estado.toLowerCase() === 'listo') {
              <p-message severity="success" styleClass="w-100 mt-4 mb-0">
                ¡Tu pedido está listo! Puedes recogerlo en la barra.
              </p-message>
            }
          </div>
          <div class="card-footer bg-white border-0 text-center small text-secondary pb-4">
            Pedido realizado el {{ actual.fechaHora | date:'medium' }}
            @if (ultimoControl()) {
              · Actualizado {{ ultimoControl() | date:'shortTime' }}
            }
          </div>
        </p-card>
      } @else if (!error()) {
        <section class="empty-tracking text-center py-5 px-3">
          <i class="bi bi-receipt display-4"></i>
          <h2 class="h4 mt-3">No tienes pedidos activos</h2>
          <p class="text-secondary">Cuando confirmes un pedido con tu sesión iniciada, su turno aparecerá aquí.</p>
          <a pButton severity="danger" rounded class="px-4 mt-2" routerLink="/carta">Explorar la carta</a>
        </section>
      }
    </main>
  `,
  styles: [`
    .tracking-page{min-height:75vh}
    .eyebrow{color:#d80b18;font-size:.72rem;font-weight:800;letter-spacing:.13em;text-transform:uppercase}
    .tracking-card{max-width:760px;margin:2rem auto;border-radius:1.25rem}
    .turn-number{color:#d80b18;font-size:clamp(5rem,18vw,9rem);font-weight:800;line-height:1}
    .status-badge{background:#33251f;color:#fff;font-size:.95rem;padding:.7rem 1.25rem}
    .status-ready{background:#16834a}
    .tracking-steps{display:flex;justify-content:space-between;gap:.5rem;max-width:600px;margin:1rem auto 0}
    .tracking-step{display:flex;flex:1;flex-direction:column;align-items:center;gap:.5rem;color:#929292;font-size:.85rem}
    .step-icon{display:grid;place-items:center;width:2.75rem;height:2.75rem;border:2px solid #ddd;border-radius:50%;font-size:1.1rem}
    .step-done{color:#33251f;font-weight:600}
    .step-done .step-icon{border-color:#d80b18;background:#d80b18;color:#fff}
    .empty-tracking{border:1px dashed #d8d1c8;border-radius:1rem;background:#fff}
    @media(max-width:480px){.tracking-step{font-size:.7rem}.step-icon{width:2.25rem;height:2.25rem}}
  `]
})
export class Seguimiento {
  private api = inject(CoffeeStationService);
  private auth = inject(AutenticacionService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private readonly recargar = new Subject<void>();

  readonly pasos = PASOS_PEDIDO;
  pedido = signal<SeguimientoPedidoDTO | null>(null);
  cargando = signal(true);
  error = signal('');
  ultimoControl = signal<Date | null>(null);

  constructor() {
    merge(timer(0, 10_000), this.recargar)
      .pipe(
        switchMap(() => this.api.seguimientoPedido().pipe(
          catchError((error: HttpErrorResponse) => {
            console.error('Error al consultar el seguimiento del pedido', error);
            this.cargando.set(false);
            this.error.set(error.status === 401
              ? 'Tu sesión ha caducado. Inicia sesión de nuevo para consultar tu turno.'
              : error.error?.message ?? 'No se pudo consultar tu turno. Se volverá a intentar automáticamente.');
            if (error.status === 401) {
              this.auth.logout();
              void this.router.navigate(['/login'], { queryParams: { returnUrl: '/seguimiento' } });
            }
            return EMPTY;
          })
        )),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(pedido => {
        this.pedido.set(pedido);
        this.error.set('');
        this.cargando.set(false);
        this.ultimoControl.set(new Date());
      });
  }

  actualizar(): void {
    this.cargando.set(true);
    this.recargar.next();
  }

  indiceEstado(estado: string): number {
    const indice = this.pasos.findIndex(paso => paso.codigo === estado.toLowerCase());
    return indice < 0 ? 0 : indice;
  }

  nombreEstado(estado: string): string {
    return this.pasos.find(paso => paso.codigo === estado.toLowerCase())?.nombre ?? estado;
  }
}
