import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, Subject, switchMap } from 'rxjs';
import { HistoryService } from '../history.service';
import { PaginationResponse, UserGameHistoryItem } from '../history';
import { FallbackPipe, GameDatePipe } from '../../shared/presentation.pipes';

type HistoryPageState =
  | { kind: 'loading' }
  | { kind: 'error'; page: number }
  | { kind: 'loaded'; data: PaginationResponse<UserGameHistoryItem> };

@Component({
  selector: 'app-history',
  imports: [RouterLink, FallbackPipe, GameDatePipe],
  templateUrl: './history.component.html',
  styleUrl: './history.component.css',
})
export class HistoryComponent {
  private readonly historyService = inject(HistoryService);
  private readonly pageRequests = new Subject<number>();
  private readonly pageSize = 20;

  readonly state = toSignal(
    this.pageRequests.pipe(
      startWith(1),
      switchMap((page) =>
        this.historyService.getPage(page, this.pageSize).pipe(
          map((data): HistoryPageState => ({ kind: 'loaded', data })),
          catchError(() => of<HistoryPageState>({ kind: 'error', page })),
          startWith<HistoryPageState>({ kind: 'loading' }),
        ),
      ),
    ),
    { initialValue: { kind: 'loading' } },
  );

  loadPage(page: number): void {
    this.pageRequests.next(page);
  }
}
