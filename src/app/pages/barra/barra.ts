import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProductoDTO, CategoriaDTO, PaginaDTO } from '../../models/producto';
import { CoffeeStationService, LineaPedidoRequest, PedidoDTO, ValidarCuponResponse } from '../../services/coffee-station-service';
import { ProductoService } from '../../services/producto-service';
import { Navegacion } from '../../components/navegacion/navegacion';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';

@Component({
  selector: 'app-barra',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, Navegacion, ButtonModule, CardModule, InputNumberModule, InputTextModule, MessageModule, ProgressSpinnerModule, SelectModule, TableModule, TagModule],
  templateUrl: './barra.html',
  styleUrl: './barra.css'
})
export class Barra implements OnDestroy {
  private api = inject(CoffeeStationService);
  private productosApi = inject(ProductoService);
  pedidos = signal<PedidoDTO[]>([]);
  productos = signal<ProductoDTO[]>([]);
  categorias = signal<CategoriaDTO[]>([]);
  disponibilidadLocal = signal<Record<number, boolean>>({});
  cargando = signal(true);
  operando = signal<number | null>(null);
  enviandoPedido = signal(false);
  validandoCupon = signal(false);
  lineasNuevoPedido = signal<LineaPedidoRequest[]>([]);
  codigoCupon = '';
  dniSocio = '';
  productoSeleccionado: number | null = null;
  cantidadSeleccionada = 1;
  validacionCupon = signal<ValidarCuponResponse | null>(null);
  error = signal('');
  exito = signal('');
  private timer: ReturnType<typeof setInterval>;

  constructor() {
    this.recargar();
    this.api.categorias().subscribe({
      next: values => this.categorias.set(values),
      error: err => this.mostrarError(err, 'No se pudieron cargar las categorías.')
    });
    this.cargarProductos();
    this.timer = setInterval(() => this.recargar(), 15000);
  }

  ngOnDestroy(): void { clearInterval(this.timer); }

  recargar(): void {
    this.api.pedidos({ page: 0, size: 100 }).subscribe({
      next: page => {
        this.pedidos.set([...page.content].sort((a, b) => this.prioridad(a.estado) - this.prioridad(b.estado)
          || new Date(a.fechaHora).getTime() - new Date(b.fechaHora).getTime()));
        this.cargando.set(false);
      },
      error: err => {
        this.cargando.set(false);
        this.mostrarError(err, 'No se pudo actualizar la cola de pedidos.');
      }
    });
  }

  avanzar(pedido: PedidoDTO): void {
    const actual = this.estado(pedido.estado);
    const siguiente = actual === 'PENDIENTE' ? 'en_preparacion' : actual === 'EN_PREPARACION' ? 'listo' : 'entregado';
    this.operando.set(pedido.id);
    this.error.set('');
    this.exito.set('');
    this.api.cambiarEstadoPedido(pedido.id, siguiente).subscribe({
      next: () => {
        this.exito.set(`Pedido #${pedido.id}: ${this.etiqueta(siguiente)}.`);
        this.operando.set(null);
        this.recargar();
      },
      error: err => {
        this.operando.set(null);
        this.mostrarError(err, 'No se pudo cambiar el estado del pedido.');
      }
    });
  }

  cambiarProducto(producto: ProductoDTO): void {
    const disponible = this.estadoProducto(producto) === false;
    this.api.cambiarDisponibilidadProducto(producto.id, disponible).subscribe({
      next: () => {
        this.disponibilidadLocal.update(estados => ({ ...estados, [producto.id]: disponible }));
        this.exito.set(`${producto.nombre}: ${disponible ? 'disponible' : 'agotado'}.`);
        this.cargarProductos();
      },
      error: err => this.mostrarError(err, 'No se pudo cambiar la disponibilidad del producto.')
    });
  }

  cambiarCategoria(categoria: CategoriaDTO): void {
    const disponible = !categoria.disponibilidad;
    this.api.cambiarDisponibilidadCategoria(categoria.id, disponible).subscribe({
      next: () => {
        this.exito.set(`Disponibilidad de ${categoria.categoria} actualizada.`);
        this.api.categorias().subscribe({
          next: values => this.categorias.set(values),
          error: err => this.mostrarError(err, 'Se actualizó la categoría, pero no se pudo refrescar el listado.')
        });
      },
      error: err => this.mostrarError(err, 'No se pudo cambiar la disponibilidad de la categoría.')
    });
  }

  estado(value: string): string { return value.toUpperCase().replaceAll(' ', '_'); }
  estadoProducto(producto: ProductoDTO): boolean | undefined {
    return this.disponibilidadLocal()[producto.id] ?? producto.disponible;
  }
  etiqueta(value: string): string { return value.replaceAll('_', ' ').toLowerCase(); }
  siguienteDisponible(value: string): boolean { return ['PENDIENTE', 'EN_PREPARACION', 'LISTO'].includes(this.estado(value)); }
  accion(value: string): string {
    const estado = this.estado(value);
    return estado === 'PENDIENTE' ? 'Empezar preparación' : estado === 'EN_PREPARACION' ? 'Marcar como listo' : 'Entregar pedido';
  }

