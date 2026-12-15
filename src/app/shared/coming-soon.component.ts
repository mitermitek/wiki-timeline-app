import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-coming-soon',
  template: `
    <main class="mx-auto max-w-3xl px-4 py-8" aria-labelledby="page-title">
      <h1 id="page-title" class="text-2xl font-bold text-wiki-text">{{ title }}</h1>
      <p class="mt-3 text-wiki-muted">Cette page sera bientôt disponible.</p>
    </main>
  `,
})
export class ComingSoonComponent {
  protected readonly title = inject(ActivatedRoute).snapshot.data['title'] as string;
}
