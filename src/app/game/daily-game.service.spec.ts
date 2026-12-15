import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../auth/auth-interceptor';
import { environment } from '../../environments/environment';
import { DailyGameService } from './daily-game.service';
import { UserGame } from './daily-game';

describe('DailyGameService', () => {
  let service: DailyGameService;
  let httpTestingController: HttpTestingController;

  const game: UserGame = {
    id: 42,
    startedAt: '2026-12-15T10:00:00',
    completedAt: null,
    score: null,
    dailyGame: {
      id: 7,
      creationDate: new Date().toLocaleDateString('sv-SE'),
      theme: { id: 3, name: 'Histoire' },
      dateType: 0,
      entities: [
        {
          id: 10,
          title: 'Un événement historique',
          description: 'Un événement à replacer dans le temps.',
          year: null,
          dateType: 0,
          theme: { id: 3, name: 'Histoire' },
        },
      ],
    },
    entries: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    service = TestBed.inject(DailyGameService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('creates the daily game with the authenticated request', () => {
    let result: UserGame | undefined;
    service.createDailyGame().subscribe((createdGame) => (result = createdGame));

    const request = httpTestingController.expectOne(`${environment.apiUrl}/user-games/daily`);
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    request.flush(game);

    expect(result).toEqual(game);
  });

  it('submits the complete entity order using the challenge entity ids unchanged', () => {
    const attempts = [10, 12, 11];
    service.submitAttempt(game.id, attempts).subscribe();

    const request = httpTestingController.expectOne(
      `${environment.apiUrl}/user-games/${game.id}/daily/attempts`,
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({ attempts: [10, 12, 11] });
    request.flush(game);
  });

  it('retrieves today’s game after the API reports it already exists', () => {
    let result: UserGame | undefined;
    service.openDailyGame().subscribe((openedGame) => (result = openedGame));

    httpTestingController
      .expectOne(`${environment.apiUrl}/user-games/daily`)
      .flush({ message: 'User game already exists.' }, { status: 409, statusText: 'Conflict' });

    const request = httpTestingController.expectOne(
      `${environment.apiUrl}/user-games?page=1&pageSize=50`,
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      items: [game],
      page: 1,
      pageSize: 50,
      totalCount: 1,
      totalPages: 1,
    });

    expect(result).toEqual(game);
  });

  it('selects today’s game when an older game appears first in history', () => {
    let result: UserGame | undefined;
    service.openDailyGame().subscribe((openedGame) => (result = openedGame));

    httpTestingController
      .expectOne(`${environment.apiUrl}/user-games/daily`)
      .flush({ message: 'User game already exists.' }, { status: 409, statusText: 'Conflict' });

    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=1&pageSize=50`).flush({
      items: [{ ...game, dailyGame: { ...game.dailyGame, creationDate: '2020-01-01' } }, game],
      page: 1,
      pageSize: 50,
      totalCount: 2,
      totalPages: 1,
    });

    expect(result).toEqual(game);
  });

  it('preserves the conflict when today’s game is missing from the history response', () => {
    let responseError: unknown;
    service.openDailyGame().subscribe({ error: (error: unknown) => (responseError = error) });

    httpTestingController
      .expectOne(`${environment.apiUrl}/user-games/daily`)
      .flush({ message: 'User game already exists.' }, { status: 409, statusText: 'Conflict' });
    httpTestingController.expectOne(`${environment.apiUrl}/user-games?page=1&pageSize=50`).flush({
      items: [{ ...game, dailyGame: { ...game.dailyGame, creationDate: '2020-01-01' } }],
      page: 1,
      pageSize: 50,
      totalCount: 1,
      totalPages: 1,
    });

    expect(responseError).toMatchObject({
      status: 409,
      statusText: 'Conflict',
      error: { message: 'User game already exists.' },
    });
  });
});
