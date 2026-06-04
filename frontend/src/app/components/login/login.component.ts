import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { finalize, switchMap } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {

  mode: 'login' | 'register' = 'login';
  loading = false;
  errorMessage = '';

  name = '';
  email = '';
  password = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }
  }

  switchMode(mode: 'login' | 'register'): void {
    this.mode = mode;
    this.errorMessage = '';
  }

  submit(): void {
    this.errorMessage = '';

    if (!this.email.trim() || !this.password.trim()) {
      this.errorMessage = 'Email and password are required';
      return;
    }

    if (this.mode === 'register' && !this.name.trim()) {
      this.errorMessage = 'Name is required';
      return;
    }

    this.loading = true;

    if (this.mode === 'login') {
      this.authService.login(this.email.trim(), this.password).pipe(
        finalize(() => {
          this.loading = false;
        })
      ).subscribe({
        next: () => {
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.errorMessage = this.getErrorMessage(err);
        }
      });
      return;
    }

    this.authService.register(this.name.trim(), this.email.trim(), this.password).pipe(
      switchMap((message) => {
        if (!message.includes('successfully')) {
          this.errorMessage = message;
          return EMPTY;
        }

        return this.authService.login(this.email.trim(), this.password);
      }),
      finalize(() => {
        this.loading = false;
      })
    ).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.errorMessage = this.getErrorMessage(err) || 'Registration failed. Please try again.';
      }
    });
  }

  private getErrorMessage(err: { status?: number; error?: { message?: string } | string }): string {
    if ('name' in err && err.name === 'TimeoutError') {
      return 'The server took too long to respond. Check that the backend can connect to the database.';
    }

    if (err.status === 0) {
      return 'Cannot reach the server. Start the Spring Boot backend on port 8080, then try again.';
    }

    if (typeof err.error === 'string' && err.error.trim()) {
      return err.error;
    }

    if (err.error && typeof err.error === 'object' && err.error.message) {
      return err.error.message;
    }

    if (err.status === 401) {
      return 'Invalid email or password';
    }

    return 'Something went wrong. Please try again.';
  }
}
