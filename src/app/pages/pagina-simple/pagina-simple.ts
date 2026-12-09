import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';

@Component({
  standalone: true,
  imports: [CardModule, ButtonModule],
  template: `
    <main class="container py-5 mt-5">
      <nav aria-label="breadcrumb" class="mb-3"><a pButton text href="/carta">Carta</a><span class="mx-2">/</span><span>{{ titulo }}</span></nav>
      <p-card styleClass="border-0 shadow-sm p-4 p-lg-5">
        <h1 class="display-6">{{ titulo }}</h1>
        <p class="text-secondary">{{ texto }}</p>
      </p-card>
    </main>
  `,
  styles: [`main { min-height: 70vh; }`]
})
export class PaginaSimple {
  private route = inject(ActivatedRoute);
  titulo = String(this.route.snapshot.data['titulo'] ?? 'Coffee Station');
  texto = String(this.route.snapshot.data['texto'] ?? '');
}
