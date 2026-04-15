import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-medical-info',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="medical-container">
      <div class="page-header">
        <div>
          <h1>🩺 Medical Information</h1>
          <p>This data is automatically included in your emergency alert. Keep it current.</p>
        </div>
        <a routerLink="/profile/manage" class="btn-back">← Profile</a>
      </div>

      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div><p>Loading medical profile...</p>
      </div>

      <form *ngIf="!loading" [formGroup]="medicalForm" (ngSubmit)="onSubmit()">

        <!-- Blood Type & Basic -->
        <div class="form-card">
          <h3>🩸 Basic Medical Info</h3>
          <div class="form-row">
            <div class="form-group">
              <label>Blood Type</label>
              <select formControlName="bloodType">
                <option *ngFor="let bt of bloodTypes" [value]="bt">{{ bt }}</option>
              </select>
            </div>
          </div>

          <!-- Allergies -->
          <div class="form-group">
            <label>Allergies</label>
            <div class="tag-list">
              <div *ngFor="let tag of allergies.controls; let i = index" class="tag-item">
                <input [formControl]="getAllergyControl(i)" placeholder="e.g. Penicillin" />
                <button type="button" class="tag-remove" (click)="removeAllergy(i)">✕</button>
              </div>
              <button type="button" class="tag-add" (click)="addAllergy()">+ Add Allergy</button>
            </div>
          </div>

          <!-- Chronic Conditions -->
          <div class="form-group">
            <label>Chronic Conditions</label>
            <div class="tag-list">
              <div *ngFor="let tag of conditions.controls; let i = index" class="tag-item">
                <input [formControl]="getConditionControl(i)" placeholder="e.g. Diabetes Type 2" />
                <button type="button" class="tag-remove" (click)="removeCondition(i)">✕</button>
              </div>
              <button type="button" class="tag-add" (click)="addCondition()">+ Add Condition</button>
            </div>
          </div>

          <!-- Medications -->
          <div class="form-group">
            <label>Current Medications</label>
            <div class="tag-list">
              <div *ngFor="let tag of medications.controls; let i = index" class="tag-item">
                <input [formControl]="getMedicationControl(i)" placeholder="e.g. Metformin 500mg" />
                <button type="button" class="tag-remove" (click)="removeMedication(i)">✕</button>
              </div>
              <button type="button" class="tag-add" (click)="addMedication()">+ Add Medication</button>
            </div>
          </div>

          <!-- Additional Notes -->
          <div class="form-group">
            <label>Additional Medical Notes</label>
            <textarea formControlName="additionalNotes" rows="3"
              placeholder="Any other important medical information for emergency responders..."></textarea>
            <small class="hint">Max 500 characters. {{ medicalForm.get('additionalNotes')?.value?.length || 0 }}/500</small>
          </div>
        </div>

        <!-- Emergency Contacts — from Class Diagram MedicalProfile.emergencyContacts -->
        <div class="form-card">
          <div class="section-header">
            <h3>📞 Emergency Contacts</h3>
            <small>Up to 5 contacts. These will be SMS'd during an emergency.</small>
          </div>

          <div formArrayName="emergencyContacts">
            <div *ngFor="let contact of emergencyContacts.controls; let i = index"
              [formGroupName]="i" class="contact-card">
              <div class="contact-header">
                <strong>Contact {{ i + 1 }}</strong>
                <button type="button" class="btn-remove-contact" (click)="removeContact(i)">
                  Remove
                </button>
              </div>
              <div class="form-row three-col">
                <div class="form-group">
                  <label>Name</label>
                  <input formControlName="name" placeholder="Contact's name" />
                </div>
                <div class="form-group">
                  <label>Relationship</label>
                  <input formControlName="relationship" placeholder="e.g. Spouse, Parent" />
                </div>
                <div class="form-group">
                  <label>Mobile Number</label>
                  <input formControlName="contact" placeholder="10-digit number" maxlength="10" type="tel" />
                </div>
              </div>
            </div>

            <button type="button" class="btn-add-contact"
              [disabled]="emergencyContacts.length >= 5"
              (click)="addContact()">
              + Add Emergency Contact
              <small *ngIf="emergencyContacts.length >= 5"> (Max 5 reached)</small>
            </button>
          </div>
        </div>

        <!-- Actions -->
        <div *ngIf="successMessage" class="alert-success">✅ {{ successMessage }}</div>
        <div *ngIf="errorMessage" class="alert-error">⚠️ {{ errorMessage }}</div>

        <div class="form-actions">
          <button type="submit" class="btn-primary" [disabled]="saving">
            <span *ngIf="saving">🔄 Saving...</span>
            <span *ngIf="!saving">💾 Save Medical Profile</span>
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .medical-container { max-width: 800px; margin: 0 auto; padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-header h1 { margin: 0 0 4px; font-size: 1.5rem; color: #1a1a2e; }
    .page-header p { margin: 0; color: #777; font-size: 0.9rem; }
    .btn-back { padding: 8px 16px; border: 2px solid #ddd; border-radius: 8px; text-decoration: none; color: #555; font-size: 0.9rem; }
    .loading-state { text-align: center; padding: 60px; color: #999; }
    .spinner { width: 36px; height: 36px; border: 3px solid #f0f0f0; border-top-color: #e94560; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .form-card { background: white; border-radius: 12px; padding: 24px; margin-bottom: 20px; box-shadow: 0 2px 12px rgba(0,0,0,0.07); }
    .form-card h3 { margin: 0 0 20px; font-size: 1rem; color: #1a1a2e; }
    .section-header { margin-bottom: 16px; }
    .section-header small { color: #aaa; font-size: 0.82rem; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-row.three-col { grid-template-columns: 1fr 1fr 1fr; }
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; font-weight: 600; color: #333; margin-bottom: 6px; font-size: 0.85rem; }
    .form-group input, .form-group select, .form-group textarea { width: 100%; padding: 10px 13px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 0.9rem; transition: border 0.2s; box-sizing: border-box; font-family: inherit; }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus { outline: none; border-color: #e94560; }
    .hint { font-size: 0.78rem; color: #aaa; margin-top: 4px; display: block; }
    .tag-list { display: flex; flex-direction: column; gap: 8px; }
    .tag-item { display: flex; gap: 8px; align-items: center; }
    .tag-item input { flex: 1; padding: 8px 12px; border: 2px solid #e0e0e0; border-radius: 6px; font-size: 0.9rem; }
    .tag-item input:focus { outline: none; border-color: #e94560; }
    .tag-remove { width: 28px; height: 28px; border: none; background: #fdecea; color: #c62828; border-radius: 6px; cursor: pointer; font-size: 0.85rem; flex-shrink: 0; }
    .tag-add { align-self: flex-start; padding: 7px 14px; background: #f0f4f8; border: 2px dashed #ccc; border-radius: 6px; cursor: pointer; font-size: 0.85rem; color: #555; transition: all 0.2s; }
    .tag-add:hover { border-color: #e94560; color: #e94560; }
    .contact-card { background: #f9f9f9; border-radius: 10px; padding: 16px; margin-bottom: 14px; border: 1px solid #eee; }
    .contact-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .contact-header strong { font-size: 0.9rem; color: #1a1a2e; }
    .btn-remove-contact { padding: 4px 12px; background: #fdecea; border: none; color: #c62828; border-radius: 6px; cursor: pointer; font-size: 0.82rem; }
    .btn-add-contact { width: 100%; padding: 12px; background: white; border: 2px dashed #ccc; border-radius: 8px; cursor: pointer; color: #555; font-size: 0.9rem; margin-top: 4px; transition: all 0.2s; }
    .btn-add-contact:hover:not(:disabled) { border-color: #e94560; color: #e94560; }
    .btn-add-contact:disabled { opacity: 0.5; cursor: not-allowed; }
    .form-actions { display: flex; justify-content: flex-end; margin-top: 8px; }
    .btn-primary { padding: 12px 32px; background: #e94560; color: white; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: background 0.2s; }
    .btn-primary:disabled { background: #ccc; cursor: not-allowed; }
    .alert-success { background: #e8f5e9; border: 1px solid #4caf50; color: #2e7d32; padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; }
    .alert-error { background: #fdecea; border: 1px solid #f44336; color: #c62828; padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; }
    @media (max-width: 600px) { .form-row { grid-template-columns: 1fr; } .form-row.three-col { grid-template-columns: 1fr; } }
  `],
})
export class MedicalInfoComponent implements OnInit {
  medicalForm!: FormGroup;
  loading = true;
  saving = false;
  successMessage = '';
  errorMessage = '';

  bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.medicalForm = this.fb.group({
      bloodType: ['Unknown'],
      allergies: this.fb.array([]),
      chronicConditions: this.fb.array([]),
      currentMedications: this.fb.array([]),
      additionalNotes: ['', Validators.maxLength(500)],
      emergencyContacts: this.fb.array([]),
    });

    const userId = this.authService.currentUser?.id;
    if (!userId) return;

    this.userService.getMedicalProfile(userId).subscribe({
      next: (res) => {
        const mp = res.data?.medicalProfile;
        if (mp) {
          this.medicalForm.patchValue({
            bloodType: mp.bloodType,
            additionalNotes: mp.additionalNotes,
          });
          mp.allergies.forEach((a) => this.allergies.push(this.fb.control(a)));
          mp.chronicConditions.forEach((c) => this.conditions.push(this.fb.control(c)));
          mp.currentMedications.forEach((m) => this.medications.push(this.fb.control(m)));
          mp.emergencyContacts.forEach((ec) => this.emergencyContacts.push(this.createContactGroup(ec)));
        }
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  // FormArray getters
  get allergies(): FormArray { return this.medicalForm.get('allergies') as FormArray; }
  get conditions(): FormArray { return this.medicalForm.get('chronicConditions') as FormArray; }
  get medications(): FormArray { return this.medicalForm.get('currentMedications') as FormArray; }
  get emergencyContacts(): FormArray { return this.medicalForm.get('emergencyContacts') as FormArray; }

  // Typed control access for template (needed because Angular template strict mode)
  getAllergyControl(i: number) { return this.allergies.at(i) as any; }
  getConditionControl(i: number) { return this.conditions.at(i) as any; }
  getMedicationControl(i: number) { return this.medications.at(i) as any; }

  addAllergy() { this.allergies.push(this.fb.control('')); }
  removeAllergy(i: number) { this.allergies.removeAt(i); }
  addCondition() { this.conditions.push(this.fb.control('')); }
  removeCondition(i: number) { this.conditions.removeAt(i); }
  addMedication() { this.medications.push(this.fb.control('')); }
  removeMedication(i: number) { this.medications.removeAt(i); }

  createContactGroup(data?: any): FormGroup {
    return this.fb.group({
      name: [data?.name || '', Validators.required],
      relationship: [data?.relationship || '', Validators.required],
      contact: [data?.contact || '', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    });
  }

  addContact() {
    if (this.emergencyContacts.length < 5) {
      this.emergencyContacts.push(this.createContactGroup());
    }
  }

  removeContact(i: number) { this.emergencyContacts.removeAt(i); }

  onSubmit(): void {
    const userId = this.authService.currentUser?.id;
    if (!userId) return;

    this.saving = true;
    this.successMessage = '';
    this.errorMessage = '';

    const payload = {
      ...this.medicalForm.value,
      allergies: this.medicalForm.value.allergies.filter((a: string) => a.trim()),
      chronicConditions: this.medicalForm.value.chronicConditions.filter((c: string) => c.trim()),
      currentMedications: this.medicalForm.value.currentMedications.filter((m: string) => m.trim()),
    };

    this.userService.updateMedicalProfile(userId, payload).subscribe({
      next: () => {
        this.saving = false;
        this.successMessage = 'Medical profile saved successfully!';
        setTimeout(() => (this.successMessage = ''), 3000);
      },
      error: (err) => {
        this.saving = false;
        this.errorMessage = err.error?.message || 'Failed to save medical profile.';
      },
    });
  }
}
