import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { AppShellComponent } from './app-shell.component';

describe('AppShellComponent', () => {
  let fixture: ComponentFixture<AppShellComponent>;
  let authService: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    logout: ReturnType<typeof vi.fn>;
  };
  let router: Router;

  beforeEach(async () => {
    authService = {
      isAuthenticated: signal(true),
      logout: vi.fn().mockReturnValue(of(undefined)),
    };
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
  });

  it('offers the player app navigation and logs out from the shell', () => {
    const navigation = fixture.nativeElement.querySelector('nav');
    expect(navigation.textContent).toContain('Accueil');
    expect(navigation.textContent).toContain('Jeu du jour');
    expect(navigation.textContent).toContain('Historique');
    expect(navigation.textContent).toContain('Classement');

    const logoutButton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(logoutButton.textContent).toContain('Se déconnecter');
    logoutButton.click();

    expect(authService.logout).toHaveBeenCalledOnce();
    expect(authService.isAuthenticated()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });
});
