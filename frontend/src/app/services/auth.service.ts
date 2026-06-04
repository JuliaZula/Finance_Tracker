import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, timeout } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

const STORAGE_KEY = 'finance_tracker_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.apiUrl}/login`, { email, password }).pipe(
      timeout(8000),
      tap(user => this.setUser(user))
    );
  }

  register(name: string, email: string, password: string): Observable<string> {
    return this.http.post(`${this.apiUrl}/register`, { name, email, password }, { responseType: 'text' }).pipe(
      timeout(8000)
    );
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
  }

  isLoggedIn(): boolean {
    return this.getUser() !== null;
  }

  getUser(): AuthUser | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }

  getUserId(): number {
    return this.getUser()?.id ?? 1;
  }

  getInitials(): string {
    const name = this.getUser()?.name?.trim();
    return name ? name.charAt(0).toUpperCase() : '?';
  }

  private setUser(user: AuthUser): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  }
}
