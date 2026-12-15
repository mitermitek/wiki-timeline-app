import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../environments/environment';
import { routes } from '../../app.routes';

describe('leaderboard route content', () => {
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
    await harness.navigateByUrl('/leaderboard');

    expect(harness.routeNativeElement?.textContent).toContain('Chargement du classement');

    httpTestingController.expectOne(`${environment.apiUrl}/leaderboard`).flush([
      { rank: 1, username: 'Ada', totalScore: 1234 },
      { rank: 2, username: 'Linus', totalScore: 95 },
    ]);
    harness.detectChanges();

    const page = harness.routeNativeElement;
    expect(page?.querySelector('table[aria-label="Classement général"]')).toBeTruthy();
    expect(page?.textContent).toContain('Rang');
    expect(page?.textContent).toContain('Nom d’utilisateur');
    expect(page?.textContent).toContain('Score total');
    expect(page?.textContent).toContain('Ada');
    expect(page?.textContent).toContain(new Intl.NumberFormat('fr-FR').format(1234));
    expect(page?.textContent).toContain('Linus');
    expect(page?.textContent).toContain('95');
  });

  it('shows an explicit empty state', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/leaderboard');

    httpTestingController.expectOne(`${environment.apiUrl}/leaderboard`).flush([]);
    harness.detectChanges();

    expect(harness.routeNativeElement?.textContent).toContain(
      'Le classement ne contient encore aucun joueur.',
    );
  });

  it('shows an error and lets the visitor retry', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/leaderboard');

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
