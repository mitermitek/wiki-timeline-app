import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from './auth/auth.service';
import { routes } from './app.routes';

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
