import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { LeaderboardEntry } from './leaderboard';

@Service()
export class LeaderboardService {
  private readonly httpClient = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/leaderboard`;

  getLeaderboard(): Observable<LeaderboardEntry[]> {
    return this.httpClient.get<LeaderboardEntry[]>(this.apiUrl);
  }
}
