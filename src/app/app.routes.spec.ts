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

    const navigationSucceeded = await TestBed.inject(Router).navigateByUrl('/history');

    expect(navigationSucceeded).toBe(false);
  });
});
