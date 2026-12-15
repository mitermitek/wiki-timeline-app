import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { HistoryService } from './history.service';
import { PaginationResponse, UserGameHistoryItem } from './history';

@Component({
  selector: 'app-history',
  imports: [RouterLink],
  templateUrl: './history.component.html',
  styleUrl: './history.component.css',
})
export class HistoryComponent implements OnInit {
  readonly pageData = signal<PaginationResponse<UserGameHistoryItem> | null>(null);
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly currentPage = signal(1);

  private readonly historyService = inject(HistoryService);
  private readonly pageSize = 20;

  ngOnInit(): void {
    this.loadPage(1);
  }

  loadPage(page: number): void {
    this.currentPage.set(page);
    this.loading.set(true);
    this.error.set(false);

    this.historyService
      .getPage(page, this.pageSize)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => this.pageData.set(response),
        error: () => {
          this.pageData.set(null);
          this.error.set(true);
        },
      });
  }

  formatDate(date: string): string {
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year}`;
  }
}
