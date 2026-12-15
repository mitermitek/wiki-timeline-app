import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DailyGameService } from './daily-game.service';
import { GameEntity, UserGame } from './daily-game';
import { GameTimelineComponent } from './game-timeline.component';
import { formatElapsedTime } from '../shared/formatters';

const MAX_ATTEMPTS = 5;

type GamePageState =
  | { kind: 'loading' }
  | { kind: 'game'; game: UserGame }
  | { kind: 'unavailable' }
  | { kind: 'error'; message: string };

type GameOutcome = 'success' | 'exhausted';

@Component({
  selector: 'app-daily-game',
  imports: [GameTimelineComponent],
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
              <section class="mt-4" aria-labelledby="daily-game-result-title">
                <h3 id="daily-game-result-title" class="font-semibold text-wiki-text">
                  Résultat final
                </h3>
                <p class="mt-2 text-wiki-muted" role="status" aria-live="polite">
                  @switch (terminalOutcome()) {
                    @case ('success') {
                      Réponse correcte · Défi réussi
                    }
                    @case ('exhausted') {
                      Tentatives épuisées
                    }
                    @default {
                      L’API ne permet pas de déterminer si cette partie s’est terminée par une
                      réussite ou par l’épuisement des tentatives.
                    }
                  }
                </p>
                <dl class="mt-2 grid gap-2 text-wiki-text sm:grid-cols-3">
                  <div>
                    <dt class="text-wiki-muted">Score</dt>
                    <dd>{{ pageState.game.score ?? '—' }}</dd>
                  </div>
                  <div>
                    <dt class="text-wiki-muted">Tentatives</dt>
                    <dd>{{ attemptsUsed() ?? '—' }} / {{ maxAttempts }}</dd>
                  </div>
                  <div>
                    <dt class="text-wiki-muted">Temps écoulé</dt>
                    <dd>{{ elapsedTime() }}</dd>
                  </div>
                </dl>
              </section>
            } @else {
              <p class="mt-2 text-wiki-muted" id="reorder-instructions">
                Ordonnez les événements du plus ancien au plus récent. Utilisez les boutons de
                déplacement ou les flèches du clavier.
              </p>
            }
            @if ((attemptsUsed() ?? 0) > 0 && !pageState.game.completedAt) {
              <p class="mt-2 text-wiki-muted" aria-live="polite">
                Réponse incorrecte · Tentatives restantes : {{ attemptsRemaining() }}
              </p>
            }
            @if (isSubmitting()) {
              <p class="mt-2 text-wiki-muted" role="status" aria-live="polite">
                Envoi de votre réponse…
              </p>
            }
            @if (submissionError(); as errorMessage) {
              <p class="mt-2 text-red-900" role="alert">{{ errorMessage }}</p>
            }
            <app-game-timeline
              [entities]="pageState.game.dailyGame.entities"
              [(order)]="orderedEntityIds"
              [canReorder]="canReorder()"
              [showYears]="!!pageState.game.completedAt"
              [submitting]="isSubmitting()"
              (orderChange)="submissionError.set(null)"
            />
            @if (!pageState.game.completedAt) {
              <button
                type="button"
                class="wiki-button mt-4"
                [disabled]="isSubmitting()"
                aria-label="Valider mon ordre"
                (click)="submitAttempt()"
              >
                Valider mon ordre
              </button>
            }
          </section>
        }
      }
    </main>
  `,
})
export class DailyGameComponent implements OnInit {
  private readonly dailyGameService = inject(DailyGameService);
  protected readonly state = signal<GamePageState>({ kind: 'loading' });
  protected readonly isSubmitting = signal(false);
  protected readonly submissionError = signal<string | null>(null);
  protected readonly terminalOutcome = signal<GameOutcome | null>(null);
  protected readonly orderedEntityIds = signal<number[]>([]);
  protected readonly maxAttempts = MAX_ATTEMPTS;
  private readonly game = computed(() => {
    const currentState = this.state();
    return currentState.kind === 'game' ? currentState.game : null;
  });
  protected readonly elapsedTime = computed(() => {
    const game = this.game();
    if (!game?.completedAt) {
      return '—';
    }

    return formatElapsedTime(game.startedAt, game.completedAt);
  });
  protected readonly attemptsUsed = computed(() => {
    const game = this.game();
    const attempts = game?.entries.filter((entry) => entry.order === 1).length ?? 0;
    return game?.completedAt && attempts === 0 ? null : attempts;
  });
  protected readonly attemptsRemaining = computed(() =>
    Math.max(0, MAX_ATTEMPTS - (this.attemptsUsed() ?? 0)),
  );
  protected readonly canReorder = computed(
    () => !!this.game() && !this.game()?.completedAt && !this.isSubmitting(),
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.state.set({ kind: 'loading' });
    this.submissionError.set(null);
    this.terminalOutcome.set(null);
    this.dailyGameService.openDailyGame().subscribe({
      next: (game) => {
        this.orderedEntityIds.set(
          game.dailyGame.entities.map((entity) => entity.id).sort((left, right) => left - right),
        );
        this.state.set({ kind: 'game', game });
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.state.set({ kind: 'unavailable' });
          return;
        }

        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.state.set({
            kind: 'error',
            message: 'Le défi du jour existe déjà, mais il n’a pas pu être retrouvé.',
          });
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

  protected submitAttempt(): void {
    const game = this.game();
    if (
      !game ||
      !this.canReorder() ||
      this.orderedEntityIds().length !== game.dailyGame.entities.length
    ) {
      return;
    }

    this.isSubmitting.set(true);
    this.submissionError.set(null);
    const submittedEntityIds = [...this.orderedEntityIds()];
    this.dailyGameService.submitAttempt(game.id, submittedEntityIds).subscribe({
      next: (updatedGame) => {
        this.state.set({ kind: 'game', game: updatedGame });
        const isChronological = updatedGame.completedAt
          ? isChronologicalSubmission(submittedEntityIds, updatedGame.dailyGame.entities)
          : null;
        this.terminalOutcome.set(
          isChronological === null ? null : isChronological ? 'success' : 'exhausted',
        );
        this.isSubmitting.set(false);
        this.submissionError.set(null);
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.submissionError.set(
          error instanceof HttpErrorResponse && error.status === 0
            ? 'Vérifiez votre connexion, puis réessayez. Votre ordre est conservé.'
            : 'Votre réponse n’a pas pu être envoyée. Votre ordre est conservé ; réessayez.',
        );
      },
    });
  }
}

function isChronologicalSubmission(
  submittedEntityIds: number[],
  revealedEntities: GameEntity[],
): boolean | null {
  const entitiesById = new Map(revealedEntities.map((entity) => [entity.id, entity]));
  const submittedYears = submittedEntityIds.map((id) => entitiesById.get(id)?.year);
  if (submittedYears.some((year) => year === undefined)) {
    return null;
  }

  const sortedYears = [...submittedYears].sort(compareYears);
  return submittedYears.every((year, index) => year === sortedYears[index]);
}

function compareYears(left: number | null | undefined, right: number | null | undefined): number {
  if (left == null) {
    return right == null ? 0 : -1;
  }
  if (right == null) {
    return 1;
  }
  return left - right;
}
