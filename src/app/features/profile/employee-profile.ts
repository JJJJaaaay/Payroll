import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Auth } from '../../core/services/auth';
import { EmployeeService } from '../../core/services/employee.service';
import { Employee } from '../../core/interfaces/employee.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-employee-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, CardModule, ButtonModule, InputTextModule],
  template: `
    <div class="profile-wrapper">
      <div class="page-header">
        <h2 class="page-title">👤 My Profile</h2>
        <p class="page-subtitle">View and update your personal information</p>
      </div>

      <div class="profile-grid" *ngIf="employee">

        <!-- LEFT: Profile Picture Card -->
        <div class="left-col">
          <p-card class="picture-card">
            <div class="avatar-section">
              <div class="avatar-container">
                <img
                  *ngIf="employee.profilePicture"
                  [src]="employee.profilePicture"
                  alt="Profile Photo"
                  class="avatar-img"
                />
                <div class="avatar-placeholder" *ngIf="!employee.profilePicture">
                  <i class="pi pi-user"></i>
                </div>
                <!-- Upload overlay -->
                <div class="avatar-overlay" (click)="triggerFileInput()">
                  <i class="pi pi-camera"></i>
                  <span>Change Photo</span>
                </div>
              </div>
              <input
                #fileInput
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                style="display:none"
                (change)="onFileSelected($event)"
              />
              <button
                pButton
                label="Upload Photo"
                icon="pi pi-upload"
                class="p-button-outlined p-button-sm upload-btn"
                (click)="triggerFileInput()"
              ></button>
              <small class="upload-hint">JPG, PNG, GIF, WEBP — max 2MB</small>
            </div>

            <div class="info-badges">
              <div class="info-badge">
                <span class="badge-label">Employee ID</span>
                <span class="badge-value">{{ employee.employeeId }}</span>
              </div>
              <div class="info-badge">
                <span class="badge-label">Role</span>
                <span class="badge-value">{{ formatRole(employee.role) }}</span>
              </div>
              <div class="info-badge">
                <span class="badge-label">Status</span>
                <span [class]="'status-badge ' + employee.employmentStatus">
                  {{ employee.employmentStatus | titlecase }}
                </span>
              </div>
              <div class="info-badge">
                <span class="badge-label">Department</span>
                <span class="badge-value">{{ employee.department }}</span>
              </div>
              <div class="info-badge">
                <span class="badge-label">Position</span>
                <span class="badge-value">{{ employee.position }}</span>
              </div>
              <div class="info-badge">
                <span class="badge-label">Date Hired</span>
                <span class="badge-value">{{ employee.hireDate }}</span>
              </div>
            </div>
          </p-card>
        </div>

        <!-- RIGHT: Personal Info + Change Password -->
        <div class="right-col">

          <!-- Personal Info -->
          <p-card class="info-card">
            <div class="card-section-header">
              <h3>📋 Personal Information</h3>
              <button pButton [label]="isEditingInfo ? 'Cancel' : 'Edit'"
                [icon]="isEditingInfo ? 'pi pi-times' : 'pi pi-pencil'"
                [class]="isEditingInfo ? 'p-button-secondary p-button-sm' : 'p-button-outlined p-button-sm'"
                (click)="toggleEditInfo()"></button>
            </div>

            <div class="info-form">
              <div class="form-row">
                <div class="field">
                  <label>First Name</label>
                  <input pInputText [(ngModel)]="editForm.firstName" [disabled]="!isEditingInfo" class="full-w" />
                </div>
                <div class="field">
                  <label>Last Name</label>
                  <input pInputText [(ngModel)]="editForm.lastName" [disabled]="!isEditingInfo" class="full-w" />
                </div>
              </div>
              <div class="field">
                <label>Email</label>
                <input pInputText [(ngModel)]="editForm.email" [disabled]="true" class="full-w readonly-field" />
                <small class="hint">Email cannot be changed here. Contact HR.</small>
              </div>
              <div class="field">
                <label>Phone Number</label>
                <input pInputText [(ngModel)]="editForm.phoneNumber" [disabled]="!isEditingInfo" class="full-w" placeholder="09XXXXXXXXX" />
              </div>
              <div class="field">
                <label>Address</label>
                <textarea [(ngModel)]="editForm.address" [disabled]="!isEditingInfo" rows="3"
                  class="p-inputtext full-w" placeholder="Complete address"></textarea>
              </div>

              <div class="form-actions" *ngIf="isEditingInfo">
                <button pButton label="Cancel" class="p-button-secondary" (click)="toggleEditInfo()"></button>
                <button pButton [label]="isSavingInfo ? 'Saving...' : 'Save Changes'"
                  [disabled]="isSavingInfo" class="p-button-primary"
                  (click)="savePersonalInfo()"></button>
              </div>
            </div>
          </p-card>

          <!-- Change Password -->
          <p-card class="info-card">
            <div class="card-section-header">
              <h3>🔒 Change Password</h3>
            </div>
            <div class="info-form">
              <div class="field">
                <label>Current Password <span class="req">*</span></label>
                <div class="password-input">
                  <input
                    [type]="showCurrentPw ? 'text' : 'password'"
                    [(ngModel)]="passwordForm.current"
                    class="p-inputtext full-w"
                    placeholder="Enter current password"
                  />
                  <button class="pw-toggle" (click)="showCurrentPw = !showCurrentPw">
                    <i [class]="showCurrentPw ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
                  </button>
                </div>
              </div>
              <div class="field">
                <label>New Password <span class="req">*</span></label>
                <div class="password-input">
                  <input
                    [type]="showNewPw ? 'text' : 'password'"
                    [(ngModel)]="passwordForm.newPw"
                    class="p-inputtext full-w"
                    placeholder="At least 8 characters"
                    (ngModelChange)="checkPasswordStrength()"
                  />
                  <button class="pw-toggle" (click)="showNewPw = !showNewPw">
                    <i [class]="showNewPw ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
                  </button>
                </div>
                <!-- Password strength indicator -->
                <div class="strength-bar" *ngIf="passwordForm.newPw">
                  <div class="strength-fill" [style.width]="passwordStrength + '%'"
                    [class]="'strength-' + passwordStrengthLabel.toLowerCase()"></div>
                </div>
                <small [class]="'strength-label-' + passwordStrengthLabel.toLowerCase()" *ngIf="passwordForm.newPw">
                  {{ passwordStrengthLabel }}
                </small>
              </div>
              <div class="field">
                <label>Confirm New Password <span class="req">*</span></label>
                <div class="password-input">
                  <input
                    [type]="showConfirmPw ? 'text' : 'password'"
                    [(ngModel)]="passwordForm.confirm"
                    class="p-inputtext full-w"
                    placeholder="Re-enter new password"
                  />
                  <button class="pw-toggle" (click)="showConfirmPw = !showConfirmPw">
                    <i [class]="showConfirmPw ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
                  </button>
                </div>
                <div class="p-error" *ngIf="passwordForm.confirm && passwordForm.newPw !== passwordForm.confirm">
                  Passwords do not match.
                </div>
              </div>

              <div class="form-actions">
                <button pButton
                  [label]="isChangingPw ? 'Changing...' : 'Change Password'"
                  icon="pi pi-lock"
                  [disabled]="isChangingPw || !canSubmitPassword()"
                  class="p-button-primary"
                  (click)="changePassword()">
                </button>
              </div>
            </div>
          </p-card>

        </div>
      </div>

      <!-- Loading state -->
      <div *ngIf="!employee" class="loading-state">
        <i class="pi pi-spin pi-spinner" style="font-size:2rem;color:#667eea"></i>
        <p>Loading profile...</p>
      </div>
    </div>
  `,
  styles: [`
    .profile-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
    .page-header { margin-bottom: 1.5rem; }
    .page-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { color: #5b6e8c; margin: 0; }

    .profile-grid {
      display: grid;
      grid-template-columns: 300px 1fr;
      gap: 1.5rem;
      align-items: start;
    }

    /* Avatar */
    .picture-card { border-radius: 20px; }
    .avatar-section { display: flex; flex-direction: column; align-items: center; padding: 1rem 0; gap: 0.75rem; }
    .avatar-container {
      position: relative;
      width: 150px; height: 150px;
      border-radius: 50%;
      overflow: hidden;
      border: 4px solid #667eea;
      cursor: pointer;
    }
    .avatar-img { width: 100%; height: 100%; object-fit: cover; }
    .avatar-placeholder {
      width: 100%; height: 100%;
      background: linear-gradient(135deg, #667eea, #764ba2);
      display: flex; align-items: center; justify-content: center;
    }
    .avatar-placeholder i { font-size: 4rem; color: white; }
    .avatar-overlay {
      position: absolute; inset: 0;
      background: rgba(0,0,0,0.55);
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      opacity: 0; transition: opacity 0.2s;
      color: white; gap: 0.4rem;
    }
    .avatar-overlay i { font-size: 1.5rem; }
    .avatar-overlay span { font-size: 0.75rem; font-weight: 600; }
    .avatar-container:hover .avatar-overlay { opacity: 1; }
    .upload-btn { border-radius: 30px; width: 100%; }
    .upload-hint { color: #94a3b8; font-size: 0.75rem; text-align: center; }

    /* Info badges */
    .info-badges { width: 100%; display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.5rem; }
    .info-badge { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0.75rem; background: #f8fafc; border-radius: 8px; }
    .badge-label { font-size: 0.78rem; color: #64748b; }
    .badge-value { font-size: 0.85rem; font-weight: 600; color: #1e293b; }
    .status-badge { padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; }
    .status-badge.active { background: #dcfce7; color: #16a34a; }
    .status-badge.inactive { background: #fee2e2; color: #dc2626; }
    .status-badge.terminated { background: #f1f5f9; color: #64748b; }

    /* Right col */
    .right-col { display: flex; flex-direction: column; gap: 1.5rem; }
    .info-card { border-radius: 20px; }
    .card-section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; }
    .card-section-header h3 { margin: 0; color: #1e293b; font-size: 1.1rem; }

    /* Form */
    .info-form { display: flex; flex-direction: column; gap: 0; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .field { margin-bottom: 1rem; }
    .field label { display: block; font-weight: 600; color: #475569; font-size: 0.85rem; margin-bottom: 0.4rem; }
    .req { color: #ef4444; }
    .full-w { width: 100%; }
    .readonly-field { background: #f8fafc !important; }
    .hint { color: #94a3b8; font-size: 0.75rem; }
    .form-actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem; }

    /* Password */
    .password-input { position: relative; display: flex; align-items: center; }
    .password-input .p-inputtext { flex: 1; padding-right: 2.5rem; }
    .pw-toggle { position: absolute; right: 0.5rem; background: none; border: none; cursor: pointer; color: #64748b; font-size: 1rem; padding: 0.25rem; }
    .strength-bar { height: 5px; background: #e2e8f0; border-radius: 5px; margin-top: 0.4rem; overflow: hidden; }
    .strength-fill { height: 100%; border-radius: 5px; transition: width 0.3s, background 0.3s; }
    .strength-fill.strength-weak { background: #ef4444; }
    .strength-fill.strength-medium { background: #f59e0b; }
    .strength-fill.strength-strong { background: #22c55e; }
    .strength-label-weak { color: #ef4444; font-size: 0.75rem; }
    .strength-label-medium { color: #f59e0b; font-size: 0.75rem; }
    .strength-label-strong { color: #22c55e; font-size: 0.75rem; }
    .p-error { color: #ef4444; font-size: 0.82rem; margin-top: 0.25rem; }

    .loading-state { text-align: center; padding: 3rem; color: #94a3b8; }

    @media (max-width: 900px) {
      .profile-grid { grid-template-columns: 1fr; }
      .form-row { grid-template-columns: 1fr; }
    }
  `]
})
export class EmployeeProfileComponent implements OnInit {
  private auth = inject(Auth);
  private employeeService = inject(EmployeeService);

