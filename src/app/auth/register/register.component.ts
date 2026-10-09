import { Component, inject, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  maxLength,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { take } from 'rxjs';
import { AuthService } from '../auth.service';
import { RegisterFormModel } from './register';

@Component({
  imports: [FormField, FormRoot, RouterLink],
  selector: 'app-register',
  styleUrl: './register.component.css',
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  protected registerForm = form(
    signal<RegisterFormModel>({
      username: '',
      email: '',
      password: '',
      passwordConfirmation: '',
    }),
    (schemaPath) => {
      required(schemaPath.username);
      minLength(schemaPath.username, 3);
      maxLength(schemaPath.username, 20);

      required(schemaPath.email);
      email(schemaPath.email);

      required(schemaPath.password);
      minLength(schemaPath.password, 8);

      required(schemaPath.passwordConfirmation);
      validate(schemaPath.passwordConfirmation, ({ value, valueOf }) => {
        const confirmPassword = value();
        const password = valueOf(schemaPath.password);

        if (confirmPassword !== password) {
          return {
            kind: 'passwordMismatch',
            message: 'Passwords do not match',
          };
        }

        return null;
      });
    },
    {
      submission: {
        action: async (form) => {
          this.authService
            .register(form().value())
            .pipe(take(1))
            .subscribe({
              next: () => {
                this.router.navigate(['/auth/login']);
              },
            });
        },
      },
    },
  );
}
