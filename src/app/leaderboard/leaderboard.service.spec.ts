import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { LeaderboardService } from './leaderboard.service';

describe('LeaderboardService', () => {
  let service: LeaderboardService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [LeaderboardService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(LeaderboardService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('fetches the leaderboard entries from the public endpoint', () => {
    const entries = [{ rank: 1, username: 'Ada', totalScore: 120 }];
    let response: typeof entries | undefined;

    service.getLeaderboard().subscribe((result) => (response = result));

    const request = httpTestingController.expectOne(`${environment.apiUrl}/leaderboard`);
    expect(request.request.method).toBe('GET');
    request.flush(entries);

    expect(response).toEqual(entries);
  });
});
