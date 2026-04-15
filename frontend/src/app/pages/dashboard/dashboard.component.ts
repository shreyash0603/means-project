import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../core/services/alert.service';
import { User, EmergencyAlert } from '../../models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard-container">
      <!-- Welcome Banner -->
      <div class="welcome-banner">
        <div class="welcome-text">
          <h1>Welcome, {{ user?.name }} 👋</h1>
          <p>Your emergency profile is active. Stay safe.</p>
        </div>
        <div class="status-pill">
          <span class="dot active"></span> System Active
        </div>
      </div>

      <!-- Quick Action Cards -->
      <div class="quick-actions">
        <a routerLink="/alert/trigger" class="action-card sos">
          <div class="card-icon">🆘</div>
          <div class="card-label">Trigger Emergency</div>
          <div class="card-desc">Press in case of emergency</div>
        </a>
        <a routerLink="/profile/manage" class="action-card profile">
          <div class="card-icon">👤</div>
          <div class="card-label">Manage Profile</div>
          <div class="card-desc">Update your details</div>
        </a>
        <a routerLink="/profile/medical" class="action-card medical">
          <div class="card-icon">🩺</div>
          <div class="card-label">Medical Info</div>
          <div class="card-desc">Blood type, allergies, conditions</div>
        </a>
        <a routerLink="/alert/history" class="action-card history">
          <div class="card-icon">📋</div>
          <div class="card-label">Alert History</div>
          <div class="card-desc">View past emergency alerts</div>
        </a>
      </div>

      <!-- Recent Alerts Section -->
      <div class="section">
        <div class="section-header">
          <h2>Recent Alerts</h2>
          <a routerLink="/alert/history" class="view-all">View All →</a>
        </div>

        <div *ngIf="loadingAlerts" class="loading-state">
          <div class="spinner"></div>
          <p>Loading alerts...</p>
        </div>

        <div *ngIf="!loadingAlerts && recentAlerts.length === 0" class="empty-state">
          <div class="empty-icon">✅</div>
          <p>No emergency alerts triggered. Stay safe!</p>
        </div>

        <div *ngIf="!loadingAlerts && recentAlerts.length > 0" class="alerts-list">
          <div *ngFor="let alert of recentAlerts" class="alert-row">
            <div class="alert-left">
              <span class="alert-status-badge" [ngClass]="getStatusClass(alert.status)">
                {{ alert.status }}
              </span>
              <div class="alert-info">
                <strong>{{ alert.locationAddress || 'Location unavailable' }}</strong>
                <small>{{ alert.createdAt | date:'medium' }}</small>
              </div>
            </div>
            <div class="alert-right">
              <span *ngIf="alert.nearestHospital" class="hospital-tag">
                🏥 {{ alert.nearestHospital.name }} ({{ alert.nearestHospital.distanceKm }} km)
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Emergency Contacts Quick View -->
      <div class="section info-section">
        <h2>Emergency Hotlines</h2>
        <div class="hotlines">
          <div class="hotline-card">
            <span class="hotline-icon">🚑</span>
            <div>
              <strong>108</strong>
              <small>Ambulance Service</small>
            </div>
          </div>
          <div class="hotline-card">
            <span class="hotline-icon">🚨</span>
            <div>
              <strong>112</strong>
              <small>Emergency Response (ERSS)</small>
            </div>
          </div>
          <div class="hotline-card">
            <span class="hotline-icon">🏥</span>
            <div>
              <strong>MEANS Alert</strong>
              <small>Auto-notifies nearest hospital</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container { padding: 24px; max-width: 1100px; margin: 0 auto; }
    .welcome-banner { background: linear-gradient(135deg, #1a1a2e, #e94560); color: white; border-radius: 16px; padding: 28px 32px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 28px; }
    .welcome-banner h1 { margin: 0 0 6px; font-size: 1.6rem; }
    .welcome-banner p { margin: 0; opacity: 0.85; font-size: 0.95rem; }
    .status-pill { background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.3); border-radius: 20px; padding: 8px 16px; display: flex; align-items: center; gap: 8px; font-size: 0.85rem; white-space: nowrap; }
    .dot { width: 8px; height: 8px; border-radius: 50%; }
    .dot.active { background: #4caf50; box-shadow: 0 0 6px #4caf50; animation: pulse 2s infinite; }
    @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
    .quick-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 28px; }
    .action-card { background: white; border-radius: 12px; padding: 24px 20px; text-align: center; text-decoration: none; color: inherit; box-shadow: 0 2px 12px rgba(0,0,0,0.08); transition: all 0.2s; border: 2px solid transparent; }
    .action-card:hover { transform: translateY(-4px); box-shadow: 0 8px 24px rgba(0,0,0,0.12); }
    .action-card.sos { border-color: #e94560; background: linear-gradient(135deg, #fff5f7, #fff); }
    .action-card.sos:hover { background: #e94560; color: white; }
    .action-card.profile { border-color: #2196F3; }
    .action-card.profile:hover { background: #2196F3; color: white; }
    .action-card.medical { border-color: #4caf50; }
    .action-card.medical:hover { background: #4caf50; color: white; }
    .action-card.history { border-color: #ff9800; }
    .action-card.history:hover { background: #ff9800; color: white; }
    .card-icon { font-size: 2.2rem; margin-bottom: 10px; }
    .card-label { font-weight: 700; font-size: 1rem; margin-bottom: 4px; }
    .card-desc { font-size: 0.8rem; opacity: 0.7; }
    .section { background: white; border-radius: 12px; padding: 24px; margin-bottom: 20px; box-shadow: 0 2px 12px rgba(0,0,0,0.06); }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .section-header h2 { margin: 0; font-size: 1.1rem; color: #1a1a2e; }
    .view-all { color: #e94560; text-decoration: none; font-size: 0.9rem; font-weight: 600; }
    .loading-state, .empty-state { text-align: center; padding: 40px 20px; color: #999; }
    .empty-icon { font-size: 2.5rem; margin-bottom: 10px; }
    .spinner { width: 36px; height: 36px; border: 3px solid #f0f0f0; border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .alerts-list { display: flex; flex-direction: column; gap: 12px; }
    .alert-row { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-radius: 8px; background: #f9f9f9; border: 1px solid #eee; }
    .alert-left { display: flex; align-items: center; gap: 12px; }
    .alert-info strong { display: block; font-size: 0.9rem; color: #333; }
    .alert-info small { color: #999; font-size: 0.78rem; }
    .alert-status-badge { padding: 4px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 600; white-space: nowrap; }
    .status-active, .status-notified { background: #fff3e0; color: #e65100; }
    .status-resolved, .status-archived { background: #e8f5e9; color: #2e7d32; }
    .status-cancelled { background: #fce4ec; color: #c62828; }
    .status-acknowledged, .status-inprogress { background: #e3f2fd; color: #1565c0; }
    .hospital-tag { font-size: 0.8rem; color: #555; background: #f0f0f0; padding: 4px 8px; border-radius: 6px; }
    .info-section h2 { margin: 0 0 16px; font-size: 1.1rem; color: #1a1a2e; }
    .hotlines { display: flex; gap: 16px; flex-wrap: wrap; }
    .hotline-card { display: flex; align-items: center; gap: 12px; background: #f9f9f9; border-radius: 10px; padding: 16px 20px; flex: 1; min-width: 160px; }
    .hotline-icon { font-size: 1.8rem; }
    .hotline-card strong { display: block; font-size: 1.1rem; color: #1a1a2e; }
    .hotline-card small { color: #777; font-size: 0.78rem; }
  `],
})
export class DashboardComponent implements OnInit {
  user: User | null = null;
  recentAlerts: EmergencyAlert[] = [];
  loadingAlerts = true;

  constructor(private authService: AuthService, private alertService: AlertService) {}

  ngOnInit(): void {
    this.user = this.authService.currentUser;
    this.loadRecentAlerts();
  }

  loadRecentAlerts(): void {
    if (!this.user) return;
    this.alertService.getUserAlertHistory(this.user.id, 1, 5).subscribe({
      next: (res) => {
        this.recentAlerts = res.data || [];
        this.loadingAlerts = false;
      },
      error: () => { this.loadingAlerts = false; },
    });
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      Active: 'status-active', Notified: 'status-notified',
      Acknowledged: 'status-acknowledged', InProgress: 'status-inprogress',
      Resolved: 'status-resolved', Archived: 'status-archived',
      Cancelled: 'status-cancelled', Triggered: 'status-active',
    };
    return map[status] || 'status-active';
  }
}
