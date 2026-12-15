import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { HistoryService } from '../history.service';
import { UserGameDetail, UserGameDetailEntity } from '../history';
import { ElapsedTimePipe, FallbackPipe, GameDatePipe } from '../../shared/presentation.pipes';

type HistoryDetailState =
  | { kind: 'loading' }
  | { kind: 'loaded'; game: UserGameDetail }
  | { kind: 'error' }
  | { kind: 'not-found' };

@Component({
  selector: 'app-history-detail',
  imports: [RouterLink, ElapsedTimePipe, FallbackPipe, GameDatePipe],
  templateUrl: './history-detail.component.html',
  styleUrl: './history-detail.component.css',
})
export class HistoryDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly historyService = inject(HistoryService);
  private readonly retries = new Subject<void>();

  readonly state = toSignal(
    this.route.paramMap.pipe(
      switchMap((params) => {
        const idParam = params.get('id');
        const id = Number(idParam);
        if (!idParam || !Number.isSafeInteger(id) || id < 1) {
          return of<HistoryDetailState>({ kind: 'not-found' });
        }

        return this.retries.pipe(
          startWith(undefined),
          switchMap(() =>
            this.historyService.getById(id).pipe(
              map((game): HistoryDetailState => ({ kind: 'loaded', game })),
              catchError((error: unknown) =>
                of<HistoryDetailState>({
                  kind:
                    error instanceof HttpErrorResponse && error.status === 404
                      ? 'not-found'
                      : 'error',
                }),
              ),
              startWith<HistoryDetailState>({ kind: 'loading' }),
            ),
          ),
        );
      }),
    ),
    { initialValue: { kind: 'loading' } },
  );
  private readonly game = computed(() => {
    const state = this.state();
    return state.kind === 'loaded' ? state.game : null;
  });
  readonly chronology = computed(() => {
    const game = this.game();
    return game?.completedAt ? [...game.dailyGame.entities].sort(compareEntitiesByYear) : [];
  });
  readonly attemptCount = computed(
    () => this.game()?.entries.filter((entry) => entry.order === 1).length ?? 0,
  );

  loadGame(): void {
    this.retries.next();
  }
}

function compareEntitiesByYear(left: UserGameDetailEntity, right: UserGameDetailEntity): number {
  if (left.year === null) {
    return right.year === null ? left.title.localeCompare(right.title) : 1;
  }
  if (right.year === null) {
    return -1;
  }
  return left.year - right.year || left.title.localeCompare(right.title);
}
