import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { User } from './models';

@Component({
  selector: 'app-root',
  template: `
    <div class="means-app">
      <!-- Navbar shown only when logged in -->
      <nav class="navbar" *ngIf="currentUser">
        <div class="navbar-brand">
          <span class="brand-icon">🚨</span>
          <strong>MEANS</strong>
          <small>Medical Emergency Alert System</small>
        </div>
        <div class="navbar-links">
          <ng-container *ngIf="currentUser.role === 'user'">
            <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
            <a routerLink="/alert/trigger" routerLinkActive="active" class="sos-link">🆘 SOS</a>
            <a routerLink="/alert/history" routerLinkActive="active">History</a>
            <a routerLink="/profile/manage" routerLinkActive="active">Profile</a>
            <a routerLink="/profile/medical" routerLinkActive="active">Medical Info</a>
          </ng-container>
          <ng-container *ngIf="currentUser.role === 'admin'">
            <a routerLink="/admin/dashboard" routerLinkActive="active">Admin Dashboard</a>
            <a routerLink="/admin/hospitals" routerLinkActive="active">Hospitals</a>
          </ng-container>
          <ng-container *ngIf="currentUser.role === 'responder'">
            <a routerLink="/responder/dashboard" routerLinkActive="active">Responder Dashboard</a>
          </ng-container>
          <div class="navbar-user">
            <span class="user-name">{{ currentUser.name }}</span>
            <span class="user-role badge">{{ currentUser.role }}</span>
            <button class="btn-logout" (click)="logout()">Logout</button>
          </div>
        </div>
      </nav>

      <!-- Main content area -->
      <main class="main-content" [class.with-navbar]="currentUser">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .means-app { min-height: 100vh; background: #f0f4f8; font-family: 'Segoe UI', sans-serif; }
    .navbar {
      display: flex; justify-content: space-between; align-items: center;
      background: #1a1a2e; color: white; padding: 0 24px;
      height: 60px; position: sticky; top: 0; z-index: 100;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    }
    .navbar-brand { display: flex; align-items: center; gap: 10px; }
    .navbar-brand strong { font-size: 1.2rem; color: #e94560; }
    .navbar-brand small { font-size: 0.7rem; color: #aaa; }
    .brand-icon { font-size: 1.4rem; }
    .navbar-links { display: flex; align-items: center; gap: 16px; }
    .navbar-links a {
      color: #ccc; text-decoration: none; padding: 6px 12px;
      border-radius: 4px; font-size: 0.9rem; transition: all 0.2s;
    }
    .navbar-links a:hover, .navbar-links a.active { color: white; background: rgba(255,255,255,0.1); }
    .sos-link { background: #e94560 !important; color: white !important; font-weight: bold; }
    .sos-link:hover { background: #c73652 !important; }
    .navbar-user { display: flex; align-items: center; gap: 10px; margin-left: 16px; border-left: 1px solid #444; padding-left: 16px; }
    .user-name { font-size: 0.9rem; color: #ddd; }
    .badge { background: #e94560; color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; text-transform: uppercase; }
    .btn-logout { background: transparent; border: 1px solid #555; color: #aaa; padding: 4px 12px; border-radius: 4px; cursor: pointer; font-size: 0.85rem; transition: all 0.2s; }
    .btn-logout:hover { border-color: #e94560; color: #e94560; }
    .main-content { padding: 0; }
    .main-content.with-navbar { min-height: calc(100vh - 60px); }
  `],
})
export class AppComponent implements OnInit {
  currentUser: User | null = null;

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user) => {
      this.currentUser = user;
      // Auto-redirect after login based on role
      if (user && this.router.url === '/') {
        this.redirectByRole(user.role);
      }
    });
  }

  redirectByRole(role: string): void {
    if (role === 'admin') this.router.navigate(['/admin/dashboard']);
    else if (role === 'responder') this.router.navigate(['/responder/dashboard']);
    else this.router.navigate(['/dashboard']);
  }

  logout(): void {
    this.authService.logout();
  }
}
