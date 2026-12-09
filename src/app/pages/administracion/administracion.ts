import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AlergenoDTO, CategoriaDTO, PaginaDTO, ProductoDTO } from '../../models/producto';
import {
  CoffeeStationService, CuponDTO, InformeVentasDTO, ProductoTopDTO
} from '../../services/coffee-station-service';
import { ProductoService } from '../../services/producto-service';
import { Navegacion } from '../../components/navegacion/navegacion';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';

type ProductoFormulario = {
  nombre: string;
  descripcion: string;
  precio: number;
  categoriaId: number | null;
  alergenosIds: number[];
};

type CuponFormulario = {
  codigo: string;
  tipo: 'porcentaje' | 'importe';
  valor: number;
  fechaInicio: string;
  fechaFin: string;
  usosMaximos: number | null;
  importeMinimo: number | null;
  emailCliente: string;
};

@Component({
  selector: 'app-administracion',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, Navegacion, ButtonModule, CardModule, InputNumberModule, InputTextModule, MessageModule, MultiSelectModule, SelectModule, TableModule, TabsModule, TagModule],
  templateUrl: './administracion.html',
  styleUrl: './administracion.css'
})
export class Administracion {
  private api = inject(CoffeeStationService);
  private productosApi = inject(ProductoService);
  productos = signal<ProductoDTO[]>([]);
  categorias = signal<CategoriaDTO[]>([]);
  alergenos = signal<AlergenoDTO[]>([]);
  alergenosListos = signal(false);
  ventas = signal<InformeVentasDTO | null>(null);
  top = signal<ProductoTopDTO[]>([]);
  error = signal('');
  exito = signal('');
  guardando = signal(false);
  activeTab = signal<string | number>('carta');
  readonly hoy = new Date().toISOString().slice(0, 10);
  informeFecha = this.hoy;
  desde = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  hasta = this.hoy;
  producto: ProductoFormulario = this.formularioVacio();
  cupon: CuponFormulario = this.cuponVacio();
  readonly tiposCupon = [
    { label: 'Porcentaje', value: 'porcentaje' },
    { label: 'Importe €', value: 'importe' }
  ];

  constructor() {
    this.recargarProductos();
    this.api.categorias().subscribe({
      next: values => this.categorias.set(values),
      error: err => this.fallar(err, 'No se pudieron cargar las categorías.')
    });
    this.api.alergenos().subscribe({
      next: values => {
        this.alergenos.set(values);
        this.alergenosListos.set(true);
      },
      error: err => this.fallar(err, 'No se pudieron cargar los alérgenos.')
    });
    this.cargarInformes();
  }

  seleccionarTab(tab: string | number | undefined): void {
    if (tab !== undefined) this.activeTab.set(tab);
  }

  cambiarDisponibilidadCategoria(categoria: CategoriaDTO): void {
    const disponible = !categoria.disponibilidad;
    this.api.cambiarDisponibilidadCategoria(categoria.id, disponible).subscribe({
      next: () => {
        this.exito.set(`Categoría ${categoria.categoria}: ${disponible ? 'activada' : 'agotada'}.`);
        this.api.categorias().subscribe({
          next: values => this.categorias.set(values),
          error: err => this.fallar(err, 'Se actualizó la categoría, pero no se pudo refrescar.')
        });
      },
      error: err => this.fallar(err, 'No se pudo cambiar la disponibilidad de la categoría.')
    });
  }

  categoriaOpciones(): { id: number; categoria: string }[] {
    return this.categorias().map(({ id, categoria }) => ({ id, categoria }));
  }

  guardarProducto(): void {
    if (!this.producto.nombre.trim() || this.producto.precio < 0 || !this.producto.categoriaId) {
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
    this.api.crearProducto(payload).subscribe({
      next: () => {
        this.exito.set('Producto creado.');
        this.producto = this.formularioVacio();
        this.guardando.set(false);
        this.recargarProductos();
      },
      error: err => {
        this.guardando.set(false);
        this.fallar(err, 'No se pudo guardar el producto.');
      }
    });
  }

  darDeBaja(item: ProductoDTO): void {
    if (!confirm(`¿Dar de baja ${item.nombre}? Esta acción es lógica y no lo marca como agotado.`)) return;
    this.api.borrarProducto(item.id).subscribe({
      next: () => {
        this.exito.set(`${item.nombre} dado de baja.`);
        this.recargarProductos();
      },
      error: err => this.fallar(err, 'No se pudo dar de baja el producto.')
    });
  }

  crearCupon(): void {
    if (!this.cupon.codigo.trim() || this.cupon.valor <= 0) {
      this.error.set('Indica un código y un valor de cupón mayor que cero.');
      return;
    }
    const payload: CuponDTO = {
      codigo: this.cupon.codigo.trim(),
      tipo: this.cupon.tipo,
      valor: Number(this.cupon.valor),
      fechaInicio: this.cupon.fechaInicio || undefined,
      fechaFin: this.cupon.fechaFin || undefined,
      usosMaximos: this.cupon.usosMaximos ?? undefined,
      importeMinimo: this.cupon.importeMinimo ?? undefined,
      emailCliente: this.cupon.emailCliente.trim() || undefined,
      activo: true
    };
    this.guardando.set(true);
    this.error.set('');
    this.api.crearCupon(payload).subscribe({
      next: created => {
        this.exito.set(`Cupón ${created.codigo} creado.`);
        this.cupon = this.cuponVacio();
        this.guardando.set(false);
      },
      error: err => {
        this.guardando.set(false);
        this.fallar(err, 'No se pudo crear el cupón.');
      }
    });
  }

  cargarInformes(): void {
    this.error.set('');
    this.api.ventasDia(this.informeFecha).subscribe({
      next: value => this.ventas.set(value),
      error: err => this.fallar(err, 'No se pudo cargar el informe diario.')
    });
    this.api.productosTop(this.desde, this.hasta, 10).subscribe({
      next: value => this.top.set(value),
      error: err => this.fallar(err, 'No se pudo cargar el ranking de productos.')
    });
  }

  private recargarProductos(): void {
    this.productosApi.listar({ page: 0, size: 100 }).subscribe({
      next: (page: PaginaDTO<ProductoDTO>) => this.productos.set(page.content),
      error: err => this.fallar(err, 'No se pudieron cargar los productos.')
    });
  }

  private formularioVacio(): ProductoFormulario {
    return { nombre: '', descripcion: '', precio: 0, categoriaId: null, alergenosIds: [] };
  }

  private cuponVacio(): CuponFormulario {
    return {
      codigo: '', tipo: 'porcentaje', valor: 0, fechaInicio: '', fechaFin: '',
      usosMaximos: null, importeMinimo: null, emailCliente: ''
    };
  }

  private fallar(err: any, mensaje: string): void {
    console.error(mensaje, err);
    this.error.set(err.error?.message ?? mensaje);
  }
}
