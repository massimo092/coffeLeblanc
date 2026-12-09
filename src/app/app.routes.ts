import { Routes } from '@angular/router';
import { rolGuard } from './guards/rol.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home/home').then(module => module.Home) },
  { path: 'carta', loadComponent: () => import('./pages/carta/carta').then(module => module.Carta) },
  { path: 'login', loadComponent: () => import('./pages/login/login').then(module => module.Login) },
  { path: 'registro', loadComponent: () => import('./pages/login/login').then(module => module.Login) },
  { path: 'carrito', loadComponent: () => import('./pages/carrito/carrito').then(module => module.Carrito) },
  { path: 'producto/:id', loadComponent: () => import('./pages/detalle-producto/detalle-producto').then(module => module.DetalleProducto) },
  { path: 'pedidos', loadComponent: () => import('./pages/mis-pedidos/mis-pedidos').then(module => module.MisPedidos), canActivate: [rolGuard], data: { roles: ['CLIENTE'] } },
  { path: 'seguimiento', loadComponent: () => import('./pages/seguimiento/seguimiento').then(module => module.Seguimiento), canActivate: [rolGuard], data: { roles: ['CLIENTE'] } },
  { path: 'barra', loadComponent: () => import('./pages/barra/barra').then(module => module.Barra), canActivate: [rolGuard], data: { roles: ['BARISTA', 'ADMIN'] } },
  { path: 'administracion/pedidos', loadComponent: () => import('./pages/gestion-pedidos/gestion-pedidos').then(module => module.GestionPedidos), canActivate: [rolGuard], data: { roles: ['ADMIN'] } },
  { path: 'administracion/productos/:id', loadComponent: () => import('./pages/editar-producto/editar-producto').then(module => module.EditarProducto), canActivate: [rolGuard], data: { roles: ['ADMIN'] } },
  { path: 'administracion', loadComponent: () => import('./pages/administracion/administracion').then(module => module.Administracion), canActivate: [rolGuard], data: { roles: ['ADMIN'] } },
  { path: '**', redirectTo: '' }
];
