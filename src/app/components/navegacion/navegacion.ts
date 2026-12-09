import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { BadgeModule } from 'primeng/badge';
import { MenuModule } from 'primeng/menu';
import { MenubarModule } from 'primeng/menubar';
import { AutenticacionService } from '../../services/autenticacion-service';
import { CarritoService } from '../../services/carrito-service';

@Component({
  selector: 'app-navegacion',
  standalone: true,
  imports: [RouterLink, ButtonModule, BadgeModule, MenuModule, MenubarModule],
  templateUrl: './navegacion.html',
  styleUrl: './navegacion.css'
})
export class Navegacion {
  auth = inject(AutenticacionService);
  carrito = inject(CarritoService);
  private router = inject(Router);

  enlaces = computed<MenuItem[]>(() => {
    const rol = this.auth.sesionActual()?.rol;
    const items: MenuItem[] = [
      { label: 'Inicio', routerLink: '/' },
      { label: 'Carta', routerLink: '/carta' }
    ];
    if (rol === 'CLIENTE') {
      items.push(
        { label: 'Mis pedidos', routerLink: '/pedidos' },
        { label: 'Seguimiento', routerLink: '/seguimiento' }
      );
    }
    if (rol === 'BARISTA' || rol === 'ADMIN') {
      items.push({ label: 'Barra', routerLink: '/barra' });
    }
    if (rol === 'ADMIN') {
      items.push(
        { label: 'Gestión de pedidos', routerLink: '/administracion/pedidos' },
        { label: 'Administración', routerLink: '/administracion' }
      );
    }
    return items;
  });

  readonly cuentaItems: MenuItem[] = [{
    label: 'Cerrar sesión',
    icon: 'bi bi-box-arrow-right',
    command: () => this.cerrarSesion()
  }];

  cerrarSesion(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/carta');
  }
}
