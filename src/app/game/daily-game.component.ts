import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { DailyGameService } from './daily-game.service';
import { UserGame } from './daily-game';

type GamePageState =
  | { kind: 'loading' }
  | { kind: 'game'; game: UserGame }
  | { kind: 'unavailable' }
  | { kind: 'error'; message: string };

@Component({
  selector: 'app-daily-game',
  template: `
    <main class="mx-auto max-w-3xl px-4 py-8" aria-labelledby="daily-game-title">
      <h1 id="daily-game-title" class="text-2xl font-bold text-wiki-text">Le défi du jour</h1>
      @let pageState = state();
      @switch (pageState.kind) {
        @case ('loading') {
          <p class="mt-4 text-wiki-muted" role="status" aria-live="polite">Chargement du défi…</p>
        }
        @case ('unavailable') {
          <section class="mt-4 rounded border border-wiki-border bg-wiki-surface-muted p-4">
            <p>Aucun défi n’est publié pour aujourd’hui.</p>
            <button type="button" class="wiki-button mt-4" (click)="load()">Réessayer</button>
          </section>
        }
        @case ('error') {
          <section
            class="mt-4 rounded border border-red-800 bg-wiki-surface-muted p-4 text-red-900"
            role="alert"
          >
            <p>{{ pageState.message }}</p>
            <button type="button" class="wiki-button mt-4" (click)="load()">Réessayer</button>
          </section>
        }
        @case ('game') {
          <section class="mt-4">
            <h2 class="text-xl font-semibold text-wiki-text">
              {{ pageState.game.dailyGame.theme.name }}
            </h2>
            @if (pageState.game.completedAt) {
              <p class="mt-2 text-wiki-muted">
                Partie terminée · Score : {{ pageState.game.score ?? 0 }}
              </p>
            } @else {
              <p class="mt-2 text-wiki-muted">
                Ordonnez les événements du plus ancien au plus récent.
              </p>
            }
            <ol class="mt-4 space-y-3">
              @for (entity of pageState.game.dailyGame.entities; track entity.id) {
                <li class="rounded border border-wiki-border bg-wiki-surface p-4">
                  <h3 class="font-semibold text-wiki-text">{{ entity.title }}</h3>
                  @if (entity.description) {
                    <p class="mt-1 text-wiki-muted">{{ entity.description }}</p>
                  }
                  @if (pageState.game.completedAt && entity.year !== null) {
                    <p class="mt-2 font-medium text-wiki-text">{{ entity.year }}</p>
                  }
                </li>
              }
            </ol>
          </section>
        }
      }
    </main>
  `,
})
export class DailyGameComponent implements OnInit {
  private readonly dailyGameService = inject(DailyGameService);
  protected readonly state = signal<GamePageState>({ kind: 'loading' });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.state.set({ kind: 'loading' });
    this.dailyGameService.openDailyGame().subscribe({
      next: (game) => this.state.set({ kind: 'game', game }),
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.state.set({ kind: 'unavailable' });
          return;
        }

        this.state.set({
          kind: 'error',
          message:
            error instanceof HttpErrorResponse && error.status === 0
              ? 'Vérifiez votre connexion, puis réessayez.'
              : 'Le défi n’a pas pu être chargé. Veuillez réessayer.',
        });
      },
    });
  }
}
