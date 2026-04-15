import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AlertService } from '../../../core/services/alert.service';
import { AuthService } from '../../../core/services/auth.service';
import { EmergencyAlert } from '../../../models';

@Component({
  selector: 'app-alert-history',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="history-container">
      <div class="page-header">
        <div>
          <h1>Alert History</h1>
          <p>All your past emergency alerts — stored per Indian IT compliance rules.</p>
        </div>
        <a routerLink="/alert/trigger" class="btn-sos">🆘 New SOS</a>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Loading alert history...</p>
      </div>

      <!-- Empty -->
      <div *ngIf="!loading && alerts.length === 0" class="empty-state">
        <div class="empty-icon">✅</div>
        <h3>No Alerts Found</h3>
        <p>You have not triggered any emergency alerts. Stay safe!</p>
      </div>

      <!-- Alerts List -->
      <div *ngIf="!loading && alerts.length > 0">
        <div *ngFor="let alert of alerts" class="alert-card">
          <div class="alert-card-header">
            <div class="alert-meta">
              <span class="alert-id">Alert #{{ alert.id.slice(-8).toUpperCase() }}</span>
              <span class="status-badge" [ngClass]="getStatusClass(alert.status)">
                {{ alert.status }}
              </span>
            </div>
            <span class="alert-time">{{ alert.createdAt | date:'medium' }}</span>
          </div>

          <div class="alert-card-body">
            <div class="detail-grid">
              <div class="detail-item">
                <span class="detail-icon">📍</span>
                <div>
                  <label>Location</label>
                  <p>{{ alert.locationAddress || 'Location not recorded' }}</p>
                </div>
              </div>

              <div class="detail-item" *ngIf="alert.nearestHospital">
                <span class="detail-icon">🏥</span>
                <div>
                  <label>Nearest Hospital</label>
                  <p>{{ alert.nearestHospital.name }} ({{ alert.nearestHospital.distanceKm }} km)</p>
                </div>
              </div>

              <div class="detail-item">
                <span class="detail-icon">🩸</span>
                <div>
                  <label>Blood Type (at alert)</label>
                  <p>{{ alert.medicalSnapshot?.bloodType || 'Unknown' }}</p>
                </div>
              </div>

              <div class="detail-item">
                <span class="detail-icon">📨</span>
                <div>
                  <label>Notifications Sent</label>
                  <p>{{ getSentCount(alert) }} of {{ alert.notificationLog?.length || 0 }}</p>
                </div>
              </div>
            </div>

            <!-- Status timeline -->
            <div class="status-timeline" *ngIf="alert.statusHistory?.length">
              <label>Status Timeline</label>
              <div class="timeline-steps">
                <div *ngFor="let entry of alert.statusHistory" class="timeline-step">
                  <div class="timeline-dot" [ngClass]="getStatusClass(entry.status)"></div>
                  <div class="timeline-info">
                    <span class="timeline-status">{{ entry.status }}</span>
                    <span class="timeline-time">{{ entry.changedAt | date:'short' }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Resolution info -->
            <div class="resolved-info" *ngIf="alert.resolvedAt">
              ✅ Resolved at: {{ alert.resolvedAt | date:'medium' }}
            </div>
          </div>
        </div>

        <!-- Pagination -->
        <div class="pagination" *ngIf="totalPages > 1">
          <button class="page-btn" [disabled]="currentPage === 1" (click)="loadPage(currentPage - 1)">
            ← Previous
          </button>
          <span class="page-info">Page {{ currentPage }} of {{ totalPages }}</span>
          <button class="page-btn" [disabled]="currentPage === totalPages" (click)="loadPage(currentPage + 1)">
            Next →
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .history-container { max-width: 860px; margin: 0 auto; padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; }
    .page-header h1 { margin: 0 0 4px; font-size: 1.6rem; color: #1a1a2e; }
    .page-header p { margin: 0; color: #777; font-size: 0.9rem; }
    .btn-sos { background: #e94560; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 0.95rem; }
    .loading-state { text-align: center; padding: 60px 20px; color: #999; }
    .spinner { width: 36px; height: 36px; border: 3px solid #f0f0f0; border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .empty-state { text-align: center; background: white; border-radius: 12px; padding: 60px 20px; box-shadow: 0 2px 12px rgba(0,0,0,0.06); }
    .empty-icon { font-size: 3rem; margin-bottom: 12px; }
    .empty-state h3 { color: #1a1a2e; margin: 0 0 8px; }
    .empty-state p { color: #777; }
    .alert-card { background: white; border-radius: 12px; padding: 20px 24px; margin-bottom: 16px; box-shadow: 0 2px 12px rgba(0,0,0,0.07); border-left: 4px solid #e94560; }
    .alert-card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 8px; }
    .alert-meta { display: flex; align-items: center; gap: 12px; }
    .alert-id { font-family: monospace; font-size: 0.85rem; color: #777; background: #f5f5f5; padding: 3px 8px; border-radius: 4px; }
    .alert-time { font-size: 0.82rem; color: #aaa; }
    .status-badge { padding: 4px 12px; border-radius: 12px; font-size: 0.78rem; font-weight: 600; }
    .status-active, .status-triggered, .status-notified { background: #fff3e0; color: #e65100; }
    .status-resolved, .status-archived { background: #e8f5e9; color: #2e7d32; }
    .status-cancelled { background: #fce4ec; color: #c62828; }
    .status-acknowledged, .status-inprogress { background: #e3f2fd; color: #1565c0; }
    .detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 16px; }
    .detail-item { display: flex; align-items: flex-start; gap: 10px; }
    .detail-icon { font-size: 1.3rem; margin-top: 2px; }
    .detail-item label { display: block; font-size: 0.75rem; color: #aaa; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 3px; }
    .detail-item p { margin: 0; font-size: 0.9rem; color: #333; font-weight: 500; }
    .status-timeline { margin-top: 16px; border-top: 1px solid #f0f0f0; padding-top: 14px; }
    .status-timeline label { font-size: 0.75rem; color: #aaa; text-transform: uppercase; letter-spacing: 0.5px; display: block; margin-bottom: 10px; }
    .timeline-steps { display: flex; gap: 0; flex-wrap: wrap; }
    .timeline-step { display: flex; align-items: center; gap: 6px; margin-right: 16px; margin-bottom: 6px; }
    .timeline-dot { width: 8px; height: 8px; border-radius: 50%; background: #ddd; flex-shrink: 0; }
    .timeline-dot.status-resolved, .timeline-dot.status-archived { background: #4caf50; }
    .timeline-dot.status-active, .timeline-dot.status-notified { background: #ff9800; }
    .timeline-dot.status-cancelled { background: #f44336; }
    .timeline-dot.status-acknowledged, .timeline-dot.status-inprogress { background: #2196f3; }
    .timeline-info { display: flex; flex-direction: column; }
    .timeline-status { font-size: 0.8rem; font-weight: 600; color: #444; }
    .timeline-time { font-size: 0.72rem; color: #aaa; }
    .resolved-info { margin-top: 12px; background: #e8f5e9; color: #2e7d32; padding: 8px 14px; border-radius: 6px; font-size: 0.88rem; font-weight: 500; }
    .pagination { display: flex; justify-content: center; align-items: center; gap: 16px; margin-top: 24px; }
    .page-btn { padding: 8px 20px; border: 2px solid #ddd; background: white; border-radius: 8px; cursor: pointer; font-size: 0.9rem; transition: all 0.2s; }
    .page-btn:hover:not(:disabled) { border-color: #e94560; color: #e94560; }
    .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .page-info { color: #777; font-size: 0.9rem; }
  `],
})
export class AlertHistoryComponent implements OnInit {
  alerts: EmergencyAlert[] = [];
  loading = true;
  currentPage = 1;
  totalPages = 1;

  constructor(private alertService: AlertService, private authService: AuthService) {}

  ngOnInit(): void {
    this.loadPage(1);
  }

  loadPage(page: number): void {
    const userId = this.authService.currentUser?.id;
    if (!userId) return;

    this.loading = true;
    this.currentPage = page;

    this.alertService.getUserAlertHistory(userId, page, 8).subscribe({
      next: (res) => {
        this.alerts = res.data || [];
        this.totalPages = res.pagination?.totalPages || 1;
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  getSentCount(alert: EmergencyAlert): number {
    return alert.notificationLog?.filter((n) => n.status === 'sent').length || 0;
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      Active: 'status-active', Notified: 'status-notified',
      Triggered: 'status-triggered', Confirming: 'status-active',
      Acknowledged: 'status-acknowledged', InProgress: 'status-inprogress',
      Resolved: 'status-resolved', Archived: 'status-archived',
      Cancelled: 'status-cancelled',
    };
    return map[status] || 'status-active';
  }
}
