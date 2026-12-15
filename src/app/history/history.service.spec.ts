import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { HistoryService } from './history.service';

describe('HistoryService', () => {
  let service: HistoryService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HistoryService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('requests a typed history page with the API pagination parameters', () => {
    const response = {
      items: [
        {
          id: 21,
          startedAt: '2026-12-15T10:00:00Z',
          completedAt: '2026-12-15T10:04:00Z',
          score: 125,
          dailyGame: {
            id: 7,
            creationDate: '2026-12-15',
            theme: { id: 3, name: 'Histoire' },
          },
        },
      ],
      page: 2,
      pageSize: 10,
      totalCount: 15,
      totalPages: 2,
    };

    service.getPage(2, 10).subscribe((page) => {
      expect(page).toEqual(response);
    });

    const request = httpTestingController.expectOne(
      `${environment.apiUrl}/user-games?page=2&pageSize=10`,
    );
    expect(request.request.method).toBe('GET');
    request.flush(response);
  });

  it('requests a specific user game from the detail endpoint', () => {
    const response = {
      id: 21,
      startedAt: '2026-12-15T10:00:00Z',
      completedAt: '2026-12-15T10:04:00Z',
      score: 125,
      dailyGame: {
        id: 7,
        creationDate: '2026-12-15',
        theme: { id: 3, name: 'Histoire' },
        dateType: 0,
        entities: [],
      },
      entries: [],
    };

    service.getById(21).subscribe((game) => {
      expect(game).toEqual(response);
    });

    const request = httpTestingController.expectOne(`${environment.apiUrl}/user-games/21`);
    expect(request.request.method).toBe('GET');
    request.flush(response);
  });
});
