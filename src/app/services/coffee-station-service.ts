import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AlergenoDTO, CategoriaDTO, PaginaDTO, ProductoDTO } from '../models/producto';

export interface LineaPedidoRequest {
  productoId: number;
  cantidad: number;
}

export interface CrearPedidoRequest {
  lineas: LineaPedidoRequest[];
  codigoCupon?: string;
  dniSocio?: string;
}

export interface PedidoDTO {
  id: number;
  fechaHora: string;
  numeroTurno: number;
  estado: string;
  subtotal: number;
  descuento: number;
  total: number;
  baseImponible: number;
  iva: number;
  lineas?: { productoId: number; cantidad: number; precio_unitario: number }[];
  estadoIntegracionSocio?: 'NO_CONSULTADO' | 'ACTIVO' | 'INACTIVO' | 'NO_DISPONIBLE';
  mensajeIntegracionSocio?: string;
  descuentoSocio?: number;
  origenDescuento?: 'CUPON' | 'FITZONE' | 'NINGUNO';
}

export interface SeguimientoPedidoDTO {
  id: number;
  numeroTurno: number;
  estado: string;
  fechaHora: string;
}

export interface PedidoHistorialDTO extends Omit<PedidoDTO, 'lineas'> {
  lineas: {
    productoId: number;
    nombreProducto: string;
    cantidad: number;
    precioUnitario: number;
  }[];
}

export interface LineaPedidoDTO {
  productoId: number;
  cantidad: number;
  precio_unitario: number;
  lineaId: number;
  pedidoId: number;
  numeroTurno: number;
  estado: string;
  subtotal: number;
  descuento: number;
  total: number;
}

export interface DetallePedidoDTO {
  pedido: PedidoDTO;
  lineas: LineaPedidoDTO[];
}

export interface ValidarCuponResponse {
  codigo: string;
  descuento: number;
  totalConDescuento: number;
}

export interface CuponDTO {
  id?: number;
  codigo: string;
  tipo: 'porcentaje' | 'importe';
  valor: number;
  fechaInicio?: string;
  fechaFin?: string;
  usosMaximos?: number;
  importeMinimo?: number;
  emailCliente?: string;
  activo: boolean;
}

export interface InformeVentasDTO {
  numeroPedidos: number;
  total: number;
  baseImponible: number;
  iva: number;
}

export interface ProductoTopDTO {
  productoId: number;
  nombre: string;
  cantidadVendida: number;
  totalVendido?: number;
}

@Injectable({ providedIn: 'root' })
export class CoffeeStationService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  categorias() {
    return this.http.get<CategoriaDTO[]>(`${this.api}/categorias`);
  }

  alergenos() {
    return this.http.get<AlergenoDTO[]>(`${this.api}/alergenos`);
  }

  cambiarDisponibilidadCategoria(id: number, disponible: boolean) {
    return this.http.patch<{ id: number; disponibilidad: boolean }>(
      `${this.api}/categorias/${id}/disponibilidad`, { disponible });
  }

  producto(id: number) {
    return this.http.get<ProductoDTO>(`${this.api}/productos/${id}`);
  }

  alergeno(id: number) {
    return this.producto(id);
  }

  validarCupon(codigo: string, subtotal: number, emailCliente?: string) {
    return this.http.post<ValidarCuponResponse>(`${this.api}/cupones/validar`, {
      codigo,
      subtotal,
      ...(emailCliente ? { emailCliente } : {})
    });
  }

  crearPedido(pedido: CrearPedidoRequest) {
    return this.http.post<PedidoDTO>(`${this.api}/pedidos`, pedido);
  }

  seguimientoPedido() {
    return this.http.get<SeguimientoPedidoDTO | null>(`${this.api}/pedidos/seguimiento`);
  }

  pedidos(filtros: { estado?: string; fechaInicio?: string; fechaFin?: string; page?: number; size?: number } = {}) {
    let params = new HttpParams()
      .set('page', filtros.page ?? 0)
      .set('size', filtros.size ?? 20);
    if (filtros.estado) params = params.set('estado', filtros.estado);
    if (filtros.fechaInicio) params = params.set('fechaInicio', filtros.fechaInicio);
    if (filtros.fechaFin) params = params.set('fechaFin', filtros.fechaFin);
    return this.http.get<PaginaDTO<PedidoDTO>>(`${this.api}/pedidos`, { params });
  }

  misPedidos(page = 0, size = 10) {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PaginaDTO<PedidoDTO>>(`${this.api}/pedidos`, { params });
  }

  colaPedidos(estado?: string) {
    return this.pedidos({ estado, page: 0, size: 100 }).pipe(map(pagina => pagina.content));
  }

  detallePedido(id: number) {
    return this.http.get<DetallePedidoDTO>(`${this.api}/pedidos/${id}`);
  }

  cambiarEstadoPedido(id: number, estado: string) {
    return this.http.patch<PedidoDTO>(`${this.api}/pedidos/${id}/estado`, { estado });
  }

  crearProducto(producto: Partial<ProductoDTO>) {
    return this.http.post<ProductoDTO>(`${this.api}/productos`, producto);
  }

  actualizarProducto(id: number, producto: Partial<ProductoDTO>) {
    return this.http.put<ProductoDTO>(`${this.api}/productos/${id}`, producto);
  }

  cambiarDisponibilidadProducto(id: number, disponible: boolean) {
    return this.http.patch<{ id: number; disponible: boolean }>(
      `${this.api}/productos/${id}/disponibilidad`, { disponible });
  }

  borrarProducto(id: number) {
    return this.http.patch<{ id: number; activo: boolean }>(
      `${this.api}/productos/${id}/activo`, { activo: false });
  }

  crearCupon(cupon: CuponDTO) {
    return this.http.post<CuponDTO>(`${this.api}/cupones`, cupon);
  }

  ventasDia(fecha: string) {
    const params = new HttpParams().set('fecha', fecha);
    return this.http.get<InformeVentasDTO>(`${this.api}/informes/ventas-dia`, { params });
  }

  productosTop(desde: string, hasta: string, limite = 10) {
    const params = new HttpParams()
      .set('desde', desde)
      .set('hasta', hasta)
      .set('limite', limite);
    return this.http.get<ProductoTopDTO[]>(`${this.api}/informes/productos-top`, { params });
  }
}
