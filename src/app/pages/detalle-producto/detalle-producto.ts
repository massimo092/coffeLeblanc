import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CarritoService } from '../../services/carrito-service';
import { CoffeeStationService } from '../../services/coffee-station-service';
import { ProductoDTO } from '../../models/producto';
import { Navegacion } from '../../components/navegacion/navegacion';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';

@Component({
  selector: 'app-detalle-producto',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, Navegacion, ButtonModule, CardModule, MessageModule, ProgressSpinnerModule, TagModule],
  templateUrl: './detalle-producto.html',
  styleUrl: './detalle-producto.css'
})
export class DetalleProducto {
  private route = inject(ActivatedRoute);
  private api = inject(CoffeeStationService);
  private carrito = inject(CarritoService);
  producto = signal<ProductoDTO | null>(null);
  cargando = signal(true);
  error = signal('');
  agregado = signal(false);

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('El identificador del producto no es válido.');
      this.cargando.set(false);
      return;
    }
    this.api.producto(id).subscribe({
      next: producto => {
        this.producto.set(producto);
        this.cargando.set(false);
      },
      error: err => {
        console.error('Error al cargar producto', err);
        this.error.set(err.error?.message ?? 'No se pudo cargar el producto.');
        this.cargando.set(false);
      }
    });
  }

  agregar(producto: ProductoDTO): void {
    if (producto.disponible === false) return;
    this.carrito.agregar(producto);
    this.agregado.set(true);
  }
}
