import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HospitalService } from '../../../core/services/hospital.service';
import { Hospital } from '../../../models';

@Component({
  selector: 'app-approve-hospital',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="hospital-container">
      <div class="page-header">
        <div>
          <h1>🏥 Hospital Management</h1>
          <p>Register and approve hospitals in the MEANS network.</p>
        </div>
      </div>

      <!-- Register Hospital Form -->
      <div class="form-card">
        <h3>Register New Hospital</h3>
        <div *ngIf="regSuccess" class="alert-success">✅ {{ regSuccess }}</div>
        <div *ngIf="regError" class="alert-error">⚠️ {{ regError }}</div>

        <form [formGroup]="hospitalForm" (ngSubmit)="registerHospital()">
          <div class="form-row">
            <div class="form-group">
              <label>Hospital Name</label>
              <input formControlName="name" placeholder="e.g. Apollo Hospital" />
            </div>
            <div class="form-group">
              <label>Registration Number</label>
              <input formControlName="registrationNumber" placeholder="MCI/State Reg. No." />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Email</label>
              <input formControlName="email" type="email" placeholder="hospital@example.com" />
            </div>
            <div class="form-group">
              <label>Contact Number</label>
              <input formControlName="contact" placeholder="10-digit number" maxlength="15" />
            </div>
          </div>
          <div class="form-group">
            <label>Address</label>
            <input formControlName="address" placeholder="Full address" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Latitude</label>
              <input formControlName="latitude" type="number" placeholder="e.g. 19.0760" />
            </div>
            <div class="form-group">
              <label>Longitude</label>
              <input formControlName="longitude" type="number" placeholder="e.g. 72.8777" />
            </div>
            <div class="form-group">
              <label>Available Beds</label>
              <input formControlName="availableBeds" type="number" placeholder="0" min="0" />
            </div>
          </div>
          <button type="submit" class="btn-primary" [disabled]="registering">
            <span *ngIf="registering">🔄 Registering...</span>
            <span *ngIf="!registering">Register Hospital</span>
          </button>
        </form>
      </div>

      <!-- Hospitals List -->
      <div class="section">
        <h3>All Hospitals</h3>
        <div *ngIf="loading" class="loading-state"><div class="spinner"></div><p>Loading...</p></div>
        <div *ngIf="!loading && hospitals.length === 0" class="empty-state">No hospitals registered yet.</div>
        <div *ngIf="!loading" class="hospitals-list">
          <div *ngFor="let h of hospitals" class="hospital-card">
            <div class="hospital-info">
              <strong>{{ h.name }}</strong>
              <span class="hospital-address">{{ h.address }}</span>
              <span class="beds">🛏️ {{ h.availableBeds }} beds available</span>
            </div>
            <div class="hospital-actions">
              <span class="verified-badge" *ngIf="h.isVerified">✅ Verified</span>
              <button *ngIf="!h.isVerified" class="btn-approve"
                (click)="approveHospital(h.id)"
                [disabled]="approvingId === h.id">
                <span *ngIf="approvingId === h.id">Approving...</span>
                <span *ngIf="approvingId !== h.id">Approve</span>
              </button>
              <span class="pending-badge" *ngIf="!h.isVerified && approvingId !== h.id">⏳ Pending</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .hospital-container { max-width: 900px; margin: 0 auto; padding: 24px; }
    .page-header { margin-bottom: 24px; }
    .page-header h1 { margin: 0 0 4px; font-size: 1.6rem; color: #1a1a2e; }
    .page-header p { margin: 0; color: #777; font-size: 0.9rem; }
    .form-card, .section { background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 12px rgba(0,0,0,0.07); margin-bottom: 20px; }
    .form-card h3, .section h3 { margin: 0 0 20px; font-size: 1rem; color: #1a1a2e; }
    .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; }
    .form-group { margin-bottom: 14px; }
    .form-group label { display: block; font-weight: 600; color: #333; margin-bottom: 5px; font-size: 0.85rem; }
    .form-group input { width: 100%; padding: 10px 13px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.9rem; box-sizing: border-box; }
    .form-group input:focus { outline: none; border-color: #e94560; }
    .btn-primary { padding: 11px 24px; background: #e94560; color: white; border: none; border-radius: 8px; font-size: 0.95rem; font-weight: 600; cursor: pointer; margin-top: 4px; }
    .btn-primary:disabled { background: #ccc; cursor: not-allowed; }
    .alert-success { background: #e8f5e9; border: 1px solid #4caf50; color: #2e7d32; padding: 10px 14px; border-radius: 8px; margin-bottom: 14px; font-size: 0.9rem; }
    .alert-error { background: #fdecea; border: 1px solid #f44336; color: #c62828; padding: 10px 14px; border-radius: 8px; margin-bottom: 14px; font-size: 0.9rem; }
    .loading-state { text-align: center; padding: 30px; color: #999; }
    .spinner { width: 32px; height: 32px; border: 3px solid #f0f0f0; border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 10px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .empty-state { text-align: center; color: #aaa; padding: 30px; }
    .hospitals-list { display: flex; flex-direction: column; gap: 12px; }
    .hospital-card { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; background: #f9f9f9; border-radius: 8px; border: 1px solid #eee; }
    .hospital-info { display: flex; flex-direction: column; gap: 3px; }
    .hospital-info strong { color: #1a1a2e; font-size: 0.95rem; }
    .hospital-address { font-size: 0.82rem; color: #888; }
    .beds { font-size: 0.82rem; color: #555; }
    .hospital-actions { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
    .verified-badge { background: #e8f5e9; color: #2e7d32; padding: 4px 12px; border-radius: 10px; font-size: 0.8rem; font-weight: 600; }
    .pending-badge { background: #fff8e1; color: #f57f17; padding: 4px 12px; border-radius: 10px; font-size: 0.8rem; font-weight: 600; }
    .btn-approve { padding: 6px 16px; background: #4caf50; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 0.85rem; font-weight: 600; }
    .btn-approve:disabled { background: #ccc; cursor: not-allowed; }
  `],
})
export class ApproveHospitalComponent implements OnInit {
  hospitals: Hospital[] = [];
  loading = true;
  registering = false;
  approvingId: string | null = null;
  regSuccess = '';
  regError = '';
  hospitalForm!: FormGroup;

  constructor(private hospitalService: HospitalService, private fb: FormBuilder) {}

  ngOnInit(): void {
    this.hospitalForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      contact: ['', Validators.required],
      address: ['', Validators.required],
      registrationNumber: [''],
      latitude: ['', Validators.required],
      longitude: ['', Validators.required],
      availableBeds: [0],
    });
    this.loadHospitals();
  }

  loadHospitals(): void {
    this.hospitalService.getAllHospitals().subscribe({
      next: (res) => { this.hospitals = res.data || []; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  registerHospital(): void {
    if (this.hospitalForm.invalid) { this.hospitalForm.markAllAsTouched(); return; }
    this.registering = true;
    this.regSuccess = '';
    this.regError = '';
    this.hospitalService.registerHospital(this.hospitalForm.value).subscribe({
      next: () => {
        this.registering = false;
        this.regSuccess = 'Hospital registered! Pending verification.';
        this.hospitalForm.reset();
        this.loadHospitals();
      },
      error: (err) => {
        this.registering = false;
        this.regError = err.error?.message || 'Registration failed.';
      },
    });
  }

  approveHospital(id: string): void {
    this.approvingId = id;
    this.hospitalService.approveHospital(id).subscribe({
      next: () => {
        this.approvingId = null;
        this.loadHospitals();
      },
      error: () => { this.approvingId = null; },
    });
  }
}
