import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, MedicalProfile, ApiResponse } from '../../models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly API = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  getUserById(userId: string): Observable<ApiResponse<{ user: User }>> {
    return this.http.get<ApiResponse<{ user: User }>>(`${this.API}/${userId}`);
  }

  updateUser(userId: string, data: Partial<User>): Observable<ApiResponse<{ user: User }>> {
    return this.http.put<ApiResponse<{ user: User }>>(`${this.API}/${userId}`, data);
  }

  getMedicalProfile(userId: string): Observable<ApiResponse<{ medicalProfile: MedicalProfile }>> {
    return this.http.get<ApiResponse<{ medicalProfile: MedicalProfile }>>(`${this.API}/${userId}/medical`);
  }

  updateMedicalProfile(userId: string, data: Partial<MedicalProfile>): Observable<ApiResponse<{ medicalProfile: MedicalProfile }>> {
    return this.http.put<ApiResponse<{ medicalProfile: MedicalProfile }>>(`${this.API}/${userId}/medical`, data);
  }

  updateLocation(userId: string, longitude: number, latitude: number): Observable<ApiResponse<unknown>> {
    return this.http.put<ApiResponse<unknown>>(`${this.API}/${userId}/location`, { longitude, latitude });
  }
}
