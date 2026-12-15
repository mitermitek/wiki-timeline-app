import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { authInterceptor } from './auth/auth-interceptor';
import { routes } from './app.routes';
import { AppShellComponent } from './app-shell/app-shell.component';
import { environment } from '../environments/environment';

describe('home route', () => {
  let authService: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    logout: ReturnType<typeof vi.fn>;
  };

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
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('shows the landing page and public navigation to guests', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', AppShellComponent);

    const page = harness.routeNativeElement;
    expect(TestBed.inject(Router).url).toBe('/');
    expect(page?.querySelector('h1')?.textContent).toContain('Remettez l’histoire dans l’ordre');
    expect(page?.querySelector('nav a[href="/"]')?.getAttribute('aria-current')).toBe('page');
    expect(page?.querySelector('nav a[href="/leaderboard"]')).not.toBeNull();
    expect(page?.querySelector('main a[href="/game"]')).not.toBeNull();
    expect(page?.querySelector('main a[href="/leaderboard"]')).not.toBeNull();
    expect(page?.querySelector('main a[href="/auth/login"]')).not.toBeNull();
    expect(page?.querySelector('main a[href="/auth/register"]')).not.toBeNull();
  });

  it('shows the landing page without guest account links to signed-in players', async () => {
    authService.isAuthenticated.set(true);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', AppShellComponent);

    const page = harness.routeNativeElement;
    expect(page?.querySelector('main a[href="/game"]')).not.toBeNull();
    expect(page?.querySelector('main a[href="/auth/login"]')).toBeNull();
    expect(page?.querySelector('main a[href="/auth/register"]')).toBeNull();
  });

  it('sends a guest from the play button to login with a return URL', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', AppShellComponent);

    (
      harness.routeNativeElement?.querySelector('main a[href="/game"]') as HTMLAnchorElement
    ).click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/auth/login?returnUrl=%2Fgame');
  });

  it('opens the public leaderboard from the landing page for a guest', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', AppShellComponent);

    (
      harness.routeNativeElement?.querySelector('main a[href="/leaderboard"]') as HTMLAnchorElement
    ).click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/leaderboard');
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/leaderboard`).flush([]);
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain(
      'Le classement ne contient encore aucun joueur.',
    );
  });
});

describe('anonymous session initialization', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter(routes),
      ],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('keeps the visitor on the home page when the session check returns 401', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', AppShellComponent);
    TestBed.inject(AuthService)
      .me()
      .subscribe({ error: () => {} });
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${environment.apiUrl}/auth/me`).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Remettez l’histoire dans l’ordre',
    );
  });

  it('keeps the visitor on the leaderboard when the session check returns 401', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/leaderboard', AppShellComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${environment.apiUrl}/leaderboard`).flush([]);
    TestBed.inject(AuthService)
      .me()
      .subscribe({ error: () => {} });
    http.expectOne(`${environment.apiUrl}/auth/me`).flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/leaderboard');
  });

  it('still redirects and clears the session for other unauthorized requests', async () => {
    const auth = TestBed.inject(AuthService);
    auth.isAuthenticated.set(true);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/', AppShellComponent);
    TestBed.inject(HttpClient)
      .get('/private')
      .subscribe({ error: () => {} });
    TestBed.inject(HttpTestingController).expectOne('/private').flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
    await harness.fixture.whenStable();

    expect(auth.isAuthenticated()).toBe(false);
    expect(TestBed.inject(Router).url).toBe('/auth/login?returnUrl=%2F');
  });
});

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
    expect(
      harness.routeNativeElement?.querySelector('nav a[href="/"]')?.getAttribute('aria-current'),
    ).toBeNull();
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
