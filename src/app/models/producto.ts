/** Estructura exacta del JSON que envía y recibe la API. */
export interface ProductoDTO {
  id: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  categoriaId: number | null;
  categoriaNombre?: string;
  disponible?: boolean;
  alergenos?: string[];
  alergenosIds?: number[];
}

export interface PaginaDTO<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface CategoriaDTO {
  id: number;
  categoria: string;
  productos: number;
  disponibilidad: boolean;
}

export interface AlergenoDTO {
  id: number;
  nombre: string;
  descripcion?: string;
}

/** Clase de dominio con comportamiento sobre un producto. */
export class Producto {
  constructor(private dto: ProductoDTO) {}

  get id(): number { return this.dto.id; }
  get nombre(): string { return this.dto.nombre; }
  get precio(): number { return this.dto.precio; }
  get disponible(): boolean | undefined { return this.dto.disponible; }

  /** Devuelve el precio con IVA aplicado, redondeado a 2 decimales. */
  precioConIva(iva: number = 0.10): number {
    return +(this.dto.precio * (1 + iva)).toFixed(2);
  }

  /** Precio formateado para mostrar en pantalla. */
  precioFormateado(): string {
    return this.dto.precio.toFixed(2) + ' €';
  }
}
