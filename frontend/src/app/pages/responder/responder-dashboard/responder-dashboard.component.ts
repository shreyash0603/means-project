import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AlertService } from '../../../core/services/alert.service';
import { EmergencyAlert, AlertStatus } from '../../../models';

@Component({
  selector: 'app-responder-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="responder-container">
      <div class="page-header">
        <div>
          <h1>🚑 Responder Dashboard</h1>
          <p>View incoming emergency alerts and update response status.</p>
        </div>
        <button class="btn-refresh" (click)="loadAlerts()" [disabled]="loading">
          🔄 Refresh
        </button>
      </div>

      <!-- Active Alerts Banner -->
      <div class="active-banner" *ngIf="activeCount > 0">
        <span class="blink">🚨</span>
        <strong>{{ activeCount }} active emergency alert{{ activeCount > 1 ? 's' : '' }} requiring response!</strong>
      </div>
      <div class="clear-banner" *ngIf="activeCount === 0 && !loading">
        ✅ No active emergencies right now.
      </div>

      <!-- Filter Tabs -->
      <div class="filter-tabs">
        <button *ngFor="let f of filters" class="filter-tab"
          [class.active]="activeFilter === f.value"
          (click)="setFilter(f.value)">
          {{ f.label }}
          <span class="tab-count" *ngIf="f.count > 0">{{ f.count }}</span>
        </button>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div><p>Loading alerts...</p>
      </div>

      <!-- Alerts -->
      <div *ngIf="!loading && filteredAlerts.length === 0" class="empty-state">
        <p>No alerts in this category.</p>
      </div>

      <div *ngIf="!loading" class="alerts-list">
        <div *ngFor="let alert of filteredAlerts" class="alert-card"
          [ngClass]="getCardClass(alert.status)">
          <div class="alert-header">
            <div class="alert-id-time">
              <span class="alert-id">🚨 Alert #{{ alert.id.slice(-8).toUpperCase() }}</span>
              <span class="alert-time">{{ alert.createdAt | date:'medium' }}</span>
            </div>
            <span class="status-badge" [ngClass]="getStatusClass(alert.status)">{{ alert.status }}</span>
          </div>

          <div class="alert-body">
            <div class="info-grid">
              <div class="info-item">
                <label>📍 Location</label>
                <p>{{ alert.locationAddress || 'Location unavailable' }}</p>
                <small *ngIf="alert.coordinates">
                  {{ alert.coordinates.coordinates[1].toFixed(5) }},
                  {{ alert.coordinates.coordinates[0].toFixed(5) }}
                </small>
              </div>
              <div class="info-item">
                <label>🩸 Blood Type</label>
                <p class="blood-type">{{ alert.medicalSnapshot?.bloodType || 'Unknown' }}</p>
              </div>
              <div class="info-item" *ngIf="alert.medicalSnapshot?.chronicConditions?.length">
                <label>⚕️ Conditions</label>
                <p>{{ alert.medicalSnapshot.chronicConditions.join(', ') }}</p>
              </div>
              <div class="info-item" *ngIf="alert.medicalSnapshot?.allergies?.length">
                <label>⚠️ Allergies</label>
                <p>{{ alert.medicalSnapshot.allergies.join(', ') }}</p>
              </div>
              <div class="info-item" *ngIf="alert.nearestHospital">
                <label>🏥 Nearest Hospital</label>
                <p>{{ alert.nearestHospital.name }} ({{ alert.nearestHospital.distanceKm }} km)</p>
              </div>
              <div class="info-item">
                <label>📨 Notifications</label>
                <p>{{ getSentCount(alert) }} sent / {{ alert.notificationLog?.length || 0 }} total</p>
              </div>
            </div>

            <!-- Action Buttons — State Diagram transitions -->
            <div class="alert-actions">
              <button *ngIf="alert.status === 'Notified'"
                class="btn-action acknowledge"
                [disabled]="updatingId === alert.id"
                (click)="updateStatus(alert, 'Acknowledged')">
                ✓ Acknowledge Alert
              </button>
              <button *ngIf="alert.status === 'Acknowledged'"
                class="btn-action inprogress"
                [disabled]="updatingId === alert.id"
                (click)="updateStatus(alert, 'InProgress')">
                🚑 Mark In Progress
              </button>
              <button *ngIf="alert.status === 'InProgress'"
                class="btn-action resolve"
                [disabled]="updatingId === alert.id"
                (click)="updateStatus(alert, 'Resolved')">
                ✅ Mark Resolved
              </button>
              <a *ngIf="alert.coordinates"
                [href]="getMapsLink(alert)"
                target="_blank" class="btn-maps">
                🗺️ Open in Maps
              </a>
              <span *ngIf="updatingId === alert.id" class="updating-text">Updating...</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .responder-container { max-width: 1000px; margin: 0 auto; padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .page-header h1 { margin: 0 0 4px; font-size: 1.6rem; color: #1a1a2e; }
    .page-header p { margin: 0; color: #777; font-size: 0.9rem; }
    .btn-refresh { padding: 8px 18px; border: 2px solid #ddd; background: white; border-radius: 8px; cursor: pointer; font-size: 0.9rem; transition: all 0.2s; }
    .btn-refresh:hover:not(:disabled) { border-color: #e94560; color: #e94560; }
    .active-banner { background: linear-gradient(90deg, #e94560, #c73652); color: white; padding: 14px 20px; border-radius: 10px; margin-bottom: 16px; display: flex; align-items: center; gap: 10px; font-size: 1rem; }
    .blink { animation: blink 1s step-end infinite; font-size: 1.4rem; }
    @keyframes blink { 50% { opacity: 0; } }
    .clear-banner { background: #e8f5e9; color: #2e7d32; padding: 12px 18px; border-radius: 10px; margin-bottom: 16px; font-weight: 500; }
    .filter-tabs { display: flex; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; }
    .filter-tab { padding: 7px 16px; border: 2px solid #ddd; background: white; border-radius: 8px; cursor: pointer; font-size: 0.85rem; color: #555; transition: all 0.2s; display: flex; align-items: center; gap: 6px; }
    .filter-tab.active, .filter-tab:hover { border-color: #e94560; color: #e94560; }
    .tab-count { background: #e94560; color: white; border-radius: 10px; padding: 1px 7px; font-size: 0.75rem; }
    .loading-state { text-align: center; padding: 50px; color: #999; }
    .spinner { width: 36px; height: 36px; border: 3px solid #f0f0f0; border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .empty-state { text-align: center; color: #aaa; padding: 40px; background: white; border-radius: 12px; }
    .alerts-list { display: flex; flex-direction: column; gap: 16px; }
    .alert-card { background: white; border-radius: 12px; padding: 20px 24px; box-shadow: 0 2px 12px rgba(0,0,0,0.08); border-left: 5px solid #ddd; }
    .alert-card.card-notified { border-left-color: #ff9800; }
    .alert-card.card-acknowledged { border-left-color: #2196F3; }
    .alert-card.card-inprogress { border-left-color: #9c27b0; }
    .alert-card.card-resolved { border-left-color: #4caf50; }
    .alert-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 8px; }
    .alert-id-time { display: flex; flex-direction: column; gap: 2px; }
    .alert-id { font-weight: 700; color: #1a1a2e; font-size: 1rem; }
    .alert-time { font-size: 0.78rem; color: #aaa; }
    .status-badge { padding: 4px 14px; border-radius: 12px; font-size: 0.8rem; font-weight: 600; }
    .status-notified { background: #fff3e0; color: #e65100; }
    .status-acknowledged { background: #e3f2fd; color: #1565c0; }
    .status-inprogress { background: #f3e5f5; color: #6a1b9a; }
    .status-resolved, .status-archived { background: #e8f5e9; color: #2e7d32; }
    .info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .info-item label { display: block; font-size: 0.75rem; color: #aaa; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; font-weight: 600; }
    .info-item p { margin: 0; font-size: 0.9rem; color: #333; font-weight: 500; }
    .info-item small { color: #aaa; font-size: 0.75rem; font-family: monospace; }
    .blood-type { font-size: 1.1rem !important; font-weight: 800 !important; color: #e94560 !important; }
    .alert-actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; padding-top: 14px; border-top: 1px solid #f0f0f0; }
    .btn-action { padding: 10px 20px; border: none; border-radius: 8px; font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: all 0.2s; }
    .btn-action:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-action.acknowledge { background: #e3f2fd; color: #1565c0; }
    .btn-action.acknowledge:hover:not(:disabled) { background: #1565c0; color: white; }
    .btn-action.inprogress { background: #f3e5f5; color: #6a1b9a; }
    .btn-action.inprogress:hover:not(:disabled) { background: #6a1b9a; color: white; }
    .btn-action.resolve { background: #e8f5e9; color: #2e7d32; }
    .btn-action.resolve:hover:not(:disabled) { background: #2e7d32; color: white; }
    .btn-maps { padding: 10px 16px; background: #f5f5f5; color: #555; border-radius: 8px; text-decoration: none; font-size: 0.88rem; font-weight: 600; }
    .updating-text { color: #aaa; font-size: 0.85rem; font-style: italic; }
  `],
})
export class ResponderDashboardComponent implements OnInit {
  allAlerts: EmergencyAlert[] = [];
  filteredAlerts: EmergencyAlert[] = [];
  loading = true;
  updatingId: string | null = null;
  activeFilter = 'active';
  activeCount = 0;

  filters = [
    { label: 'Active', value: 'active', count: 0 },
    { label: 'Notified', value: 'Notified', count: 0 },
    { label: 'Acknowledged', value: 'Acknowledged', count: 0 },
    { label: 'In Progress', value: 'InProgress', count: 0 },
    { label: 'All', value: 'all', count: 0 },
  ];

  constructor(private alertService: AlertService) {}

  ngOnInit(): void {
    this.loadAlerts();
  }

  loadAlerts(): void {
    this.loading = true;
    this.alertService.getAllAlerts(1, 50).subscribe({
      next: (res) => {
        this.allAlerts = res.data || [];
        this.updateCounts();
        this.applyFilter(this.activeFilter);
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  updateCounts(): void {
    const activeStatuses = ['Active', 'Notified', 'Acknowledged', 'InProgress'];
    this.activeCount = this.allAlerts.filter((a) => activeStatuses.includes(a.status)).length;
    this.filters[0].count = this.activeCount;
    this.filters[1].count = this.allAlerts.filter((a) => a.status === 'Notified').length;
    this.filters[2].count = this.allAlerts.filter((a) => a.status === 'Acknowledged').length;
    this.filters[3].count = this.allAlerts.filter((a) => a.status === 'InProgress').length;
  }

  setFilter(value: string): void {
    this.activeFilter = value;
    this.applyFilter(value);
  }

  applyFilter(filter: string): void {
    const activeStatuses = ['Active', 'Notified', 'Acknowledged', 'InProgress'];
    if (filter === 'active') {
      this.filteredAlerts = this.allAlerts.filter((a) => activeStatuses.includes(a.status));
    } else if (filter === 'all') {
      this.filteredAlerts = [...this.allAlerts];
    } else {
      this.filteredAlerts = this.allAlerts.filter((a) => a.status === filter);
    }
  }

  updateStatus(alert: EmergencyAlert, status: AlertStatus): void {
    this.updatingId = alert.id;
    this.alertService.updateAlertStatus(alert.id, status).subscribe({
      next: () => {
        this.updatingId = null;
        this.loadAlerts();
      },
      error: () => { this.updatingId = null; },
    });
  }

  getSentCount(alert: EmergencyAlert): number {
    return alert.notificationLog?.filter((n) => n.status === 'sent').length || 0;
  }

  getMapsLink(alert: EmergencyAlert): string {
    const [lng, lat] = alert.coordinates.coordinates;
    return `https://www.google.com/maps?q=${lat},${lng}`;
  }

  getCardClass(status: string): string {
    const map: Record<string, string> = {
      Notified: 'card-notified', Acknowledged: 'card-acknowledged',
      InProgress: 'card-inprogress', Resolved: 'card-resolved',
    };
    return map[status] || '';
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      Notified: 'status-notified', Acknowledged: 'status-acknowledged',
      InProgress: 'status-inprogress', Resolved: 'status-resolved',
    };
    return map[status] || 'status-notified';
  }
}
