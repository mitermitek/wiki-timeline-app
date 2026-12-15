import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { catchError, map, Observable, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { UserGame, UserGamesPage } from './daily-game';

@Service()
export class DailyGameService {
  private readonly httpClient = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/user-games`;

  createDailyGame(): Observable<UserGame> {
    return this.httpClient.post<UserGame>(`${this.apiUrl}/daily`, null);
  }

  submitAttempt(userGameId: number, attempts: number[]): Observable<UserGame> {
    return this.httpClient.post<UserGame>(`${this.apiUrl}/${userGameId}/daily/attempts`, {
      attempts,
    });
  }

  getUserGames(page = 1, pageSize = 50): Observable<UserGamesPage> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.httpClient.get<UserGamesPage>(this.apiUrl, { params });
  }

  openDailyGame(): Observable<UserGame> {
    return this.createDailyGame().pipe(
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse) || error.status !== 409) {
          return throwError(() => error);
        }

        return this.getUserGames().pipe(
          map((games) => {
            const today = new Date().toLocaleDateString('sv-SE');
            const existingGame = games.items.find((game) => game.dailyGame.creationDate === today);

            if (!existingGame) {
              throw error;
            }

            return existingGame;
          }),
        );
      }),
    );
  }
}
