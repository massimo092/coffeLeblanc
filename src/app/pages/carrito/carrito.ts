import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CarritoService } from '../../services/carrito-service';
import {
  CoffeeStationService,
  DetallePedidoDTO,
  LineaPedidoDTO,
  PedidoDTO,
  ValidarCuponResponse
} from '../../services/coffee-station-service';
import { AutenticacionService } from '../../services/autenticacion-service';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { InputGroupModule } from 'primeng/inputgroup';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';
import { Navegacion } from '../../components/navegacion/navegacion';

interface LineaRecibo {
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
}

interface ReciboPedido {
  pedido: PedidoDTO;
  lineas: LineaRecibo[];
  detalleCargando: boolean;
  detalleError: boolean;
}

@Component({
  selector: 'app-carrito',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, Navegacion, ButtonModule, CardModule, InputGroupModule, InputTextModule, MessageModule, ProgressSpinnerModule, TagModule],
  templateUrl: './carrito.html',
  styleUrl: './carrito.css'
})
export class Carrito {
  carrito = inject(CarritoService);
  private coffeeService = inject(CoffeeStationService);
  private auth = inject(AutenticacionService);
  private router = inject(Router);

  codigoCupon = '';
  emailCliente = '';
  cuponAplicado = signal<ValidarCuponResponse | null>(null);
  pedidoConfirmado = signal<ReciboPedido | null>(null);
  cargandoCupon = signal(false);
  creandoPedido = signal(false);
  error = signal('');

  validarCupon(): void {
    if (!this.codigoCupon.trim()) {
      this.error.set('Escribe un código de cupón.');
      return;
    }
    this.error.set('');
    this.cargandoCupon.set(true);
    this.coffeeService.validarCupon(
      this.codigoCupon.trim(),
      this.carrito.subtotal(),
      this.emailCliente.trim() || undefined
    ).subscribe({
      next: resultado => {
        this.cuponAplicado.set(resultado);
        this.cargandoCupon.set(false);
      },
      error: err => {
        console.error('Error al validar el cupón', err);
        this.cuponAplicado.set(null);
        this.error.set(this.mensajeError(err, 'El cupón no es válido o no se pudo comprobar.'));
        this.cargandoCupon.set(false);
      }
    });
  }

  crearPedido(): void {
    if (!this.auth.token()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/carrito' } });
      return;
    }

    if (this.carrito.lineas().length > 15) {
      this.error.set('El backend admite un máximo de 15 productos diferentes por pedido.');
      return;
    }
    const codigoAplicado = this.cuponAplicado()?.codigo;
    const codigoIngresado = this.codigoCupon.trim();
    const puedeUsarCupon = codigoAplicado?.toLowerCase() === codigoIngresado.toLowerCase();
    if (codigoIngresado && !puedeUsarCupon) {
      this.error.set('Valida el cupón antes de confirmar el pedido.');
      return;
    }
    const lineasCarrito = this.carrito.lineas().map(({ producto, cantidad }) => ({
      productoId: producto.id,
      nombre: producto.nombre,
      cantidad,
      precioUnitario: producto.precio
    }));

    this.error.set('');
    this.creandoPedido.set(true);
    this.coffeeService.crearPedido({
      lineas: lineasCarrito.map(({ productoId, cantidad }) => ({
        productoId,
        cantidad
      })),
      ...(puedeUsarCupon ? { codigoCupon: codigoAplicado } : {})
    }).subscribe({
      next: pedido => {
        this.pedidoConfirmado.set({
          pedido,
          lineas: lineasCarrito,
          detalleCargando: true,
          detalleError: false
        });
        this.carrito.vaciar();
        this.creandoPedido.set(false);
        this.coffeeService.detallePedido(pedido.id).subscribe({
          next: detalle => this.actualizarRecibo(detalle),
          error: err => {
            console.error('Pedido creado, pero no se pudo cargar su detalle', err);
            this.pedidoConfirmado.update(recibo => recibo
              ? { ...recibo, detalleCargando: false, detalleError: true }
              : recibo);
          }
        });
      },
      error: err => {
        console.error('Error al crear el pedido', err);
        this.error.set(this.mensajeError(err, 'No se pudo crear el pedido. Revisa los datos e inténtalo de nuevo.'));
        this.creandoPedido.set(false);
      }
    });
  }

  actualizarCantidad(id: number, cantidad: number): void {
    this.carrito.cambiarCantidad(id, cantidad);
    this.cuponAplicado.set(null);
  }

  cambiarCupon(codigo: string): void {
    this.codigoCupon = codigo;
    this.cuponAplicado.set(null);
  }

  private actualizarRecibo(detalle: DetallePedidoDTO): void {
    this.pedidoConfirmado.update(recibo => {
      if (!recibo) return recibo;
      const lineas = detalle.lineas.map((linea: LineaPedidoDTO) => ({
        productoId: linea.productoId,
        nombre: recibo.lineas.find(item => item.productoId === linea.productoId)?.nombre ?? `Producto #${linea.productoId}`,
        cantidad: linea.cantidad,
        precioUnitario: linea.precio_unitario
      }));
      return {
        pedido: {
          ...recibo.pedido,
          subtotal: detalle.pedido.subtotal,
          descuento: detalle.pedido.descuento,
          total: detalle.pedido.total,
          baseImponible: detalle.pedido.baseImponible,
          iva: detalle.pedido.iva
        },
        lineas,
        detalleCargando: false,
        detalleError: false
      };
    });
  }

  private mensajeError(error: { status?: number; error?: { message?: string } }, fallback: string): string {
    if (error.status === 401) {
      return 'El backend rechazó la petición por autenticación (401). El código publicado permite esta operación sin iniciar sesión; reinicia el backend actualizado o revisa su configuración de seguridad.';
    }
    return error.error?.message ?? fallback;
  }
}
