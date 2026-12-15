import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { take } from 'rxjs';
import { AuthService } from '../auth.service';
import { LoginFormModel } from './login';

@Component({
  imports: [FormField, FormRoot, RouterLink],
  selector: 'app-login',
  styleUrl: './login.component.css',
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  protected loginForm = form(
    signal<LoginFormModel>({
      email: '',
      password: '',
      rememberMe: false,
    }),
    (schemaPath) => {
      required(schemaPath.email);
      email(schemaPath.email);

      required(schemaPath.password);
    },
    {
      submission: {
        action: async (form) => {
          this.authService
            .login(form().value())
            .pipe(take(1))
            .subscribe({
              next: () => {
                this.authService.isAuthenticated.set(true);
                const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
                this.router.navigateByUrl(
                  returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/game',
                );
              },
            });
        },
      },
    },
  );
}
