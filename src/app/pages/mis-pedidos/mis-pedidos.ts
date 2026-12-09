import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CoffeeStationService, PedidoDTO, PedidoHistorialDTO } from '../../services/coffee-station-service';
import { forkJoin, map, of } from 'rxjs';
import { Navegacion } from '../../components/navegacion/navegacion';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';

@Component({
  selector: 'app-mis-pedidos',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink, Navegacion, ButtonModule, CardModule, MessageModule, ProgressSpinnerModule, TagModule],
  templateUrl: './mis-pedidos.html',
  styleUrl: './mis-pedidos.css'
})
export class MisPedidos {
  private api = inject(CoffeeStationService);
  pedidos = signal<PedidoHistorialDTO[]>([]);
  cargando = signal(false);
  error = signal('');
  pagina = signal(0);
  totalPaginas = signal(0);

  constructor() {
    this.cargarPedidos();
  }

  cargarPedidos(pagina = this.pagina()): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.misPedidos(pagina).subscribe({
      next: resultado => {
        const detalles = resultado.content.map(pedido => this.api.detallePedido(pedido.id).pipe(
          map(detalle => ({
            ...pedido,
            lineas: detalle.lineas.map(linea => ({
              productoId: linea.productoId,
              nombreProducto: `Producto #${linea.productoId}`,
              cantidad: linea.cantidad,
              precioUnitario: linea.precio_unitario
            }))
          } satisfies PedidoHistorialDTO))
        ));
        const pedidos$ = detalles.length ? forkJoin(detalles) : of([] as PedidoHistorialDTO[]);
        pedidos$.subscribe({
          next: pedidos => this.mostrarPedidos(pedidos, resultado.number, resultado.totalPages),
          error: err => {
            console.error('Error al cargar los detalles de tus pedidos', err);
            this.error.set(err.error?.message ?? 'No se pudieron cargar las líneas de tus pedidos.');
            this.cargando.set(false);
          }
        });
      },
      error: err => {
        console.error('Error al cargar los pedidos propios', err);
        this.error.set(err.status === 401
          ? 'Tu sesión ha caducado o no es válida. Inicia sesión de nuevo para ver tus pedidos.'
          : err.error?.message ?? 'No se pudieron cargar tus pedidos. Inténtalo de nuevo.');
        this.cargando.set(false);
      }
    });
  }

  private mostrarPedidos(pedidos: PedidoHistorialDTO[], pagina: number, totalPaginas: number): void {
    this.pedidos.set(pedidos);
    this.pagina.set(pagina);
    this.totalPaginas.set(totalPaginas);
    this.cargando.set(false);
  }

  cambiarPagina(delta: number): void {
    const siguiente = this.pagina() + delta;
    if (siguiente >= 0 && siguiente < this.totalPaginas()) this.cargarPedidos(siguiente);
  }

}
