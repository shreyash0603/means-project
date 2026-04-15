import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="auth-container">
      <div class="auth-card">
        <div class="auth-header">
          <div class="logo">🚨</div>
          <h1>MEANS</h1>
          <p>Create your emergency profile</p>
        </div>

        <div *ngIf="errorMessage" class="alert-error">{{ errorMessage }}</div>
        <div *ngIf="successMessage" class="alert-success">{{ successMessage }}</div>

        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="name">Full Name</label>
            <input id="name" type="text" formControlName="name"
              placeholder="John Doe" autocomplete="name"
              [class.invalid]="isInvalid('name')" />
            <span class="error-text" *ngIf="isInvalid('name')">
              Name must be at least 2 characters.
            </span>
          </div>

          <div class="form-group">
            <label for="email">Email Address</label>
            <input id="email" type="email" formControlName="email"
              placeholder="your@email.com" autocomplete="email"
              [class.invalid]="isInvalid('email')" />
            <span class="error-text" *ngIf="isInvalid('email')">Valid email is required.</span>
          </div>

          <div class="form-group">
            <label for="contact">Mobile Number</label>
            <input id="contact" type="tel" formControlName="contact"
              placeholder="10-digit mobile number" maxlength="10"
              [class.invalid]="isInvalid('contact')" />
            <span class="error-text" *ngIf="isInvalid('contact')">
              Enter a valid 10-digit mobile number.
            </span>
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <input id="password" type="password" formControlName="password"
              placeholder="Minimum 6 characters" autocomplete="new-password"
              [class.invalid]="isInvalid('password')" />
            <span class="error-text" *ngIf="isInvalid('password')">
              Password must be at least 6 characters.
            </span>
          </div>

          <div class="form-group">
            <label for="confirmPassword">Confirm Password</label>
            <input id="confirmPassword" type="password" formControlName="confirmPassword"
              placeholder="Re-enter password" autocomplete="new-password"
              [class.invalid]="isInvalid('confirmPassword') || passwordMismatch" />
            <span class="error-text" *ngIf="passwordMismatch">Passwords do not match.</span>
          </div>

          <div class="form-group">
            <label for="role">Register As</label>
            <select id="role" formControlName="role" [class.invalid]="isInvalid('role')">
              <option value="user">Patient / User</option>
              <option value="responder">Emergency Responder</option>
            </select>
          </div>

          <button type="submit" class="btn-primary" [disabled]="loading">
            <span *ngIf="loading">🔄 Creating account...</span>
            <span *ngIf="!loading">Create Account</span>
          </button>
        </form>

        <div class="auth-footer">
          <p>Already have an account? <a routerLink="/auth/login">Login here</a></p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-container { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 20px; }
    .auth-card { background: white; border-radius: 16px; padding: 40px; width: 100%; max-width: 440px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); }
    .auth-header { text-align: center; margin-bottom: 28px; }
    .logo { font-size: 2.5rem; margin-bottom: 8px; }
    .auth-header h1 { font-size: 1.8rem; color: #e94560; margin: 0 0 4px; }
    .auth-header p { color: #666; font-size: 0.85rem; margin: 0; }
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; font-weight: 600; color: #333; margin-bottom: 6px; font-size: 0.85rem; }
    .form-group input, .form-group select { width: 100%; padding: 11px 14px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: all 0.2s; box-sizing: border-box; background: white; }
    .form-group input:focus, .form-group select:focus { outline: none; border-color: #e94560; }
    .form-group input.invalid, .form-group select.invalid { border-color: #f44336; }
    .error-text { color: #f44336; font-size: 0.78rem; margin-top: 4px; display: block; }
    .btn-primary { width: 100%; padding: 13px; background: #e94560; color: white; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: background 0.2s; margin-top: 8px; }
    .btn-primary:hover:not(:disabled) { background: #c73652; }
    .btn-primary:disabled { background: #ccc; cursor: not-allowed; }
    .auth-footer { text-align: center; margin-top: 20px; color: #666; font-size: 0.9rem; }
    .auth-footer a { color: #e94560; text-decoration: none; font-weight: 600; }
    .alert-error { background: #fdecea; border: 1px solid #f44336; color: #c62828; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.9rem; }
    .alert-success { background: #e8f5e9; border: 1px solid #4caf50; color: #1b5e20; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.9rem; }
  `],
})
export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  loading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
      role: ['user', Validators.required],
    });

    if (this.authService.isLoggedIn) {
      this.router.navigate(['/dashboard']);
    }
  }

  isInvalid(field: string): boolean {
    const control = this.registerForm.get(field);
    return !!(control?.invalid && control?.touched);
  }

  get passwordMismatch(): boolean {
    const pw = this.registerForm.get('password')?.value;
    const cpw = this.registerForm.get('confirmPassword')?.value;
    const touched = this.registerForm.get('confirmPassword')?.touched;
    return !!(touched && pw && cpw && pw !== cpw);
  }

  onSubmit(): void {
    if (this.registerForm.invalid || this.passwordMismatch) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const { confirmPassword, ...payload } = this.registerForm.value;

    this.authService.register(payload).subscribe({
      next: (res) => {
        this.loading = false;
        this.successMessage = 'Account created! Redirecting...';
        setTimeout(() => {
          const role = res.data?.user.role;
          if (role === 'responder') this.router.navigate(['/responder/dashboard']);
          else this.router.navigate(['/dashboard']);
        }, 1200);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Registration failed. Please try again.';
      },
    });
  }
}
