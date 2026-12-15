import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-shell',
  template: `
    <header class="border-b border-wiki-border bg-wiki-surface-muted">
      <nav
        aria-label="Navigation principale"
        class="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3"
      >
        <a routerLink="/game" class="wiki-link font-semibold">Jeu du jour</a>
        <a routerLink="/history" class="wiki-link">Historique</a>
        <a routerLink="/leaderboard" class="wiki-link">Classement</a>
        @if (authService.isAuthenticated()) {
          <button type="button" class="wiki-button ml-auto" (click)="logout()">
            Se déconnecter
          </button>
        }
      </nav>
    </header>
    @if (logoutError()) {
      <p class="mx-auto max-w-5xl px-4 pt-3 text-red-800" role="alert">{{ logoutError() }}</p>
    }
    <router-outlet />
  `,
})
export class AppShellComponent {
  protected readonly authService = inject(AuthService);
  protected readonly logoutError = signal('');

  private readonly router = inject(Router);

  logout(): void {
    this.logoutError.set('');
    this.authService.logout().subscribe({
      next: () => {
        this.authService.isAuthenticated.set(false);
        void this.router.navigate(['/auth/login']);
      },
      error: () => this.logoutError.set('La déconnexion a échoué. Veuillez réessayer.'),
    });
  }
}
