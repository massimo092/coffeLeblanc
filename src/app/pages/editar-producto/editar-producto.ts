import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlergenoDTO, CategoriaDTO, ProductoDTO } from '../../models/producto';
import { CoffeeStationService } from '../../services/coffee-station-service';
import { Navegacion } from '../../components/navegacion/navegacion';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { MultiSelectModule } from 'primeng/multiselect';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SelectModule } from 'primeng/select';

interface ProductoEditable {
  nombre: string;
  descripcion: string;
  precio: number;
  categoriaId: number | null;
  alergenosIds: number[];
}

@Component({
  selector: 'app-editar-producto',
  standalone: true,
  imports: [
    FormsModule, RouterLink, Navegacion, ButtonModule, CardModule,
    InputNumberModule, InputTextModule, MessageModule, MultiSelectModule, ProgressSpinnerModule, SelectModule
  ],
  templateUrl: './editar-producto.html',
  styleUrl: './editar-producto.css'
})
export class EditarProducto {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(CoffeeStationService);

  productoId = 0;
  productoNombre = signal('');
  categorias = signal<CategoriaDTO[]>([]);
  alergenos = signal<AlergenoDTO[]>([]);
  alergenosCargando = signal(true);
  alergenosListos = signal(false);
  cargando = signal(true);
  guardando = signal(false);
  error = signal('');
  exito = signal('');
  producto: ProductoEditable = this.formularioVacio();

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('El identificador del producto no es válido.');
      this.cargando.set(false);
      return;
    }

    this.productoId = id;
    this.api.alergenos().subscribe({
      next: alergenos => {
        this.alergenos.set(alergenos);
        this.alergenosCargando.set(false);
        this.alergenosListos.set(true);
      },
      error: error => {
        this.mostrarError(error, 'No se pudieron cargar los alérgenos.');
        this.alergenosCargando.set(false);
      }
    });
    this.api.categorias().subscribe({
      next: categorias => this.categorias.set(categorias),
      error: error => this.mostrarError(error, 'No se pudieron cargar las categorías.')
    });
    this.api.producto(id).subscribe({
      next: producto => {
        this.productoNombre.set(producto.nombre);
        this.producto = {
          nombre: producto.nombre,
          descripcion: producto.descripcion ?? '',
          precio: producto.precio,
          categoriaId: producto.categoriaId,
          alergenosIds: producto.alergenosIds ?? []
        };
        this.cargando.set(false);
      },
      error: error => {
        this.mostrarError(error, 'No se pudo cargar el producto.');
        this.cargando.set(false);
      }
    });
  }

  guardar(): void {
    if (!this.alergenosListos()) return;
    if (!this.producto.nombre.trim() || !Number.isFinite(this.producto.precio)
      || this.producto.precio < 0 || !this.producto.categoriaId) {
      this.error.set('Completa nombre, precio y categoría con valores válidos.');
      return;
    }

    const alergenosIds = [...new Set(this.producto.alergenosIds)];
    const payload: Partial<ProductoDTO> = {
      nombre: this.producto.nombre.trim(),
      descripcion: this.producto.descripcion.trim(),
      precio: Number(this.producto.precio),
      categoriaId: this.producto.categoriaId,
      alergenosIds
    };

    this.guardando.set(true);
    this.error.set('');
    this.exito.set('');
    this.api.actualizarProducto(this.productoId, payload).subscribe({
      next: producto => {
        this.guardando.set(false);
        this.exito.set(`${producto.nombre} se ha actualizado correctamente.`);
        this.productoNombre.set(producto.nombre);
      },
      error: error => {
        this.guardando.set(false);
        this.mostrarError(error, 'No se pudo actualizar el producto.');
      }
    });
  }

  volver(): void {
    void this.router.navigateByUrl('/administracion');
  }

  private formularioVacio(): ProductoEditable {
    return { nombre: '', descripcion: '', precio: 0, categoriaId: null, alergenosIds: [] };
  }

  private mostrarError(error: HttpErrorResponse, mensaje: string): void {
    console.error(mensaje, error);
    this.error.set(error.error?.message ?? mensaje);
  }
}
