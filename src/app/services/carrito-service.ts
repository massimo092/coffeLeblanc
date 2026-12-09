import { Injectable, computed, signal } from '@angular/core';
import { ProductoDTO } from '../models/producto';

export interface LineaCarrito {
  producto: ProductoDTO;
  cantidad: number;
}

@Injectable({ providedIn: 'root' })
export class CarritoService {
  private lineasState = signal<LineaCarrito[]>([]);
  lineas = this.lineasState.asReadonly();
  cantidad = computed(() => this.lineasState().reduce((total, linea) => total + linea.cantidad, 0));
  subtotal = computed(() => this.lineasState().reduce(
    (total, linea) => total + Number(linea.producto.precio) * linea.cantidad, 0
  ));

  agregar(producto: ProductoDTO): void {
    const productoNormalizado = { ...producto, precio: Number(producto.precio) };
    this.lineasState.update(lineas => {
      const existente = lineas.find(linea => linea.producto.id === productoNormalizado.id);
      if (!existente) return [...lineas, { producto: productoNormalizado, cantidad: 1 }];
      return lineas.map(linea => linea.producto.id === producto.id
        ? { ...linea, producto: productoNormalizado, cantidad: linea.cantidad + 1 }
        : linea);
    });
  }

  cambiarCantidad(id: number, cantidad: number): void {
    if (cantidad <= 0) {
      this.quitar(id);
      return;
    }
    this.lineasState.update(lineas => lineas.map(linea =>
      linea.producto.id === id ? { ...linea, cantidad: Math.min(cantidad, 20) } : linea
    ));
  }

  quitar(id: number): void {
    this.lineasState.update(lineas => lineas.filter(linea => linea.producto.id !== id));
  }

  vaciar(): void { this.lineasState.set([]); }
}