  employee: Employee | null = null;
  currentUserId = '';
  isEditingInfo = false;
  isSavingInfo = false;
  isChangingPw = false;
  showCurrentPw = false;
  showNewPw = false;
  showConfirmPw = false;
  passwordStrength = 0;
  passwordStrengthLabel = 'Weak';

  editForm = {
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    address: ''
  };

  passwordForm = {
    current: '',
    newPw: '',
    confirm: ''
  };

  ngOnInit() {
    const user = this.auth.getUser();
    this.currentUserId = user?.id || '';
    this.loadProfile();
  }

  loadProfile() {
    this.employeeService.getEmployees().subscribe({
      next: (emps) => {
        const user = this.auth.getUser();
        this.employee = emps.find(e => e.email === user?.username) || null;
        if (this.employee) {
          this.editForm = {
            firstName: this.employee.firstName,
            lastName: this.employee.lastName,
            email: this.employee.email,
            phoneNumber: this.employee.phoneNumber || '',
            address: this.employee.address || ''
          };
        }
      },
      error: () => Swal.fire('Error', 'Failed to load profile', 'error')
    });
  }

  toggleEditInfo() {
    this.isEditingInfo = !this.isEditingInfo;
    if (!this.isEditingInfo && this.employee) {
      // Reset form on cancel
      this.editForm = {
        firstName: this.employee.firstName,
        lastName: this.employee.lastName,
        email: this.employee.email,
        phoneNumber: this.employee.phoneNumber || '',
        address: this.employee.address || ''
      };
    }
  }

