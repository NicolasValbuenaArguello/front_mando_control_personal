import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-feature-placeholder',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="fp-shell">
      <div class="fp-card">
        <span class="fp-badge">Modulo pendiente</span>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
        <div class="fp-meta">
          <span>Ruta: {{ currentPath }}</span>
          <span>Estado: En preparacion</span>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .fp-shell {
      min-height: calc(100vh - 110px);
      padding: 24px;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: center;
      background:
        radial-gradient(circle at top left, rgba(156, 0, 0, 0.12), transparent 28%),
        linear-gradient(140deg, #fffefe 0%, #fff5f5 50%, #ffecec 100%);
    }

    .fp-card {
      width: min(720px, 100%);
      border: 1px solid rgba(156, 0, 0, 0.18);
      border-radius: 18px;
      padding: 28px;
      background: rgba(255, 255, 255, 0.94);
      box-shadow: 0 16px 42px rgba(95, 0, 0, 0.12);
    }

    .fp-badge {
      display: inline-block;
      padding: 6px 10px;
      border-radius: 999px;
      background: rgba(156, 0, 0, 0.1);
      color: #7d0000;
      font-size: 0.76rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    h1 {
      margin: 16px 0 10px;
      color: #5f0000;
      font-size: 2rem;
      line-height: 1.1;
    }

    p {
      margin: 0;
      color: #6b1515;
      font-size: 1rem;
      line-height: 1.5;
    }

    .fp-meta {
      margin-top: 18px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .fp-meta span {
      padding: 8px 10px;
      border-radius: 10px;
      background: rgba(255, 240, 240, 0.9);
      color: #7d0000;
      font-size: 0.82rem;
      font-weight: 700;
    }
  `]
})
export class FeaturePlaceholderComponent {
  private readonly route = inject(ActivatedRoute);

  get title(): string {
    return this.route.snapshot.data['title'] ?? 'Modulo en preparacion';
  }

  get description(): string {
    return this.route.snapshot.data['description'] ?? 'Esta pantalla aun no ha sido programada.';
  }

  get currentPath(): string {
    return this.route.snapshot.routeConfig?.path ?? '';
  }
}