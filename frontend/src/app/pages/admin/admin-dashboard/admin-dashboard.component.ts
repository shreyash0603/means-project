import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/hospital.service';
import { AlertService } from '../../../core/services/alert.service';
import { DashboardStats, EmergencyAlert } from '../../../models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="admin-container">
      <div class="page-header">
        <div>
          <h1>⚙️ Admin Dashboard</h1>
          <p>MEANS System — Overview and Management</p>
        </div>
        <a routerLink="/admin/hospitals" class="btn-primary">🏥 Manage Hospitals</a>
      </div>

      <!-- Stats Grid -->
      <div *ngIf="stats" class="stats-grid">
        <div class="stat-card users">
          <div class="stat-icon">👥</div>
          <div class="stat-value">{{ stats.totalUsers }}</div>
          <div class="stat-label">Registered Users</div>
        </div>
        <div class="stat-card alerts">
          <div class="stat-icon">🚨</div>
          <div class="stat-value">{{ stats.totalAlerts }}</div>
          <div class="stat-label">Total Alerts</div>
        </div>
        <div class="stat-card active">
          <div class="stat-icon">⚡</div>
          <div class="stat-value">{{ stats.activeAlerts }}</div>
          <div class="stat-label">Active Alerts</div>
        </div>
        <div class="stat-card responders">
          <div class="stat-icon">🏥</div>
          <div class="stat-value">{{ stats.totalResponders }}</div>
          <div class="stat-label">Verified Responders</div>
        </div>
        <div class="stat-card resolved">
          <div class="stat-icon">✅</div>
          <div class="stat-value">{{ stats.resolvedAlerts }}</div>
          <div class="stat-label">Resolved Alerts</div>
        </div>
        <div class="stat-card rate">
          <div class="stat-icon">📊</div>
          <div class="stat-value">{{ stats.resolutionRate }}%</div>
          <div class="stat-label">Resolution Rate</div>
        </div>
      </div>

      <!-- Recent Alerts -->
      <div class="section">
        <div class="section-header">
          <h2>Recent Emergency Alerts</h2>
          <div class="filter-tabs">
            <button *ngFor="let f of statusFilters" class="filter-tab"
              [class.active]="activeFilter === f.value"
              (click)="filterAlerts(f.value)">
              {{ f.label }}
            </button>
          </div>
        </div>

        <div *ngIf="loadingAlerts" class="loading-state">
          <div class="spinner"></div><p>Loading alerts...</p>
        </div>

        <div *ngIf="!loadingAlerts && recentAlerts.length === 0" class="empty-state">
          <p>No alerts found for this filter.</p>
        </div>

        <div *ngIf="!loadingAlerts && recentAlerts.length > 0" class="alerts-table">
          <div class="table-header">
            <span>Alert ID</span>
            <span>User</span>
            <span>Location</span>
            <span>Status</span>
            <span>Time</span>
            <span>Hospital</span>
          </div>
          <div *ngFor="let alert of recentAlerts" class="table-row">
            <span class="mono">{{ alert.id.slice(-8).toUpperCase() }}</span>
            <span>{{ getUserName(alert) }}</span>
            <span class="truncate">{{ alert.locationAddress || 'N/A' }}</span>
            <span>
              <span class="status-badge" [ngClass]="getStatusClass(alert.status)">
                {{ alert.status }}
              </span>
            </span>
            <span class="time-small">{{ alert.createdAt | date:'short' }}</span>
            <span class="truncate">{{ alert.nearestHospital?.name || '—' }}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .admin-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; }
    .page-header h1 { margin: 0 0 4px; font-size: 1.6rem; color: #1a1a2e; }
    .page-header p { margin: 0; color: #777; font-size: 0.9rem; }
    .btn-primary { padding: 10px 20px; background: #e94560; color: white; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 0.9rem; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; margin-bottom: 28px; }
    .stat-card { background: white; border-radius: 12px; padding: 20px; text-align: center; box-shadow: 0 2px 12px rgba(0,0,0,0.07); border-top: 4px solid #eee; }
    .stat-card.users { border-top-color: #2196F3; }
    .stat-card.alerts { border-top-color: #e94560; }
    .stat-card.active { border-top-color: #ff9800; }
    .stat-card.responders { border-top-color: #9c27b0; }
    .stat-card.resolved { border-top-color: #4caf50; }
    .stat-card.rate { border-top-color: #00bcd4; }
    .stat-icon { font-size: 1.8rem; margin-bottom: 8px; }
    .stat-value { font-size: 2rem; font-weight: 800; color: #1a1a2e; line-height: 1; }
    .stat-label { font-size: 0.8rem; color: #888; margin-top: 6px; }
    .section { background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 12px rgba(0,0,0,0.06); }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
    .section-header h2 { margin: 0; font-size: 1.1rem; color: #1a1a2e; }
    .filter-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
    .filter-tab { padding: 5px 12px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer; font-size: 0.82rem; color: #666; transition: all 0.2s; }
    .filter-tab.active, .filter-tab:hover { background: #e94560; color: white; border-color: #e94560; }
    .loading-state { text-align: center; padding: 40px; color: #999; }
    .spinner { width: 32px; height: 32px; border: 3px solid #f0f0f0; border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 10px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .empty-state { text-align: center; padding: 40px; color: #aaa; }
    .alerts-table { overflow-x: auto; }
    .table-header, .table-row { display: grid; grid-template-columns: 100px 1fr 1.5fr 110px 120px 1fr; gap: 12px; align-items: center; padding: 10px 8px; font-size: 0.85rem; }
    .table-header { font-weight: 700; color: #888; text-transform: uppercase; font-size: 0.75px; letter-spacing: 0.5px; border-bottom: 2px solid #f0f0f0; font-size: 0.75rem; }
    .table-row { border-bottom: 1px solid #f5f5f5; color: #444; }
    .table-row:hover { background: #fafafa; }
    .mono { font-family: monospace; font-size: 0.8rem; color: #666; }
    .truncate { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .time-small { font-size: 0.78rem; color: #aaa; }
    .status-badge { padding: 3px 9px; border-radius: 10px; font-size: 0.75rem; font-weight: 600; white-space: nowrap; }
    .status-active, .status-notified, .status-triggered { background: #fff3e0; color: #e65100; }
    .status-resolved, .status-archived { background: #e8f5e9; color: #2e7d32; }
    .status-cancelled { background: #fce4ec; color: #c62828; }
    .status-acknowledged, .status-inprogress { background: #e3f2fd; color: #1565c0; }
  `],
})
export class AdminDashboardComponent implements OnInit {
  stats: DashboardStats | null = null;
  recentAlerts: EmergencyAlert[] = [];
  loadingAlerts = true;
  activeFilter = '';

  statusFilters = [
    { label: 'All', value: '' },
    { label: 'Active', value: 'Active' },
    { label: 'Notified', value: 'Notified' },
    { label: 'In Progress', value: 'InProgress' },
    { label: 'Resolved', value: 'Resolved' },
  ];

  constructor(private adminService: AdminService, private alertService: AlertService) {}

  ngOnInit(): void {
    this.adminService.getDashboardStats().subscribe({
      next: (res) => {
        this.stats = res.data?.stats || null;
        this.recentAlerts = (res.data?.recentAlerts as EmergencyAlert[]) || [];
        this.loadingAlerts = false;
      },
      error: () => { this.loadingAlerts = false; },
    });
  }

  filterAlerts(status: string): void {
    this.activeFilter = status;
    this.loadingAlerts = true;
    this.alertService.getAllAlerts(1, 20, status as any || undefined).subscribe({
      next: (res) => { this.recentAlerts = res.data || []; this.loadingAlerts = false; },
      error: () => { this.loadingAlerts = false; },
    });
  }

  getUserName(alert: EmergencyAlert): string {
    if (typeof alert.user === 'object' && alert.user !== null) {
      return (alert.user as any).name || 'Unknown';
    }
    return 'Unknown';
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      Active: 'status-active', Notified: 'status-notified', Triggered: 'status-triggered',
      Acknowledged: 'status-acknowledged', InProgress: 'status-inprogress',
      Resolved: 'status-resolved', Archived: 'status-archived', Cancelled: 'status-cancelled',
    };
    return map[status] || 'status-active';
  }
}
