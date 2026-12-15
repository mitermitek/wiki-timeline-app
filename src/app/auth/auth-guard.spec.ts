import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { authGuard } from './auth-guard';
import { AuthService } from './auth.service';

describe('authGuard', () => {
  const executeGuard: CanActivateFn = (route, state) =>
    TestBed.runInInjectionContext(() => authGuard(route, state));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])],
    });
  });

  it('redirects unauthenticated players to login with the requested route', () => {
    const router = TestBed.inject(Router);
    const result = executeGuard(
      {} as ActivatedRouteSnapshot,
      { url: '/game?date=today' } as RouterStateSnapshot,
    ) as UrlTree;

    expect(router.serializeUrl(result)).toBe('/auth/login?returnUrl=%2Fgame%3Fdate%3Dtoday');
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
  });
});
