import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { LeaderboardEntry } from '../leaderboard';
import { LeaderboardService } from '../leaderboard.service';
import { LeaderboardScorePipe } from '../../shared/presentation.pipes';

type LeaderboardState =
  { kind: 'loading' } | { kind: 'loaded'; entries: LeaderboardEntry[] } | { kind: 'error' };

@Component({
  selector: 'app-leaderboard',
  imports: [LeaderboardScorePipe],
  styleUrl: './leaderboard.component.css',
  templateUrl: './leaderboard.component.html',
})
export class LeaderboardComponent {
  private readonly leaderboardService = inject(LeaderboardService);
  private readonly retries = new Subject<void>();

  protected readonly state = toSignal(
    this.retries.pipe(
      startWith(undefined),
      switchMap(() =>
        this.leaderboardService.getLeaderboard().pipe(
          map((entries): LeaderboardState => ({ kind: 'loaded', entries })),
          catchError(() => of<LeaderboardState>({ kind: 'error' })),
          startWith<LeaderboardState>({ kind: 'loading' }),
        ),
      ),
    ),
    { initialValue: { kind: 'loading' } },
  );

  protected loadLeaderboard(): void {
    this.retries.next();
  }
}
