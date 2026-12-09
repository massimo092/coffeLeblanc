import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Navegacion } from '../../components/navegacion/navegacion';
import { CoffeeStationService, PedidoDTO } from '../../services/coffee-station-service';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';

@Component({
  selector: 'app-gestion-pedidos',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, Navegacion, ButtonModule, InputTextModule, MessageModule, ProgressSpinnerModule, SelectModule, TableModule, TagModule],
  templateUrl: './gestion-pedidos.html',
  styleUrl: './gestion-pedidos.css'
})
export class GestionPedidos {
  private api = inject(CoffeeStationService);
  pedidos = signal<PedidoDTO[]>([]);
  cargando = signal(false);
  operando = signal<number | null>(null);
  error = signal('');
  exito = signal('');
  pagina = signal(0);
  paginasTotales = signal(0);
  readonly estados = [
    { label: 'Todos los estados', value: '' },
    { label: 'Pendiente', value: 'pendiente' },
    { label: 'En preparación', value: 'en_preparacion' },
    { label: 'Listo', value: 'listo' },
    { label: 'Entregado', value: 'entregado' },
    { label: 'Cancelado', value: 'cancelado' }
  ];
  estadoFiltro = '';
  fechaInicio = '';
  fechaFin = '';

  constructor() { this.recargar(); }

  aplicarFiltros(): void {
    this.pagina.set(0);
    this.recargar();
  }

  cambiarPagina(delta: number): void {
    const destino = this.pagina() + delta;
    if (destino < 0 || destino >= this.paginasTotales()) return;
    this.pagina.set(destino);
    this.recargar();
  }

  recargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.pedidos({
      page: this.pagina(),
      size: 20,
      estado: this.estadoFiltro || undefined,
      fechaInicio: this.fechaInicio || undefined,
      fechaFin: this.fechaFin || undefined
    }).subscribe({
      next: resultado => {
        this.pedidos.set(resultado.content);
        this.paginasTotales.set(resultado.totalPages);
        this.cargando.set(false);
      },
      error: err => {
        this.cargando.set(false);
        this.mostrarError(err, 'No se pudieron cargar los pedidos.');
      }
    });
  }

  accionSiguiente(pedido: PedidoDTO): string | null {
    const estado = this.estado(pedido.estado);
    if (estado === 'PENDIENTE') return 'en_preparacion';
    if (estado === 'EN_PREPARACION') return 'listo';
    if (estado === 'LISTO') return 'entregado';
    return null;
  }

  cambiarEstado(pedido: PedidoDTO, destino: string): void {
    const etiqueta = this.etiqueta(destino);
    if (destino === 'cancelado' && !confirm(`¿Cancelar el pedido #${pedido.id}?`)) return;
    this.operando.set(pedido.id);
    this.error.set('');
    this.exito.set('');
    this.api.cambiarEstadoPedido(pedido.id, destino).subscribe({
      next: () => {
        this.operando.set(null);
        this.exito.set(`Pedido #${pedido.id}: ${etiqueta}.`);
        this.recargar();
      },
      error: err => {
        this.operando.set(null);
        this.mostrarError(err, 'No se pudo cambiar el estado del pedido.');
      }
    });
  }

  estado(value: string): string { return value.toUpperCase().replaceAll(' ', '_'); }
  etiqueta(value: string): string { return value.replaceAll('_', ' ').toLowerCase(); }
  severity(value: string): 'warn' | 'info' | 'success' | 'secondary' {
    const estado = this.estado(value);
    if (estado === 'PENDIENTE') return 'warn';
    if (estado === 'EN_PREPARACION') return 'info';
    if (estado === 'LISTO') return 'success';
    return 'secondary';
  }

  private mostrarError(err: any, mensaje: string): void {
    console.error(mensaje, err);
    this.error.set(err.error?.message ?? mensaje);
  }
}
