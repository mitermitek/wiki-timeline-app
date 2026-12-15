import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../environments/environment';
import { routes } from '../app.routes';
import { LeaderboardComponent } from './leaderboard.component';

describe('LeaderboardComponent', () => {
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });

    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('lets a visitor open the public route and view leaderboard entries', async () => {
    const harness = await RouterTestingHarness.create();
    const component = await harness.navigateByUrl('/leaderboard', LeaderboardComponent);

    expect(component).toBeTruthy();
    expect(harness.routeNativeElement?.textContent).toContain('Chargement du classement');

    httpTestingController.expectOne(`${environment.apiUrl}/leaderboard`).flush([
      { rank: 1, username: 'Ada', totalScore: 120 },
      { rank: 2, username: 'Linus', totalScore: 95 },
    ]);
    harness.detectChanges();

    const page = harness.routeNativeElement;
    expect(page?.querySelector('table[aria-label="Classement général"]')).toBeTruthy();
    expect(page?.textContent).toContain('Rang');
    expect(page?.textContent).toContain('Nom d’utilisateur');
    expect(page?.textContent).toContain('Score total');
    expect(page?.textContent).toContain('Ada');
    expect(page?.textContent).toContain('120');
    expect(page?.textContent).toContain('Linus');
    expect(page?.textContent).toContain('95');
  });

  it('shows an explicit empty state', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/leaderboard', LeaderboardComponent);

    httpTestingController.expectOne(`${environment.apiUrl}/leaderboard`).flush([]);
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain(
      'Le classement ne contient encore aucun joueur.',
    );
  });

  it('shows an error and lets the visitor retry', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/leaderboard', LeaderboardComponent);

    httpTestingController
      .expectOne(`${environment.apiUrl}/leaderboard`)
      .flush('Unavailable', { status: 500, statusText: 'Server Error' });
    harness.detectChanges();

    const page = harness.routeNativeElement;
    expect(page?.textContent).toContain('Impossible de charger le classement.');

    page?.querySelector<HTMLButtonElement>('button')?.click();
    harness.detectChanges();
    httpTestingController.expectOne(`${environment.apiUrl}/leaderboard`).flush([]);
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain(
      'Le classement ne contient encore aucun joueur.',
    );
  });
});
