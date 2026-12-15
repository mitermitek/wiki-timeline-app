import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { User } from './auth';
import { LoginRequest } from './login/login';
import { RegisterRequest } from './register/register';

export const SKIP_AUTH_REDIRECT = new HttpContextToken(() => false);

@Service()
export class AuthService {
  isAuthenticated = signal(false);

  private readonly httpClient = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  me(): Observable<User> {
    return this.httpClient.get<User>(`${this.apiUrl}/me`, {
      context: new HttpContext().set(SKIP_AUTH_REDIRECT, true),
    });
  }

  register(request: RegisterRequest): Observable<User> {
    return this.httpClient.post<User>(`${this.apiUrl}/register`, request);
  }

  login(request: LoginRequest): Observable<void> {
    return this.httpClient.post<never>(`${this.apiUrl}/login`, request);
  }

  logout(): Observable<void> {
    return this.httpClient.delete<never>(`${this.apiUrl}/logout`);
  }
}
