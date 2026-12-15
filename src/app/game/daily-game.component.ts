import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DailyGameService } from './daily-game.service';
import { GameEntity, UserGame } from './daily-game';

const MAX_ATTEMPTS = 5;

type GamePageState =
  | { kind: 'loading' }
  | { kind: 'game'; game: UserGame }
  | { kind: 'unavailable' }
  | { kind: 'error'; message: string };

type GameOutcome = 'success' | 'exhausted';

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
                      Partie terminée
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
                    <dd>{{ attemptsUsed() }} / {{ maxAttempts }}</dd>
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
            @if (attemptsUsed() > 0 && !pageState.game.completedAt) {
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
            <ol class="mt-4 space-y-3">
              @for (entity of orderedEntities(); track entity.id; let index = $index) {
                <li
                  class="rounded border border-wiki-border bg-wiki-surface p-4"
                  [attr.draggable]="canReorder()"
                  [attr.aria-describedby]="canReorder() ? 'reorder-instructions' : null"
                  [attr.aria-keyshortcuts]="canReorder() ? 'ArrowUp ArrowDown' : null"
                  [attr.tabindex]="canReorder() ? 0 : null"
                  (keydown)="onEntityKeydown($event, entity.id)"
                  (dragstart)="onDragStart($event, entity.id)"
                  (dragover)="onDragOver($event)"
                  (drop)="onDrop($event, entity.id)"
                  (dragend)="draggedEntityId.set(null)"
                >
                  <h3 class="font-semibold text-wiki-text">{{ entity.title }}</h3>
                  @if (entity.description) {
                    <p class="mt-1 text-wiki-muted">{{ entity.description }}</p>
                  }
                  @if (pageState.game.completedAt) {
                    <p class="mt-2 font-medium text-wiki-text">
                      {{ entity.year ?? 'Année inconnue' }}
                    </p>
                  }
                  @if (canReorder()) {
                    <div class="mt-3 flex gap-2">
                      <button
                        type="button"
                        class="wiki-button min-h-11 min-w-11"
                        [disabled]="index === 0 || isSubmitting()"
                        [attr.aria-label]="'Monter ' + entity.title"
                        (click)="moveEntity(entity.id, -1)"
                      >
                        Monter
                      </button>
                      <button
                        type="button"
                        class="wiki-button min-h-11 min-w-11"
                        [disabled]="index === orderedEntities().length - 1 || isSubmitting()"
                        [attr.aria-label]="'Descendre ' + entity.title"
                        (click)="moveEntity(entity.id, 1)"
                      >
                        Descendre
                      </button>
                    </div>
                  }
                </li>
              }
            </ol>
            <p class="sr-only" aria-live="polite">{{ reorderAnnouncement() }}</p>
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
  protected readonly draggedEntityId = signal<number | null>(null);
  protected readonly reorderAnnouncement = signal('');
  protected readonly terminalOutcome = signal<GameOutcome | null>(null);
  private readonly orderedEntityIds = signal<number[]>([]);
  protected readonly maxAttempts = MAX_ATTEMPTS;
  private readonly game = computed(() => {
    const currentState = this.state();
    return currentState.kind === 'game' ? currentState.game : null;
  });
  protected readonly orderedEntities = computed(() => {
    const game = this.game();
    const entities = game?.dailyGame.entities ?? [];
    if (game?.completedAt) {
      return [...entities].sort(compareEntitiesByYear);
    }

    const entitiesById = new Map(entities.map((entity) => [entity.id, entity]));
    return this.orderedEntityIds()
      .map((id) => entitiesById.get(id))
      .filter((entity): entity is GameEntity => entity !== undefined);
  });
  protected readonly elapsedTime = computed(() => {
    const game = this.game();
    if (!game?.completedAt) {
      return '—';
    }

    const elapsedSeconds = Math.max(
      0,
      Math.floor((Date.parse(game.completedAt) - Date.parse(game.startedAt)) / 1000),
    );
    if (!Number.isFinite(elapsedSeconds)) {
      return '—';
    }
    return `${Math.floor(elapsedSeconds / 60)} min ${elapsedSeconds % 60} s`;
  });
  protected readonly attemptsUsed = computed(
    () => this.game()?.entries.filter((entry) => entry.order === 1).length ?? 0,
  );
  protected readonly attemptsRemaining = computed(() =>
    Math.max(0, MAX_ATTEMPTS - this.attemptsUsed()),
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

  protected moveEntity(entityId: number, offset: number): void {
    if (!this.canReorder()) {
      return;
    }

    this.reorderEntity(entityId, this.orderedEntityIds().indexOf(entityId) + offset);
  }

  protected onEntityKeydown(event: KeyboardEvent, entityId: number): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return;
    }

    event.preventDefault();
    this.moveEntity(entityId, event.key === 'ArrowUp' ? -1 : 1);
  }

  protected onDragStart(event: DragEvent, entityId: number): void {
    if (!this.canReorder()) {
      event.preventDefault();
      return;
    }

    this.draggedEntityId.set(entityId);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(entityId));
    }
  }

  protected onDragOver(event: DragEvent): void {
    if (this.canReorder()) {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'move';
      }
    }
  }

  protected onDrop(event: DragEvent, targetEntityId: number): void {
    event.preventDefault();
    if (!this.canReorder()) {
      this.draggedEntityId.set(null);
      return;
    }

    const sourceEntityId = this.draggedEntityId();
    if (sourceEntityId !== null && sourceEntityId !== targetEntityId) {
      this.reorderEntity(sourceEntityId, this.orderedEntityIds().indexOf(targetEntityId));
    }
    this.draggedEntityId.set(null);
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

  private reorderEntity(entityId: number, targetIndex: number): void {
    const ids = this.orderedEntityIds();
    const sourceIndex = ids.indexOf(entityId);
    if (
      sourceIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= ids.length ||
      sourceIndex === targetIndex
    ) {
      return;
    }

    const reorderedIds = [...ids];
    reorderedIds.splice(sourceIndex, 1);
    reorderedIds.splice(targetIndex, 0, entityId);
    this.orderedEntityIds.set(reorderedIds);
    this.submissionError.set(null);
    this.reorderAnnouncement.set(
      `${this.game()?.dailyGame.entities.find((entity) => entity.id === entityId)?.title} déplacé à la position ${targetIndex + 1} sur ${ids.length}.`,
    );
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

function compareEntitiesByYear(left: GameEntity, right: GameEntity): number {
  return compareYears(left.year, right.year);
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
