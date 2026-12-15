import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-shell',
  templateUrl: './app-shell.component.html',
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
