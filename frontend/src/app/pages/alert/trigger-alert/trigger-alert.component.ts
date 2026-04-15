import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AlertService } from '../../../core/services/alert.service';
import { AuthService } from '../../../core/services/auth.service';
import { EmergencyAlert } from '../../../models';

/**
 * TriggerAlertComponent
 * Implements the complete Activity Diagram flow:
 *   User opens MEANS app →
 *   User presses emergency button →
 *   System shows confirmation prompt (prevents accidental trigger) →
 *   User confirms? Yes → GPS captured → Medical profile fetched →
 *   Parallel notifications sent → Alert status: Active → "Help is on the way!"
 *
 * Also implements the State Diagram transitions:
 *   Idle → Triggered → Confirming → Active → Notified
 */

type AppState =
  | 'idle'          // State Diagram: Idle — app standby
  | 'confirming'    // State Diagram: Confirming — anti-accidental prompt
  | 'locating'      // Getting GPS coordinates
  | 'sending'       // Sending alert to backend
  | 'success'       // State Diagram: Notified — help on the way
  | 'cancelled'     // State Diagram: Cancelled
  | 'error';        // Error state

@Component({
  selector: 'app-trigger-alert',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="trigger-container">

      <!-- ── IDLE STATE ── -->
      <div *ngIf="appState === 'idle'" class="state-idle">
        <div class="page-header">
          <h1>Emergency Alert</h1>
          <p>Press the SOS button only in a genuine emergency. <br/>
             Emergency services, hospitals and your contacts will be notified instantly.</p>
        </div>

        <div class="sos-wrapper">
          <div class="sos-ring ring-3"></div>
          <div class="sos-ring ring-2"></div>
          <div class="sos-ring ring-1"></div>
          <button class="sos-btn" (click)="onSOSPressed()" [disabled]="!locationAvailable">
            <span class="sos-icon">🆘</span>
            <span class="sos-text">SOS</span>
            <span class="sos-sub">Press for Emergency</span>
          </button>
        </div>

        <div *ngIf="!locationAvailable" class="location-warning">
          ⚠️ Location access is required. Please enable GPS and reload.
        </div>

        <div *ngIf="locationAvailable" class="location-ready">
          📍 GPS Ready — {{ latitude?.toFixed(4) }}, {{ longitude?.toFixed(4) }}
        </div>

        <div class="info-cards">
          <div class="info-card">
            <span>🏥</span>
            <small>Nearest hospital notified instantly</small>
          </div>
          <div class="info-card">
            <span>🚑</span>
            <small>108 Ambulance dispatched automatically</small>
          </div>
          <div class="info-card">
            <span>🚨</span>
            <small>112 ERSS alerted simultaneously</small>
          </div>
          <div class="info-card">
            <span>📱</span>
            <small>Your emergency contacts SMS'd immediately</small>
          </div>
        </div>
      </div>

      <!-- ── CONFIRMING STATE ── -->
      <!-- Activity Diagram: "System shows confirmation prompt — Prevents accidental trigger" -->
      <div *ngIf="appState === 'confirming'" class="state-confirming">
        <div class="confirm-card">
          <div class="confirm-icon">⚠️</div>
          <h2>Confirm Emergency</h2>
          <p>
            This will immediately alert emergency services, the nearest hospital,
            and your emergency contacts. Only proceed if this is a real emergency.
          </p>

          <div class="confirm-timer">
            Auto-cancelling in <strong>{{ countdown }}s</strong>
          </div>
          <div class="timer-bar">
            <div class="timer-fill" [style.width.%]="(countdown / 10) * 100"></div>
          </div>

          <div class="confirm-actions">
            <button class="btn-cancel" (click)="onCancelConfirm()">
              ✕ Cancel — False Alarm
            </button>
            <button class="btn-confirm" (click)="onConfirmAlert()">
              ✓ Yes, Send Emergency Alert
            </button>
          </div>
        </div>
      </div>

      <!-- ── LOCATING STATE ── -->
      <!-- Sequence Diagram Step 2: Capture GPS Coordinates -->
      <div *ngIf="appState === 'locating'" class="state-loading">
        <div class="loading-card">
          <div class="spinner-large"></div>
          <h2>📍 Getting Your Location</h2>
          <p>Capturing GPS coordinates for emergency services...</p>
          <small>REQ-MEANS-02: Real-time location capture</small>
        </div>
      </div>

      <!-- ── SENDING STATE ── -->
      <!-- Sequence Diagram Steps 3-8: Full dispatch flow -->
      <div *ngIf="appState === 'sending'" class="state-loading">
        <div class="loading-card">
          <div class="spinner-large emergency"></div>
          <h2>🚨 Sending Emergency Alert</h2>
          <div class="progress-steps">
            <div class="step done">✓ GPS Location Captured</div>
            <div class="step done">✓ Medical Profile Fetched</div>
            <div class="step active">⟳ Dispatching Notifications...</div>
            <div class="step pending">○ Awaiting Confirmation</div>
          </div>
          <p class="dispatch-note">Notifying hospital, 108, 112 and your emergency contacts simultaneously...</p>
        </div>
      </div>

      <!-- ── SUCCESS STATE ── -->
      <!-- Sequence Diagram Step 9: "Help is on the way!" → User -->
      <div *ngIf="appState === 'success' && alertResult" class="state-success">
        <div class="success-card">
          <div class="success-icon">✅</div>
          <h2>Help Is On The Way!</h2>
          <p>Emergency services have been notified. Stay calm and stay where you are.</p>

          <div class="alert-details">
            <div class="detail-row">
              <span class="detail-label">Alert ID</span>
              <span class="detail-value code">{{ alertResult.id }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Status</span>
              <span class="detail-value status-badge notified">{{ alertResult.status }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">📍 Location</span>
              <span class="detail-value">{{ alertResult.location?.address }}</span>
            </div>
            <div class="detail-row" *ngIf="alertResult.nearestHospital">
              <span class="detail-label">🏥 Nearest Hospital</span>
              <span class="detail-value">
                {{ alertResult.nearestHospital.name }}
                ({{ alertResult.nearestHospital.distanceKm }} km away)
              </span>
            </div>
            <div class="detail-row">
              <span class="detail-label">📨 Notifications Sent</span>
              <span class="detail-value">
                {{ alertResult.notificationsSent }} of {{ alertResult.totalNotifications }}
              </span>
            </div>
          </div>

          <div class="emergency-contacts-reminder">
            <strong>While you wait:</strong>
            <ul>
              <li>Stay at your current location if possible</li>
              <li>Keep your phone accessible</li>
              <li>If condition worsens, call 112 directly</li>
            </ul>
          </div>

          <div class="success-actions">
            <a routerLink="/alert/history" class="btn-secondary">View Alert History</a>
            <button class="btn-new-alert" (click)="resetState()">Return to Standby</button>
          </div>
        </div>
      </div>

      <!-- ── CANCELLED STATE ── -->
      <!-- State Diagram: Cancelled → Returns to Idle (standby) -->
      <div *ngIf="appState === 'cancelled'" class="state-cancelled">
        <div class="cancelled-card">
          <div class="cancelled-icon">✕</div>
          <h2>Alert Cancelled</h2>
          <p>No emergency alert was sent. Returning to standby.</p>
          <button class="btn-primary" (click)="resetState()">Return to Standby</button>
        </div>
      </div>

      <!-- ── ERROR STATE ── -->
      <div *ngIf="appState === 'error'" class="state-error">
        <div class="error-card">
          <div class="error-icon">⚠️</div>
          <h2>Alert Failed to Send</h2>
          <p class="error-msg">{{ errorMessage }}</p>
          <div class="emergency-fallback">
            <strong>⚡ Please call emergency services directly:</strong>
            <div class="fallback-numbers">
              <a href="tel:112" class="fallback-btn">📞 112 (ERSS)</a>
              <a href="tel:108" class="fallback-btn">🚑 108 (Ambulance)</a>
            </div>
          </div>
          <button class="btn-retry" (click)="resetState()">Try Again</button>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .trigger-container { max-width: 680px; margin: 0 auto; padding: 24px; }
    .page-header { text-align: center; margin-bottom: 32px; }
    .page-header h1 { font-size: 1.8rem; color: #1a1a2e; margin: 0 0 10px; }
    .page-header p { color: #666; font-size: 0.95rem; line-height: 1.6; }

    /* SOS Button */
    .sos-wrapper { position: relative; display: flex; align-items: center; justify-content: center; height: 280px; margin-bottom: 24px; }
    .sos-ring { position: absolute; border-radius: 50%; border: 2px solid rgba(233, 69, 96, 0.3); animation: ripple 3s ease-out infinite; }
    .ring-1 { width: 180px; height: 180px; animation-delay: 0s; }
    .ring-2 { width: 230px; height: 230px; animation-delay: 0.5s; }
    .ring-3 { width: 280px; height: 280px; animation-delay: 1s; }
    @keyframes ripple { 0% { transform: scale(0.8); opacity: 0.8; } 100% { transform: scale(1.1); opacity: 0; } }
    .sos-btn { width: 160px; height: 160px; border-radius: 50%; background: radial-gradient(circle, #ff4444, #e94560, #c0392b); color: white; border: none; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 8px 32px rgba(233, 69, 96, 0.6); transition: all 0.15s; z-index: 10; position: relative; }
    .sos-btn:hover:not(:disabled) { transform: scale(1.06); box-shadow: 0 12px 40px rgba(233, 69, 96, 0.8); }
    .sos-btn:active:not(:disabled) { transform: scale(0.96); }
    .sos-btn:disabled { background: #ccc; box-shadow: none; cursor: not-allowed; }
    .sos-icon { font-size: 2.4rem; line-height: 1; }
    .sos-text { font-size: 1.6rem; font-weight: 900; letter-spacing: 4px; }
    .sos-sub { font-size: 0.7rem; opacity: 0.85; margin-top: 2px; }
    .location-warning { text-align: center; color: #e65100; background: #fff3e0; padding: 10px 16px; border-radius: 8px; font-size: 0.9rem; margin-bottom: 20px; }
    .location-ready { text-align: center; color: #2e7d32; background: #e8f5e9; padding: 8px 16px; border-radius: 8px; font-size: 0.85rem; margin-bottom: 20px; }

    /* Info cards */
    .info-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .info-card { background: white; border-radius: 10px; padding: 14px 16px; display: flex; align-items: center; gap: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); font-size: 0.85rem; color: #555; }
    .info-card span { font-size: 1.4rem; }

    /* Confirming state */
    .state-confirming, .state-loading, .state-success, .state-cancelled, .state-error { display: flex; align-items: center; justify-content: center; min-height: 70vh; }
    .confirm-card, .loading-card, .success-card, .cancelled-card, .error-card { background: white; border-radius: 16px; padding: 40px 32px; text-align: center; box-shadow: 0 4px 24px rgba(0,0,0,0.1); max-width: 500px; width: 100%; }
    .confirm-icon { font-size: 3rem; margin-bottom: 16px; }
    .confirm-card h2 { color: #e65100; margin: 0 0 12px; }
    .confirm-card p { color: #555; line-height: 1.7; margin-bottom: 20px; }
    .confirm-timer { color: #e94560; font-size: 1rem; margin-bottom: 8px; }
    .timer-bar { height: 6px; background: #eee; border-radius: 3px; overflow: hidden; margin-bottom: 24px; }
    .timer-fill { height: 100%; background: #e94560; border-radius: 3px; transition: width 1s linear; }
    .confirm-actions { display: flex; flex-direction: column; gap: 12px; }
    .btn-cancel { padding: 14px; background: #f5f5f5; border: 2px solid #ddd; border-radius: 10px; font-size: 1rem; cursor: pointer; color: #555; transition: all 0.2s; }
    .btn-cancel:hover { border-color: #aaa; }
    .btn-confirm { padding: 14px; background: #e94560; border: none; border-radius: 10px; font-size: 1rem; font-weight: 700; color: white; cursor: pointer; transition: all 0.2s; }
    .btn-confirm:hover { background: #c73652; }

    /* Loading states */
    .spinner-large { width: 56px; height: 56px; border: 5px solid #f0f0f0; border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 20px; }
    .spinner-large.emergency { border-top-color: #e94560; border-right-color: #e94560; animation-duration: 0.5s; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .progress-steps { text-align: left; margin: 16px 0; display: flex; flex-direction: column; gap: 8px; }
    .step { padding: 8px 14px; border-radius: 6px; font-size: 0.9rem; }
    .step.done { background: #e8f5e9; color: #2e7d32; }
    .step.active { background: #fff3e0; color: #e65100; }
    .step.pending { background: #f5f5f5; color: #aaa; }
    .dispatch-note { font-size: 0.85rem; color: #888; margin-top: 12px; }

    /* Success state */
    .success-icon { font-size: 3.5rem; margin-bottom: 16px; }
    .success-card h2 { color: #2e7d32; margin: 0 0 10px; }
    .alert-details { background: #f9f9f9; border-radius: 10px; padding: 16px; margin: 20px 0; text-align: left; }
    .detail-row { display: flex; justify-content: space-between; align-items: flex-start; padding: 8px 0; border-bottom: 1px solid #eee; gap: 12px; }
    .detail-row:last-child { border: none; }
    .detail-label { font-size: 0.82rem; color: #888; white-space: nowrap; }
    .detail-value { font-size: 0.88rem; color: #333; font-weight: 500; text-align: right; }
    .detail-value.code { font-family: monospace; font-size: 0.75rem; color: #666; }
    .status-badge.notified { background: #e3f2fd; color: #1565c0; padding: 2px 10px; border-radius: 10px; font-size: 0.8rem; }
    .emergency-contacts-reminder { background: #fff8e1; border-left: 4px solid #ffc107; padding: 14px 16px; border-radius: 0 8px 8px 0; text-align: left; margin: 16px 0; }
    .emergency-contacts-reminder ul { margin: 8px 0 0; padding-left: 18px; }
    .emergency-contacts-reminder li { font-size: 0.88rem; color: #555; margin-bottom: 4px; }
    .success-actions { display: flex; gap: 12px; margin-top: 20px; }
    .btn-secondary, .btn-new-alert { flex: 1; padding: 12px; border-radius: 8px; font-size: 0.95rem; cursor: pointer; text-align: center; text-decoration: none; font-weight: 600; transition: all 0.2s; }
    .btn-secondary { background: #f0f4f8; border: 2px solid #ddd; color: #333; }
    .btn-new-alert { background: #1a1a2e; border: none; color: white; }
    .btn-new-alert:hover { background: #2d2d4e; }

    /* Cancelled / Error */
    .cancelled-icon, .error-icon { font-size: 3rem; margin-bottom: 16px; }
    .cancelled-card h2 { color: #555; }
    .error-card h2 { color: #c62828; }
    .error-msg { color: #d32f2f; background: #fdecea; padding: 10px 14px; border-radius: 8px; font-size: 0.9rem; margin-bottom: 16px; }
    .emergency-fallback { background: #fff3e0; padding: 14px; border-radius: 8px; margin-bottom: 20px; }
    .fallback-numbers { display: flex; gap: 10px; margin-top: 10px; justify-content: center; }
    .fallback-btn { padding: 10px 20px; background: #e94560; color: white; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 0.9rem; }
    .btn-primary, .btn-retry { padding: 12px 28px; background: #e94560; color: white; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; margin-top: 8px; }
  `],
})
export class TriggerAlertComponent implements OnInit, OnDestroy {
  appState: AppState = 'idle';
  latitude: number | null = null;
  longitude: number | null = null;
  locationAvailable = false;
  alertResult: any = null;
  errorMessage = '';
  countdown = 10;
  pendingAlertId: string | null = null;

  private countdownInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private alertService: AlertService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.acquireLocation();
  }

  ngOnDestroy(): void {
    this.clearCountdown();
  }

  /** Step 1: Get GPS on component load so it's ready when SOS is pressed */
  private acquireLocation(): void {
    this.alertService.getCurrentPosition()
      .then((pos) => {
        this.latitude = pos.coords.latitude;
        this.longitude = pos.coords.longitude;
        this.locationAvailable = true;
      })
      .catch(() => {
        this.locationAvailable = false;
      });
  }

  /** Activity Diagram: "User presses emergency button" */
  onSOSPressed(): void {
    if (!this.locationAvailable) {
      this.errorMessage = 'GPS location is unavailable. Please enable location access.';
      this.appState = 'error';
      return;
    }
    // Move to Confirming state — anti-accidental trigger (Safety Req.)
    this.appState = 'confirming';
    this.startCountdown();
  }

  /** Activity Diagram: "User confirms? No → Alert cancelled → Returns to standby" */
  onCancelConfirm(): void {
    this.clearCountdown();
    this.appState = 'cancelled';
  }

  /** Activity Diagram: "User confirms? Yes" → triggers full alert flow */
  onConfirmAlert(): void {
    this.clearCountdown();
    this.sendAlert();
  }

  private sendAlert(): void {
    if (this.longitude === null || this.latitude === null) return;

    // Show locating state briefly for UX feedback
    this.appState = 'locating';

    // Re-capture location at time of confirmation for accuracy
    this.alertService.getCurrentPosition()
      .then((pos) => {
        this.latitude = pos.coords.latitude;
        this.longitude = pos.coords.longitude;
        this.appState = 'sending';
        this.dispatchToBackend();
      })
      .catch(() => {
        // Use previously acquired location if re-capture fails
        this.appState = 'sending';
        this.dispatchToBackend();
      });
  }

  /** Sequence Diagram Steps 3–9: Full backend dispatch */
  private dispatchToBackend(): void {
    this.alertService.triggerAlert({
      longitude: this.longitude!,
      latitude: this.latitude!,
      confirmed: true,
    }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.alertResult = res.data.alert;
          this.appState = 'success';
        } else {
          this.errorMessage = res.message || 'Alert dispatch failed.';
          this.appState = 'error';
        }
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Network error. Please call 112 directly.';
        this.appState = 'error';
      },
    });
  }

  /** State Diagram: Auto-cancel countdown (timeout → Cancelled) */
  private startCountdown(): void {
    this.countdown = 10;
    this.countdownInterval = setInterval(() => {
      this.countdown--;
      if (this.countdown <= 0) {
        this.clearCountdown();
        this.appState = 'cancelled';
      }
    }, 1000);
  }

  private clearCountdown(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }

  resetState(): void {
    this.appState = 'idle';
    this.alertResult = null;
    this.errorMessage = '';
    this.pendingAlertId = null;
    this.acquireLocation();
  }
}
