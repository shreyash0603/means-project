import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Hospital, ApiResponse, PaginatedResponse, DashboardStats, User } from '../../models';

@Injectable({ providedIn: 'root' })
export class HospitalService {
  private readonly API = `${environment.apiUrl}/hospitals`;

  constructor(private http: HttpClient) {}

  getNearestHospital(longitude: number, latitude: number, radius = 10): Observable<ApiResponse<{ hospital: Hospital }>> {
    const params = new HttpParams()
      .set('longitude', longitude)
      .set('latitude', latitude)
      .set('radius', radius);
    return this.http.get<ApiResponse<{ hospital: Hospital }>>(`${this.API}/nearest`, { params });
  }

  getAllHospitals(page = 1, limit = 20): Observable<PaginatedResponse<Hospital>> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<PaginatedResponse<Hospital>>(this.API, { params });
  }

  registerHospital(data: Partial<Hospital> & { longitude: number; latitude: number }): Observable<ApiResponse<{ hospital: Hospital }>> {
    return this.http.post<ApiResponse<{ hospital: Hospital }>>(this.API, data);
  }

  approveHospital(hospitalId: string): Observable<ApiResponse<{ hospital: Hospital }>> {
    return this.http.put<ApiResponse<{ hospital: Hospital }>>(`${this.API}/${hospitalId}/approve`, {});
  }

  updateBedStatus(hospitalId: string, availableBeds: number): Observable<ApiResponse<unknown>> {
    return this.http.put<ApiResponse<unknown>>(`${this.API}/${hospitalId}/beds`, { availableBeds });
  }
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly API = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  getDashboardStats(): Observable<ApiResponse<{ stats: DashboardStats; recentAlerts: unknown[] }>> {
    return this.http.get<ApiResponse<{ stats: DashboardStats; recentAlerts: unknown[] }>>(`${this.API}/dashboard`);
  }

  getAllUsers(page = 1, limit = 20, role?: string): Observable<PaginatedResponse<User>> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (role) params = params.set('role', role);
    return this.http.get<PaginatedResponse<User>>(`${this.API}/users`, { params });
  }

  deactivateUser(userId: string): Observable<ApiResponse<unknown>> {
    return this.http.put<ApiResponse<unknown>>(`${this.API}/users/${userId}/deactivate`, {});
  }

  updateUserRole(userId: string, role: string): Observable<ApiResponse<unknown>> {
    return this.http.put<ApiResponse<unknown>>(`${this.API}/users/${userId}/role`, { role });
  }
}
