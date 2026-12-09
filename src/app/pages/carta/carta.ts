import { Component, inject, signal, computed, OnDestroy } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductoService } from '../../services/producto-service';
import { CategoriaDTO, ProductoDTO } from '../../models/producto';
import { CoffeeStationService } from '../../services/coffee-station-service';
import { CarritoService } from '../../services/carrito-service';
import { AutenticacionService } from '../../services/autenticacion-service';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { Navegacion } from '../../components/navegacion/navegacion';

@Component({
  selector: 'app-carta',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink, ButtonModule, CardModule, InputGroupModule, InputNumberModule, InputTextModule, MessageModule, ProgressSpinnerModule, SelectModule, TagModule, Navegacion],
  viewProviders: [],
  templateUrl: './carta.html',
  styleUrl: './carta.css'
})
export class Carta implements OnDestroy {
  busted: boolean = true;

  private productoService = inject(ProductoService);
  private coffeeService = inject(CoffeeStationService);
  private carritoService = inject(CarritoService);
  auth = inject(AutenticacionService);

  productos = signal<ProductoDTO[]>([]);
  filtro = signal('');
  categoriaActiva = signal<number | null>(null);
  precioMinimo = signal<number | null>(null);
  precioMaximo = signal<number | null>(null);
  disponibilidadActiva = signal<'todos' | 'disponibles' | 'agotados' | 'sin-informar'>('todos');
  alergenoActivo = signal('');
  categorias = signal<CategoriaDTO[]>([]);
  categoriasCargadas = signal(false);
  private categoriasDisponibles = signal(false);
  readonly disponibilidadOpciones = [
    { label: 'Todos', value: 'todos' },
    { label: 'Disponibles', value: 'disponibles' },
    { label: 'Agotados', value: 'agotados' },
    { label: 'Sin informar', value: 'sin-informar' }
  ];
  cargando = signal(true);
  error = signal('');
  private refresco: ReturnType<typeof setInterval>;
  private busquedaTimer?: ReturnType<typeof setTimeout>;
  private ultimaPeticion = 0;

  /** Solo productos disponibles que coinciden con el filtro, ordenados por nombre. */
  visibles = computed(() =>
    this.productos()
      .filter(p => p.nombre.toLowerCase().includes(this.filtro().toLowerCase())
        && this.categoriasDisponibles()
        && this.categorias().some(categoria => categoria.id === p.categoriaId && categoria.disponibilidad)
        && (this.precioMinimo() === null || p.precio >= this.precioMinimo()!)
        && (this.precioMaximo() === null || p.precio <= this.precioMaximo()!)
        && (this.disponibilidadActiva() === 'todos'
          || (this.disponibilidadActiva() === 'disponibles' && p.disponible === true)
          || (this.disponibilidadActiva() === 'agotados' && p.disponible === false)
          || (this.disponibilidadActiva() === 'sin-informar' && p.disponible === undefined))
        && (!this.alergenoActivo() || p.alergenos?.includes(this.alergenoActivo())))
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
  );
  alergenos = computed(() => [...new Set(this.productos().flatMap(producto => producto.alergenos ?? []))].sort());

  constructor() {
    this.cargarCategorias();
    this.cargarCarta();
    this.refresco = setInterval(() => {
      this.cargarCarta();
      this.cargarCategorias();
    }, 30000);
  }

  ngOnDestroy(): void {
    clearInterval(this.refresco);
    if (this.busquedaTimer) clearTimeout(this.busquedaTimer);
  }

  private cargarCarta(): void {
    const idPeticion = ++this.ultimaPeticion;
    this.cargando.set(true);
    this.error.set('');
    this.productoService.listar({
      categoriaId: this.categoriaActiva() ?? undefined,
      buscar: this.filtro().trim(),
      page: 0,
      size: 100
    }).subscribe({
      next: pagina => {
        if (idPeticion !== this.ultimaPeticion) return;
        this.productos.set(pagina.content);
        this.cargando.set(false);
      },
      error: err => {
        if (idPeticion !== this.ultimaPeticion) return;
        console.error('Error al cargar la carta', err);
        this.error.set('No se pudo cargar la carta desde el servidor. Comprueba que el backend esté iniciado.');
        this.cargando.set(false);
      }
    });
  }

  private cargarCategorias(): void {
    this.coffeeService.categorias().subscribe({
      next: categorias => {
        this.categorias.set(categorias);
        this.categoriasDisponibles.set(true);
        this.categoriasCargadas.set(true);
      },
      error: err => {
        console.error('Error al cargar las categorías', err);
        this.error.set('No se pudieron cargar las categorías de la carta.');
        this.categoriasCargadas.set(true);
      }
    });
  }

  actualizarFiltro(valor: string): void {
    this.filtro.set(valor);
    if (this.busquedaTimer) clearTimeout(this.busquedaTimer);
    this.busquedaTimer = setTimeout(() => this.cargarCarta(), 300);
  }

  seleccionarCategoria(id: number | null): void {
    this.categoriaActiva.set(id);
    this.cargarCarta();
  }

  limpiarFiltros(): void {
    this.precioMinimo.set(null);
    this.precioMaximo.set(null);
    this.disponibilidadActiva.set('todos');
    this.alergenoActivo.set('');
    this.actualizarFiltro('');
  }

  anadirAlCarrito(producto: ProductoDTO): void {
    this.carritoService.agregar(producto);
  }

  imagenProducto(producto: ProductoDTO): string {
    if (producto.categoriaId === 2) return '/images/pastry.jpg';
    if (producto.categoriaId === 3) return '/images/dessert.jpg';
    return '/images/coffee.jpg';
  }

  descripcionProducto(producto: ProductoDTO): string {
    if (producto.categoriaId === 2) return 'Hojaldre dorado, mantequilla y un toque de azúcar.';
    if (producto.categoriaId === 3) return 'Cacao intenso con una textura profunda y suave.';
    return 'Expreso de origen, leche sedosa y un final redondo.';
  }

}
