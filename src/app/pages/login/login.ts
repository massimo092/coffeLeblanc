import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AutenticacionService,
  Credenciales,
  Registro,
  RegistroCreadoSinSesionError
} from '../../services/autenticacion-service';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { PasswordModule } from 'primeng/password';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, ButtonModule, CardModule, InputTextModule, MessageModule, ProgressSpinnerModule, PasswordModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private auth = inject(AutenticacionService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  datos: Credenciales = { email: '', password: '' };
  registroDatos: Registro = { nombre: '', email: '', password: '', dni: '' };
  registro = false;
  error = signal('');
  cargando = signal(false);

  constructor() {
    this.registro = this.router.url.includes('registro');
  }

  entrar(): void {
    this.error.set('');
    this.cargando.set(true);
    this.auth.login(this.datos).subscribe({
      next: sesion => {
        this.cargando.set(false);
        this.router.navigateByUrl(this.destinoTrasAcceso(sesion.rol));
      },
      error: err => {
        this.cargando.set(false);
        this.error.set(err.status === 404
          ? 'Este backend todavía no implementa el endpoint de inicio de sesión.'
          : err.error?.message ?? 'No se pudo iniciar sesión.');
      }
    });
  }

  crearCuenta(): void {
    this.error.set('');
    if (this.registroDatos.password.trim().length < 8) {
      this.error.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    this.cargando.set(true);
    const datosRegistro = {
      ...this.registroDatos,
      dni: this.registroDatos.dni?.trim().toUpperCase() || undefined
    };
    this.auth.registro(datosRegistro).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigateByUrl(this.destinoTrasAcceso('CLIENTE'));
      },
      error: err => {
        this.cargando.set(false);
        this.error.set(err instanceof RegistroCreadoSinSesionError
          ? 'La cuenta se creó correctamente, pero no se pudo iniciar sesión automáticamente. Entra con tu correo y contraseña.'
          : this.mensajeErrorRegistro(err));
      }
    });
  }

  irARegistro(): void {
    this.error.set('');
    this.router.navigateByUrl('/registro');
  }

  irALogin(): void {
    this.error.set('');
    this.router.navigateByUrl('/login');
  }

  private mensajeErrorRegistro(error: HttpErrorResponse): string {
    if (error.status === 404) return 'Este backend todavía no implementa el endpoint de registro.';
    if (error.status === 0) {
      return 'No se pudo conectar con el backend. Comprueba que esté iniciado y vuelve a intentarlo.';
    }

    const body = error.error;
    const detalle = typeof body === 'string'
      ? body
      : body !== null && typeof body === 'object'
        ? this.textoError(body as Record<string, unknown>)
        : '';
    if (detalle && !detalle.includes('Validation failed')) return detalle;

    if (error.status === 409) {
      return 'Ya existe una cuenta con ese correo electrónico o DNI.';
    }
    if (error.status === 400) {
      return 'Los datos no son válidos. Comprueba el nombre, el correo, el DNI y que la contraseña tenga entre 8 y 72 caracteres.';
    }
    if (error.status >= 500) {
      return 'El backend no pudo completar el registro. Comprueba su conexión con la base de datos y revisa sus logs.';
    }
    return 'No se pudo completar el registro. Vuelve a intentarlo.';
  }

  private textoError(body: Record<string, unknown>): string {
    for (const campo of ['message', 'detail', 'title']) {
      const valor = body[campo];
      if (typeof valor === 'string' && valor.trim()) return valor;
    }
    return '';
  }

  private destinoTrasAcceso(rol: string): string {
    const solicitado = this.route.snapshot.queryParamMap.get('returnUrl');
    if (solicitado?.startsWith('/') && !solicitado.startsWith('//')) return solicitado;
    return rol === 'CLIENTE' ? '/carta' : '/barra';
  }
}