  savePersonalInfo() {
    if (!this.employee || this.isSavingInfo) return;
    if (!this.editForm.firstName.trim() || !this.editForm.lastName.trim()) {
      Swal.fire('Incomplete', 'First and last name are required.', 'warning');
      return;
    }
    this.isSavingInfo = true;
    const updated: Employee = {
      ...this.employee,
      firstName: this.editForm.firstName.trim(),
      lastName: this.editForm.lastName.trim(),
      fullName: `${this.editForm.firstName.trim()} ${this.editForm.lastName.trim()}`,
      phoneNumber: this.editForm.phoneNumber,
      address: this.editForm.address
    };
    this.employeeService.updateEmployee(this.employee.id!, updated).subscribe({
      next: () => {
        this.isSavingInfo = false;
        this.employee = updated;
        this.isEditingInfo = false;
        Swal.fire('Saved', 'Profile updated successfully.', 'success');
      },
      error: () => {
        this.isSavingInfo = false;
        Swal.fire('Error', 'Failed to save profile', 'error');
      }
    });
  }

  triggerFileInput() {
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    input?.click();
  }

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      Swal.fire('File Too Large', 'Maximum file size is 2MB.', 'warning');
      return;
    }

    // Validate file type
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      Swal.fire('Invalid File', 'Only JPG, PNG, GIF, and WEBP images are allowed.', 'warning');
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      this.uploadProfilePicture(base64);
    };
    reader.readAsDataURL(file);
  }

  uploadProfilePicture(base64: string) {
    if (!this.employee) return;
    Swal.fire({ title: 'Uploading...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

    // Save to employee record
    const updated: Employee = { ...this.employee, profilePicture: base64 };
    this.employeeService.updateEmployee(this.employee.id!, updated).subscribe({
      next: () => {
        this.employee = updated;
        Swal.fire('Uploaded', 'Profile picture updated!', 'success');
      },
      error: () => Swal.fire('Error', 'Failed to upload photo', 'error')
    });
  }

  checkPasswordStrength() {
    const pw = this.passwordForm.newPw;
    let score = 0;
    if (pw.length >= 8) score += 25;
    if (pw.length >= 12) score += 15;
    if (/[A-Z]/.test(pw)) score += 20;
    if (/[0-9]/.test(pw)) score += 20;
    if (/[^A-Za-z0-9]/.test(pw)) score += 20;
    this.passwordStrength = Math.min(100, score);
    this.passwordStrengthLabel = score < 40 ? 'Weak' : score < 70 ? 'Medium' : 'Strong';
  }

  canSubmitPassword(): boolean {
    return !!(
      this.passwordForm.current &&
      this.passwordForm.newPw &&
      this.passwordForm.confirm &&
      this.passwordForm.newPw === this.passwordForm.confirm &&
      this.passwordForm.newPw.length >= 8 &&
      this.passwordForm.newPw !== this.passwordForm.current
    );
  }

  changePassword() {
    if (!this.canSubmitPassword() || this.isChangingPw) return;
    if (this.passwordForm.newPw === this.passwordForm.current) {
      Swal.fire('Invalid', 'New password must be different from current password.', 'warning');
      return;
    }
    this.isChangingPw = true;
    this.auth.changePassword(this.currentUserId, this.passwordForm.current, this.passwordForm.newPw).subscribe({
      next: () => {
        this.isChangingPw = false;
        this.passwordForm = { current: '', newPw: '', confirm: '' };
        this.passwordStrength = 0;
        Swal.fire('Password Changed', 'Your password has been updated successfully. Please login again.', 'success')
          .then(() => this.auth.logout());
      },
      error: (err) => {
        this.isChangingPw = false;
        Swal.fire('Error', err.message || 'Failed to change password.', 'error');
      }
    });
  }

  formatRole(role: string): string {
    const map: any = {
      hr_manager: 'HR Manager',
      hr_staff: 'HR Staff',
      department_head: 'Department Head',
      employee: 'Employee'
    };
    return map[role] || role;
  }
}