  productosDisponibles(): ProductoDTO[] {
    return this.productos().filter(producto => this.estadoProducto(producto) !== false);
  }

  subtotalNuevoPedido(): number {
    return this.lineasNuevoPedido().reduce((total, linea) => {
      const producto = this.productos().find(item => item.id === linea.productoId);
      return total + (producto?.precio ?? 0) * linea.cantidad;
    }, 0);
  }

  nombreProducto(id: number): string {
    return this.productos().find(producto => producto.id === id)?.nombre ?? `Producto #${id}`;
  }

  importeLinea(id: number, cantidad: number): number {
    return (this.productos().find(producto => producto.id === id)?.precio ?? 0) * cantidad;
  }

  anadirLinea(): void {
    const productoId = this.productoSeleccionado;
    const cantidad = Number(this.cantidadSeleccionada);
    if (!productoId || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 20) {
      this.error.set('Selecciona un producto disponible y una cantidad entre 1 y 20.');
      return;
    }
    const existentes = this.lineasNuevoPedido();
    const actual = existentes.find(linea => linea.productoId === productoId);
    if (actual && actual.cantidad + cantidad > 20) {
      this.error.set('La cantidad total de ese producto no puede superar 20 unidades.');
      return;
    }
    if (!actual && existentes.length >= 15) {
      this.error.set('Un pedido admite como máximo 15 productos diferentes.');
      return;
    }
    this.lineasNuevoPedido.set(actual
      ? existentes.map(linea => linea.productoId === productoId ? { ...linea, cantidad: linea.cantidad + cantidad } : linea)
      : [...existentes, { productoId, cantidad }]);
    this.limpiarValidacionCupon();
    this.error.set('');
  }

  quitarLinea(productoId: number): void {
    this.lineasNuevoPedido.update(lineas => lineas.filter(linea => linea.productoId !== productoId));
    this.limpiarValidacionCupon();
  }

  validarCupon(): void {
    const codigo = this.codigoCupon.trim();
    if (!codigo || this.lineasNuevoPedido().length === 0) {
      this.error.set('Añade productos e indica un código para validar el cupón.');
      return;
    }
    this.validandoCupon.set(true);
    this.error.set('');
    this.exito.set('');
    this.api.validarCupon(codigo, this.subtotalNuevoPedido()).subscribe({
      next: resultado => {
        this.validacionCupon.set(resultado);
        this.validandoCupon.set(false);
        this.exito.set(`Cupón ${resultado.codigo} válido: descuento de ${resultado.descuento.toFixed(2)} €.`);
      },
      error: err => {
        this.validandoCupon.set(false);
        this.validacionCupon.set(null);
        this.mostrarError(err, 'No se pudo validar el cupón.');
      }
    });
  }

  crearPedido(): void {
    const lineas = this.lineasNuevoPedido();
    if (!lineas.length) {
      this.error.set('Añade al menos un producto para crear el pedido.');
      return;
    }
    this.enviandoPedido.set(true);
    this.error.set('');
    this.exito.set('');
    this.api.crearPedido({
      lineas,
      ...(this.codigoCupon.trim() ? { codigoCupon: this.codigoCupon.trim() } : {}),
      ...(this.dniSocio.trim() ? { dniSocio: this.dniSocio.trim() } : {})
    }).subscribe({
      next: pedido => {
        const avisoSocio = pedido.estadoIntegracionSocio === 'NO_DISPONIBLE' && pedido.mensajeIntegracionSocio
          ? ` ${pedido.mensajeIntegracionSocio}`
          : '';
        this.exito.set(`Pedido #${pedido.id} creado. Turno ${pedido.numeroTurno}. Total: ${pedido.total.toFixed(2)} €.${avisoSocio}`);
        this.lineasNuevoPedido.set([]);
        this.codigoCupon = '';
        this.dniSocio = '';
        this.productoSeleccionado = null;
        this.cantidadSeleccionada = 1;
        this.validacionCupon.set(null);
        this.enviandoPedido.set(false);
        this.recargar();
      },
      error: err => {
        this.enviandoPedido.set(false);
        this.mostrarError(err, 'No se pudo crear el pedido.');
      }
    });
  }

  limpiarValidacionCupon(): void {
    this.validacionCupon.set(null);
    this.exito.set('');
  }

  private prioridad(value: string): number {
    const state = this.estado(value);
    return state === 'PENDIENTE' ? 0 : state === 'EN_PREPARACION' ? 1 : state === 'LISTO' ? 2 : 3;
  }

  private cargarProductos(): void {
    this.productosApi.listar({ page: 0, size: 100 }).subscribe({
      next: (page: PaginaDTO<ProductoDTO>) => this.productos.set(page.content),
      error: err => this.mostrarError(err, 'No se pudieron cargar los productos.')
    });
  }

  private mostrarError(err: any, mensaje: string): void {
    console.error(mensaje, err);
    this.error.set(err.error?.message ?? mensaje);
  }
}
