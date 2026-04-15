import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../models';

@Component({
  selector: 'app-manage-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="profile-container">
      <div class="page-header">
        <div>
          <h1>Manage Profile</h1>
          <p>Keep your contact details up to date for accurate emergency response.</p>
        </div>
        <a routerLink="/profile/medical" class="btn-secondary">🩺 Medical Info →</a>
      </div>

      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div><p>Loading profile...</p>
      </div>

      <div *ngIf="!loading" class="form-card">
        <div class="user-avatar">
          <div class="avatar-circle">{{ getInitials() }}</div>
          <div class="avatar-info">
            <strong>{{ user?.name }}</strong>
            <span class="role-badge">{{ user?.role | titlecase }}</span>
          </div>
        </div>

        <div *ngIf="successMessage" class="alert-success">✅ {{ successMessage }}</div>
        <div *ngIf="errorMessage" class="alert-error">⚠️ {{ errorMessage }}</div>

        <form [formGroup]="profileForm" (ngSubmit)="onSubmit()">
          <div class="form-section">
            <h3>Personal Information</h3>

            <div class="form-row">
              <div class="form-group">
                <label>Full Name</label>
                <input type="text" formControlName="name" placeholder="Your full name"
                  [class.invalid]="isInvalid('name')" />
                <span class="error-text" *ngIf="isInvalid('name')">Name is required (min 2 chars).</span>
              </div>
              <div class="form-group">
                <label>Mobile Number</label>
                <input type="tel" formControlName="contact" placeholder="10-digit number" maxlength="10"
                  [class.invalid]="isInvalid('contact')" />
                <span class="error-text" *ngIf="isInvalid('contact')">Enter valid 10-digit number.</span>
              </div>
            </div>

            <div class="form-group">
              <label>Email Address</label>
              <input type="email" [value]="user?.email || ''" disabled class="disabled-input" />
              <small class="hint">Email cannot be changed after registration.</small>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-ghost" (click)="resetForm()">Reset</button>
            <button type="submit" class="btn-primary" [disabled]="saving || profileForm.invalid">
              <span *ngIf="saving">🔄 Saving...</span>
              <span *ngIf="!saving">Save Changes</span>
            </button>
          </div>
        </form>
      </div>

      <!-- Account Info Card -->
      <div *ngIf="user && !loading" class="info-card">
        <h3>Account Information</h3>
        <div class="info-row"><label>User ID</label><span class="mono">{{ user.id }}</span></div>
        <div class="info-row"><label>Role</label><span>{{ user.role | titlecase }}</span></div>
        <div class="info-row"><label>Account Status</label>
          <span [class]="user.isActive ? 'status-active' : 'status-inactive'">
            {{ user.isActive ? '✅ Active' : '❌ Inactive' }}
          </span>
        </div>
        <div class="info-row" *ngIf="user.lastLogin">
          <label>Last Login</label><span>{{ user.lastLogin | date:'medium' }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-container { max-width: 760px; margin: 0 auto; padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-header h1 { margin: 0 0 4px; font-size: 1.6rem; color: #1a1a2e; }
    .page-header p { margin: 0; color: #777; font-size: 0.9rem; }
    .btn-secondary { padding: 10px 18px; border: 2px solid #e94560; color: #e94560; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 0.9rem; white-space: nowrap; }
    .loading-state { text-align: center; padding: 60px; color: #999; }
    .spinner { width: 36px; height: 36px; border: 3px solid #f0f0f0; border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .form-card, .info-card { background: white; border-radius: 12px; padding: 28px; box-shadow: 0 2px 12px rgba(0,0,0,0.07); margin-bottom: 20px; }
    .user-avatar { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #f0f0f0; }
    .avatar-circle { width: 60px; height: 60px; border-radius: 50%; background: linear-gradient(135deg, #e94560, #1a1a2e); color: white; display: flex; align-items: center; justify-content: center; font-size: 1.4rem; font-weight: 700; flex-shrink: 0; }
    .avatar-info strong { display: block; font-size: 1.1rem; color: #1a1a2e; }
    .role-badge { background: #e94560; color: white; padding: 2px 10px; border-radius: 10px; font-size: 0.75rem; font-weight: 600; }
    .form-section h3 { font-size: 1rem; color: #1a1a2e; margin: 0 0 16px; font-weight: 700; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; font-weight: 600; color: #333; margin-bottom: 6px; font-size: 0.85rem; }
    .form-group input { width: 100%; padding: 11px 14px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.95rem; transition: border 0.2s; box-sizing: border-box; }
    .form-group input:focus { outline: none; border-color: #e94560; }
    .form-group input.invalid { border-color: #f44336; }
    .form-group input.disabled-input { background: #f9f9f9; color: #aaa; cursor: not-allowed; }
    .hint { font-size: 0.78rem; color: #aaa; margin-top: 4px; display: block; }
    .error-text { color: #f44336; font-size: 0.78rem; margin-top: 4px; display: block; }
    .form-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; padding-top: 20px; border-top: 1px solid #f0f0f0; }
    .btn-ghost { padding: 10px 20px; background: transparent; border: 2px solid #ddd; border-radius: 8px; cursor: pointer; font-size: 0.9rem; color: #555; }
    .btn-primary { padding: 10px 24px; background: #e94560; color: white; border: none; border-radius: 8px; font-size: 0.95rem; font-weight: 600; cursor: pointer; }
    .btn-primary:disabled { background: #ccc; cursor: not-allowed; }
    .alert-success { background: #e8f5e9; border: 1px solid #4caf50; color: #2e7d32; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.9rem; }
    .alert-error { background: #fdecea; border: 1px solid #f44336; color: #c62828; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.9rem; }
    .info-card h3 { margin: 0 0 16px; font-size: 1rem; color: #1a1a2e; }
    .info-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-size: 0.9rem; }
    .info-row:last-child { border: none; }
    .info-row label { color: #888; font-weight: 500; }
    .info-row span { color: #333; font-weight: 600; }
    .mono { font-family: monospace; font-size: 0.8rem; color: #666; }
    .status-active { color: #2e7d32; }
    .status-inactive { color: #c62828; }
    @media (max-width: 600px) { .form-row { grid-template-columns: 1fr; } }
  `],
})
export class ManageProfileComponent implements OnInit {
  profileForm!: FormGroup;
  user: User | null = null;
  loading = true;
  saving = false;
  successMessage = '';
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.user = this.authService.currentUser;
    this.profileForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    });
    if (this.user) {
      this.userService.getUserById(this.user.id).subscribe({
        next: (res) => {
          this.user = res.data?.user || this.user;
          this.profileForm.patchValue({ name: this.user?.name, contact: this.user?.contact });
          this.loading = false;
        },
        error: () => { this.loading = false; },
      });
    }
  }

  getInitials(): string {
    return this.user?.name?.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2) || 'U';
  }

  isInvalid(field: string): boolean {
    const c = this.profileForm.get(field);
    return !!(c?.invalid && c?.touched);
  }

  resetForm(): void {
    this.profileForm.patchValue({ name: this.user?.name, contact: this.user?.contact });
  }

  onSubmit(): void {
    if (this.profileForm.invalid || !this.user) { this.profileForm.markAllAsTouched(); return; }
    this.saving = true;
    this.successMessage = '';
    this.errorMessage = '';
    this.userService.updateUser(this.user.id, this.profileForm.value).subscribe({
      next: (res) => {
        this.saving = false;
        this.user = res.data?.user || this.user;
        this.successMessage = 'Profile updated successfully!';
        setTimeout(() => (this.successMessage = ''), 3000);
      },
      error: (err) => {
        this.saving = false;
        this.errorMessage = err.error?.message || 'Failed to update profile.';
      },
    });
  }
}
