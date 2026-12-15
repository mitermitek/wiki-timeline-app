import { Component, inject, OnInit, signal } from '@angular/core';
import { LeaderboardEntry } from './leaderboard';
import { LeaderboardService } from './leaderboard.service';

@Component({
  selector: 'app-leaderboard',
  styleUrl: './leaderboard.component.css',
  templateUrl: './leaderboard.component.html',
})
export class LeaderboardComponent implements OnInit {
  private readonly leaderboardService = inject(LeaderboardService);

  protected readonly entries = signal<LeaderboardEntry[]>([]);
  protected readonly state = signal<'loading' | 'loaded' | 'error'>('loading');
  protected readonly formatScore = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

  ngOnInit(): void {
    this.loadLeaderboard();
  }

  protected loadLeaderboard(): void {
    this.state.set('loading');
    this.leaderboardService.getLeaderboard().subscribe({
      next: (entries) => {
        this.entries.set(entries);
        this.state.set('loaded');
      },
      error: () => this.state.set('error'),
    });
  }
}
