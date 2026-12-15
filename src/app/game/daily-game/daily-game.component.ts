import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { DailyGameService } from '../daily-game.service';
import { GameEntity, UserGame } from '../daily-game';
import { GameTimelineComponent } from '../game-timeline/game-timeline.component';
import { ElapsedTimePipe, FallbackPipe } from '../../shared/presentation.pipes';

const MAX_ATTEMPTS = 5;

type GamePageState =
  | { kind: 'loading' }
  | { kind: 'game'; game: UserGame }
  | { kind: 'unavailable' }
  | { kind: 'error'; message: string };

type GameOutcome = 'success' | 'exhausted';

@Component({
  selector: 'app-daily-game',
  imports: [GameTimelineComponent, ElapsedTimePipe, FallbackPipe],
  templateUrl: './daily-game.component.html',
})
export class DailyGameComponent {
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
  protected readonly attemptsUsed = computed(() => {
    const game = this.game();
    const attempts = game?.entries.filter((entry) => entry.order === 1).length ?? 0;
    return game?.completedAt && attempts === 0 ? null : attempts;
  });
  protected readonly attemptsRemaining = computed(() =>
    Math.max(0, MAX_ATTEMPTS - (this.attemptsUsed() ?? 0)),
  );
  protected readonly hasAttempts = computed(() => (this.attemptsUsed() ?? 0) > 0);
  protected readonly canReorder = computed(
    () => !!this.game() && !this.game()?.completedAt && !this.isSubmitting(),
  );

  constructor() {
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
