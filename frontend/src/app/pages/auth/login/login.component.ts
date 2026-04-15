import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <div class="logo">🚨</div>
          <h1>MEANS</h1>
          <p>Medical Emergency Alert & Notification System</p>
        </div>

        <div *ngIf="sessionExpired" class="alert-warning">
          ⚠️ Your session expired. Please log in again.
        </div>

        <div *ngIf="errorMessage" class="alert-error">{{ errorMessage }}</div>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="email">Email Address</label>
            <input
              id="email" type="email" formControlName="email"
              placeholder="your@email.com" autocomplete="email"
              [class.invalid]="isInvalid('email')"
            />
            <span class="error-text" *ngIf="isInvalid('email')">Valid email is required.</span>
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <input
              id="password" type="password" formControlName="password"
              placeholder="Enter your password" autocomplete="current-password"
              [class.invalid]="isInvalid('password')"
            />
            <span class="error-text" *ngIf="isInvalid('password')">Password is required.</span>
          </div>

          <button type="submit" class="btn-primary" [disabled]="loading">
            <span *ngIf="loading">🔄 Logging in...</span>
            <span *ngIf="!loading">Login</span>
          </button>
        </form>

        <div class="auth-footer">
          <p>Don't have an account? <a routerLink="/auth/register">Register here</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-container { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 20px; }
    .auth-card { background: white; border-radius: 16px; padding: 40px; width: 100%; max-width: 420px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); }
    .auth-header { text-align: center; margin-bottom: 32px; }
    .logo { font-size: 3rem; margin-bottom: 8px; }
    .auth-header h1 { font-size: 2rem; color: #e94560; margin: 0 0 4px; }
    .auth-header p { color: #666; font-size: 0.85rem; margin: 0; }
    .form-group { margin-bottom: 20px; }
    .form-group label { display: block; font-weight: 600; color: #333; margin-bottom: 6px; font-size: 0.9rem; }
    .form-group input { width: 100%; padding: 12px 14px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 1rem; transition: all 0.2s; box-sizing: border-box; }
    .form-group input:focus { outline: none; border-color: #e94560; }
    .form-group input.invalid { border-color: #f44336; }
    .error-text { color: #f44336; font-size: 0.8rem; margin-top: 4px; display: block; }
    .btn-primary { width: 100%; padding: 14px; background: #e94560; color: white; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: background 0.2s; margin-top: 8px; }
    .btn-primary:hover:not(:disabled) { background: #c73652; }
    .btn-primary:disabled { background: #ccc; cursor: not-allowed; }
    .auth-footer { text-align: center; margin-top: 24px; color: #666; font-size: 0.9rem; }
    .auth-footer a { color: #e94560; text-decoration: none; font-weight: 600; }
    .alert-warning { background: #fff3cd; border: 1px solid #ffc107; color: #856404; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.9rem; }
    .alert-error { background: #fdecea; border: 1px solid #f44336; color: #c62828; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.9rem; }
  `],
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  loading = false;
  errorMessage = '';
  sessionExpired = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });

    this.sessionExpired = this.route.snapshot.queryParams['sessionExpired'] === 'true';

    // If already logged in redirect to dashboard
    if (this.authService.isLoggedIn) {
      this.router.navigate(['/dashboard']);
    }
  }

  isInvalid(field: string): boolean {
    const control = this.loginForm.get(field);
    return !!(control?.invalid && control?.touched);
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.authService.login(this.loginForm.value).subscribe({
      next: (res) => {
        this.loading = false;
        const role = res.data?.user.role;
        if (role === 'admin') this.router.navigate(['/admin/dashboard']);
        else if (role === 'responder') this.router.navigate(['/responder/dashboard']);
        else this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Login failed. Please check your credentials.';
      },
    });
  }
}
