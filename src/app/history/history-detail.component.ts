import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HistoryService } from './history.service';
import { UserGameDetail, UserGameDetailEntity } from './history';
import { formatDate, formatElapsedTime } from '../shared/formatters';

type HistoryDetailState = 'loading' | 'loaded' | 'error' | 'not-found';

@Component({
  selector: 'app-history-detail',
  imports: [RouterLink],
  templateUrl: './history-detail.component.html',
  styleUrl: './history-detail.component.css',
})
export class HistoryDetailComponent implements OnInit {
  readonly formatDate = formatDate;
  readonly state = signal<HistoryDetailState>('loading');
  readonly game = signal<UserGameDetail | null>(null);
  readonly chronology = computed(() => {
    const game = this.game();
    if (!game?.completedAt) {
      return [];
    }

    return [...game.dailyGame.entities].sort(compareEntitiesByYear);
  });
  readonly attemptCount = computed(
    () => this.game()?.entries.filter((entry) => entry.order === 1).length ?? 0,
  );
  readonly elapsedTime = computed(() => {
    const game = this.game();
    if (!game?.completedAt) {
      return '';
    }

    return formatElapsedTime(game.startedAt, game.completedAt);
  });

  private readonly route = inject(ActivatedRoute);
  private readonly historyService = inject(HistoryService);
  private readonly destroyRef = inject(DestroyRef);
  private gameId = 0;

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const idParam = params.get('id');
      const id = Number(idParam);
      if (!idParam || !Number.isSafeInteger(id) || id < 1) {
        this.state.set('not-found');
        return;
      }

      this.gameId = id;
      this.loadGame();
    });
  }

  loadGame(): void {
    this.state.set('loading');
    this.game.set(null);

    this.historyService.getById(this.gameId).subscribe({
      next: (game) => {
        this.game.set(game);
        this.state.set('loaded');
      },
      error: (error: unknown) => {
        this.state.set(
          error instanceof HttpErrorResponse && error.status === 404 ? 'not-found' : 'error',
        );
      },
    });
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
