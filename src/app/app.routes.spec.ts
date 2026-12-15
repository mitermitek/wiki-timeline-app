import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { routes } from './app.routes';
import { AppShellComponent } from './app-shell/app-shell.component';
import { environment } from '../environments/environment';

describe('history route', () => {
  it('blocks unauthenticated visitors', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter(routes)],
    });
    TestBed.inject(AuthService).isAuthenticated.set(false);

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/history');

    expect(router.url).toBe('/auth/login?returnUrl=%2Fhistory');
  });

  it('blocks unauthenticated visitors from a past game detail', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter(routes)],
    });
    TestBed.inject(AuthService).isAuthenticated.set(false);

    const router = TestBed.inject(Router);
    await router.navigateByUrl('/history/21');

    expect(router.url).toBe('/auth/login?returnUrl=%2Fhistory%2F21');
  });
});

describe('leaderboard route shell', () => {
  let authService: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    logout: ReturnType<typeof vi.fn>;
  };
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    authService = {
      isAuthenticated: signal(false),
      logout: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        { provide: AuthService, useValue: authService },
      ],
    });
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('lets a guest view the public leaderboard inside the route shell', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/leaderboard', AppShellComponent);

    expect(TestBed.inject(Router).url).toBe('/leaderboard');
    expect(harness.routeNativeElement?.querySelectorAll('nav')).toHaveLength(1);
    expect(harness.routeNativeElement?.querySelector('nav')?.textContent).toContain('Classement');
    expect(harness.routeNativeElement?.querySelector('button')).toBeNull();

    httpTestingController.expectOne(`${environment.apiUrl}/leaderboard`).flush([]);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(
      'Le classement ne contient encore aucun joueur.',
    );
  });

  it('shows the signed-in navigation and logout control on the public leaderboard', async () => {
    authService.isAuthenticated.set(true);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/leaderboard', AppShellComponent);

    const shell = harness.routeNativeElement;
    const navigation = shell?.querySelector('nav');
    expect(navigation?.textContent).toContain('Jeu du jour');
    expect(navigation?.textContent).toContain('Historique');
    expect(navigation?.textContent).toContain('Classement');
    expect(shell?.querySelectorAll('nav')).toHaveLength(1);

    httpTestingController.expectOne(`${environment.apiUrl}/leaderboard`).flush([]);
    harness.detectChanges();

    (shell?.querySelector('button') as HTMLButtonElement).click();
    expect(authService.logout).toHaveBeenCalledOnce();
    expect(authService.isAuthenticated()).toBe(false);
  });
});
