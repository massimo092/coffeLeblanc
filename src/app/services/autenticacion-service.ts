import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Credenciales { email: string; password: string; }
export interface Registro { nombre: string; email: string; password: string; dni?: string; }
export interface Sesion {
  token: string;
  rol: 'CLIENTE' | 'BARISTA' | 'ADMIN';
  nombre: string;
  email?: string;
  version: 2;
}

interface AuthResponse {
  token?: unknown;
  accessToken?: unknown;
  jwt?: unknown;
  nombre?: unknown;
  name?: unknown;
  email?: unknown;
  rol?: unknown;
  rolAcceso?: unknown;
  role?: unknown;
  usuario?: unknown;
  user?: unknown;
  data?: unknown;
}

export class RegistroCreadoSinSesionError extends Error {
  constructor(readonly causa: unknown) {
    super('La cuenta se creó, pero no se pudo iniciar sesión automáticamente.');
    this.name = 'RegistroCreadoSinSesionError';
  }
}

@Injectable({ providedIn: 'root' })
export class AutenticacionService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/auth`;
  private estadoSesion = signal<Sesion | null>(this.leerSesionGuardada());
  sesionActual = this.estadoSesion.asReadonly();

  registro(datos: Registro): Observable<Sesion> {
    return this.http.post<AuthResponse>(`${this.url}/registro`, datos).pipe(
      switchMap(respuesta => {
        const sesion = this.normalizarSesion(respuesta, datos.email, datos.nombre);
        return sesion
          ? of(sesion).pipe(tap(valor => this.guardar(valor)))
          : this.login({ email: datos.email, password: datos.password }).pipe(
              catchError(error => throwError(() => new RegistroCreadoSinSesionError(error)))
            );
      })
    );
  }

  login(datos: Credenciales): Observable<Sesion> {
    return this.http.post<AuthResponse>(`${this.url}/login`, datos).pipe(
      map(respuesta => {
        const sesion = this.normalizarSesion(respuesta, datos.email, '');
        if (!sesion) throw new Error('El servidor no devolvió un token de acceso válido.');
        return sesion;
      }),
      tap(sesion => this.guardar(sesion))
    );
  }

  logout(): void {
    localStorage.removeItem('coffeestation_sesion');
    this.estadoSesion.set(null);
  }

  sesion(): Sesion | null {
    return this.estadoSesion();
  }

  token(): string | null { return this.sesion()?.token ?? null; }

  private guardar(sesion: Sesion): void {
    localStorage.setItem('coffeestation_sesion', JSON.stringify(sesion));
    this.estadoSesion.set(sesion);
  }

  private normalizarSesion(
    respuesta: AuthResponse,
    emailAlternativo: string,
    nombreAlternativo: string
  ): Sesion | null {
    const root = this.comoObjeto(respuesta);
    if (!root) return null;
    const data = this.comoObjeto(root['data']) ?? root;
    const usuario = this.comoObjeto(data['usuario'])
      ?? this.comoObjeto(data['user'])
      ?? data;
    const tokenValor = data['token'] ?? data['accessToken'] ?? data['jwt']
      ?? root['token'] ?? root['accessToken'] ?? root['jwt'];
    const token = typeof tokenValor === 'string'
      ? tokenValor.replace(/^Bearer\s+/i, '').trim()
      : '';
    if (!token) return null;

    const nombreValor = usuario['nombre'] ?? usuario['name'] ?? data['nombre'] ?? data['name'];
    const emailValor = usuario['email'] ?? data['email'];
    const rolValor = usuario['rolAcceso'] ?? usuario['rol'] ?? usuario['role']
      ?? data['rolAcceso'] ?? data['rol'] ?? data['role']
      ?? root['rolAcceso'] ?? root['rol'] ?? root['role'];
    const rolTexto = typeof rolValor === 'string' ? rolValor.replace(/^ROLE_/i, '').toUpperCase() : '';
    const rol: Sesion['rol'] = rolTexto === 'ADMIN' || rolTexto === 'BARISTA'
      ? rolTexto
      : 'CLIENTE';

    return {
      token,
      rol,
      nombre: typeof nombreValor === 'string' ? nombreValor : nombreAlternativo,
      email: typeof emailValor === 'string' ? emailValor : emailAlternativo,
      version: 2
    };
  }

  private comoObjeto(valor: unknown): AuthResponse | null {
    return valor !== null && typeof valor === 'object' && !Array.isArray(valor)
      ? valor as AuthResponse
      : null;
  }

  private leerSesionGuardada(): Sesion | null {
    const valor = localStorage.getItem('coffeestation_sesion');
    if (!valor) return null;

    try {
      const sesion = JSON.parse(valor) as Partial<Sesion>;
      if (sesion.version === 2 && sesion.token && sesion.rol) return sesion as Sesion;
      localStorage.removeItem('coffeestation_sesion');
      return null;
    } catch {
      localStorage.removeItem('coffeestation_sesion');
      return null;
    }
  }
}
