import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { Navegacion } from '../../components/navegacion/navegacion';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, Navegacion, ButtonModule],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home {}
