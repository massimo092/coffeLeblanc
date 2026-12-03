import { Routes } from '@angular/router';
import { Carta } from './pages/carta/carta';
import { Login } from './pages/login/login';
import { MisPedidos } from './pages/mis-pedidos/mis-pedidos';
import { Carrito } from './pages/carrito/carrito';
import { DetalleProducto } from './pages/detalle-producto/detalle-producto';
import { Barra } from './pages/barra/barra';
import { Administracion } from './pages/administracion/administracion';
import { Seguimiento } from './pages/seguimiento/seguimiento';
import { rolGuard } from './guards/rol.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'carta', pathMatch: 'full' },
  { path: 'carta', component: Carta },
  { path: 'login', component: Login },
  { path: 'registro', component: Login },
  { path: 'carrito', component: Carrito },
  { path: 'producto/:id', component: DetalleProducto },
  { path: 'pedidos', component: MisPedidos, canActivate: [rolGuard], data: { roles: ['CLIENTE'] } },
  { path: 'seguimiento', component: Seguimiento, canActivate: [rolGuard], data: { roles: ['CLIENTE'] } },
  { path: 'barra', component: Barra, canActivate: [rolGuard], data: { roles: ['BARISTA', 'ADMIN'] } },
  { path: 'administracion', component: Administracion, canActivate: [rolGuard], data: { roles: ['ADMIN'] } },
  { path: '**', redirectTo: 'carta' }
];
