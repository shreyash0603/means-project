import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EmergencyAlert, TriggerAlertRequest,
  ApiResponse, PaginatedResponse, AlertLog, AlertStatus
} from '../../models';

@Injectable({ providedIn: 'root' })
export class AlertService {
  private readonly API = `${environment.apiUrl}/alerts`;

  constructor(private http: HttpClient) {}

  /**
   * POST /api/alerts
   * Trigger a new emergency alert — core MEANS flow (Sequence Diagram)
   */
  triggerAlert(payload: TriggerAlertRequest): Observable<ApiResponse<{ alert: EmergencyAlert }>> {
    return this.http.post<ApiResponse<{ alert: EmergencyAlert }>>(this.API, payload);
  }

  /**
   * PUT /api/alerts/:id/confirm
   * Confirm a Confirming-state alert (Activity Diagram: user confirms)
   */
  confirmAlert(alertId: string): Observable<ApiResponse<{ alert: EmergencyAlert }>> {
    return this.http.put<ApiResponse<{ alert: EmergencyAlert }>>(`${this.API}/${alertId}/confirm`, {});
  }

  /**
   * PUT /api/alerts/:id/cancel
   * Cancel alert (State Diagram: → Cancelled)
   */
  cancelAlert(alertId: string): Observable<ApiResponse<{ alertId: string; status: string }>> {
    return this.http.put<ApiResponse<{ alertId: string; status: string }>>(`${this.API}/${alertId}/cancel`, {});
  }

  /**
   * GET /api/alerts/:id
   */
  getAlertById(alertId: string): Observable<ApiResponse<{ alert: EmergencyAlert }>> {
    return this.http.get<ApiResponse<{ alert: EmergencyAlert }>>(`${this.API}/${alertId}`);
  }

  /**
   * GET /api/alerts — admin/responder view
   */
  getAllAlerts(page = 1, limit = 20, status?: AlertStatus): Observable<PaginatedResponse<EmergencyAlert>> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (status) params = params.set('status', status);
    return this.http.get<PaginatedResponse<EmergencyAlert>>(this.API, { params });
  }

  /**
   * GET /api/alerts/history/:userId
   */
  getUserAlertHistory(userId: string, page = 1, limit = 10): Observable<PaginatedResponse<EmergencyAlert>> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<PaginatedResponse<EmergencyAlert>>(`${this.API}/history/${userId}`, { params });
  }

  /**
   * PUT /api/alerts/:id/status — responder/admin
   */
  updateAlertStatus(alertId: string, status: AlertStatus, note?: string): Observable<ApiResponse<unknown>> {
    return this.http.put<ApiResponse<unknown>>(`${this.API}/${alertId}/status`, { status, note });
  }

  /**
   * GET /api/alerts/:id/logs
   */
  getAlertLogs(alertId: string): Observable<ApiResponse<{ logs: AlertLog[] }>> {
    return this.http.get<ApiResponse<{ logs: AlertLog[] }>>(`${this.API}/${alertId}/logs`);
  }

  /**
   * Helper: Get current GPS coordinates via browser Geolocation API
   */
  getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      });
    });
  }
}
