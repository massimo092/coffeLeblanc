import { Component, input, output } from '@angular/core';
import { ProductoDTO } from '../../models/producto';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';

@Component({
  selector: 'app-tarjeta-producto',
  standalone: true,
  imports: [ButtonModule, CardModule],
  viewProviders: [],
  templateUrl: './tarjeta-producto.html',
  styleUrl: './tarjeta-producto.css'
})
export class TarjetaProducto {
  busted: boolean = true;

  /** Dato que recibe del padre. */
  producto = input.required<ProductoDTO>();

  /** Evento que emite al padre cuando se pulsa "Añadir". */
  anadir = output<ProductoDTO>();
}
