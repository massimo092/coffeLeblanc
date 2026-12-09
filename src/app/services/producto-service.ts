import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PaginaDTO, ProductoDTO } from '../models/producto';

@Injectable({ providedIn: 'root' })
export class ProductoService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/productos`;

  /** GET /productos: devuelve la página Spring con filtros de búsqueda. */
  listar(filtros: { categoriaId?: number; buscar?: string; page?: number; size?: number } = {}): Observable<PaginaDTO<ProductoDTO>> {
    return this.http.get<PaginaDTO<ProductoDTO>>(this.url, { params: {
      page: filtros.page ?? 0,
      size: filtros.size ?? 100,
      ...(filtros.categoriaId !== undefined ? { categoriaId: filtros.categoriaId } : {}),
      ...(filtros.buscar ? { buscar: filtros.buscar } : {})
    } });
  }

  /** GET /productos/{id} */
  obtener(id: number): Observable<ProductoDTO> {
    return this.http.get<ProductoDTO>(`${this.url}/${id}`);
  }

  /** POST /productos */
  crear(producto: Partial<ProductoDTO>): Observable<ProductoDTO> {
    return this.http.post<ProductoDTO>(this.url, producto);
  }

  /** PUT /productos/{id} */
  actualizar(id: number, producto: Partial<ProductoDTO>): Observable<ProductoDTO> {
    return this.http.put<ProductoDTO>(`${this.url}/${id}`, producto);
  }

  /** PATCH /productos/{id}/activo: baja lógica del producto. */
  borrar(id: number): Observable<{ id: number; activo: boolean }> {
    return this.http.patch<{ id: number; activo: boolean }>(`${this.url}/${id}/activo`, { activo: false });
  }
}
