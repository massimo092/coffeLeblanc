import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  viewProviders: [],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  busted: boolean = true;
}
