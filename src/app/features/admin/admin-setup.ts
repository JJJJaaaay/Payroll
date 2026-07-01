import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { HttpClient } from '@angular/common/http';
import { Auth } from '../../core/services/auth';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-admin-setup',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule, TooltipModule],
  template: `
    <div class="admin-wrapper">
      <div class="page-header">
        <div>
          <h2 class="page-title">⚙️ Admin Setup</h2>
          <p class="page-subtitle">User management, system settings & audit logs</p>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button pButton [class]="activeTab === 'users' ? 'p-button-primary' : 'p-button-outlined'" label="👥 User Management" (click)="activeTab='users'"></button>
        <button pButton [class]="activeTab === 'settings' ? 'p-button-primary' : 'p-button-outlined'" label="⚙️ System Settings" (click)="activeTab='settings'"></button>
        <button pButton [class]="activeTab === 'audit' ? 'p-button-primary' : 'p-button-outlined'" label="📋 Audit Logs" (click)="activeTab='audit'; loadAuditLogs()"></button>
      </div>

      <!-- USER MANAGEMENT -->
      <div *ngIf="activeTab === 'users'">
        <p-card>
          <div class="section-header">
            <h3>All System Users</h3>
          </div>
          <p-table [value]="users" [paginator]="true" [rows]="10" styleClass="p-datatable-sm">
            <ng-template pTemplate="header">
              <tr>
                <th>Full Name</th>
                <th>Username (Email)</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-u>
              <tr>
                <td>{{ u.fullName }}</td>
                <td>{{ u.username }}</td>
                <td>
                  <select [(ngModel)]="u.role" class="role-select" (change)="updateRole(u)">
                    <option value="hr_manager">HR Manager</option>
                    <option value="hr_staff">HR Staff</option>
                    <option value="department_head">Department Head</option>
                    <option value="employee">Employee</option>
                    <option value="pending">Pending</option>
                  </select>
                </td>
                <td>
                  <button pButton icon="pi pi-key" class="p-button-rounded p-button-info p-button-text"
                    pTooltip="Reset Password" (click)="resetPassword(u)"></button>
                  <button pButton icon="pi pi-trash" class="p-button-rounded p-button-danger p-button-text"
                    pTooltip="Delete User" (click)="deleteUser(u)"
                    [disabled]="u.username === currentUsername"></button>
                </td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>

      <!-- SYSTEM SETTINGS -->
      <div *ngIf="activeTab === 'settings'">
        <p-card>
          <div class="section-header"><h3>System Settings</h3></div>
          <div class="settings-grid">
            <div class="setting-card">
              <div class="setting-icon">⏱️</div>
              <div class="setting-info">
                <strong>Session Timeout</strong>
                <p>Auto-lock after inactivity</p>
              </div>
              <div class="setting-value">
                <select [(ngModel)]="settings.sessionTimeout" class="p-inputtext" (change)="saveSettings()">
                  <option [value]="3">3 minutes</option>
                  <option [value]="5">5 minutes</option>
                  <option [value]="10">10 minutes</option>
                  <option [value]="15">15 minutes</option>
                  <option [value]="30">30 minutes</option>
                </select>
              </div>
            </div>
            <div class="setting-card">
              <div class="setting-icon">🔄</div>
              <div class="setting-info">
                <strong>Offset Policy</strong>
                <p>Allow 5pm-7pm offset for late arrivals</p>
              </div>
              <div class="setting-value">
                <label class="toggle-switch">
                  <input type="checkbox" [(ngModel)]="settings.offsetPolicy" (change)="saveSettings()" />
                  <span class="slider"></span>
                </label>
                <small>{{ settings.offsetPolicy ? 'Enabled' : 'Disabled' }}</small>
              </div>
            </div>
            <div class="setting-card">
              <div class="setting-icon">📅</div>
              <div class="setting-info">
                <strong>Working Days per Month</strong>
                <p>Used for daily rate computation</p>
              </div>
              <div class="setting-value">
                <input type="number" [(ngModel)]="settings.workingDaysPerMonth" min="20" max="26"
                  class="p-inputtext small-input" (change)="saveSettings()" /> days
              </div>
            </div>
            <div class="setting-card">
              <div class="setting-icon">🔐</div>
              <div class="setting-info">
                <strong>Max Login Attempts</strong>
                <p>Before account lockout (coming soon)</p>
              </div>
              <div class="setting-value">
                <input type="number" [(ngModel)]="settings.maxLoginAttempts" min="3" max="10"
                  class="p-inputtext small-input" (change)="saveSettings()" />
              </div>
            </div>
            <div class="setting-card">
              <div class="setting-icon">📧</div>
              <div class="setting-info">
                <strong>Company Email Domain</strong>
                <p>Required domain for registration</p>
              </div>
              <div class="setting-value">
                <input type="text" [(ngModel)]="settings.emailDomain"
                  class="p-inputtext" (change)="saveSettings()" placeholder="@payroll.com" />
              </div>
            </div>
          </div>
          <div class="save-note" *ngIf="settingsSaved">✅ Settings saved!</div>
        </p-card>
      </div>

      <!-- AUDIT LOGS -->
      <div *ngIf="activeTab === 'audit'">
        <p-card>
          <div class="section-header">
            <h3>Audit Logs</h3>
            <button pButton label="Clear Logs" icon="pi pi-trash" class="p-button-danger p-button-sm"
              (click)="clearLogs()"></button>
          </div>
          <p-table [value]="auditLogs" [paginator]="true" [rows]="15" styleClass="p-datatable-sm">
            <ng-template pTemplate="header">
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Action</th>
                <th>Module</th>
                <th>Details</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-log>
              <tr>
                <td><small>{{ log.timestamp | date:'MMM d, y h:mm a' }}</small></td>
                <td>{{ log.user }}</td>
                <td><span [class]="'badge action-' + log.action.toLowerCase()">{{ log.action }}</span></td>
                <td>{{ log.module }}</td>
                <td><small>{{ log.details }}</small></td>
              </tr>
            </ng-template>
            <ng-template pTemplate="emptymessage">
              <tr><td colspan="5" style="text-align:center;padding:2rem;">No audit logs found.</td></tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>
    </div>
  `,
  styles: [`
    .admin-wrapper { padding: 1.5rem; background: #f5f6fa; min-height: 100vh; }
    .page-header { margin-bottom: 1.5rem; }
    .page-title { margin: 0; font-size: 1.8rem; font-weight: 700; color: #1e293b; }
    .page-subtitle { color: #5b6e8c; margin: 0; }
    .tabs { display: flex; gap: 0.5rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .section-header h3 { margin: 0; color: #1e293b; }
    .role-select { padding: 0.3rem 0.5rem; border-radius: 6px; border: 1px solid #cbd5e1; font-size: 0.85rem; }
    .settings-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; }
    .setting-card { background: #f8fafc; border-radius: 12px; padding: 1rem; display: flex; align-items: center; gap: 1rem; border: 1px solid #e2e8f0; }
    .setting-icon { font-size: 2rem; min-width: 40px; text-align: center; }
    .setting-info { flex: 1; }
    .setting-info strong { display: block; color: #1e293b; }
    .setting-info p { margin: 0; font-size: 0.8rem; color: #64748b; }
    .setting-value { display: flex; flex-direction: column; align-items: flex-end; gap: 0.25rem; }
    .setting-value small { color: #64748b; font-size: 0.75rem; }
    .small-input { width: 70px; padding: 0.4rem; border-radius: 6px; border: 1px solid #cbd5e1; text-align: center; }
    .toggle-switch { position: relative; display: inline-block; width: 44px; height: 24px; }
    .toggle-switch input { opacity: 0; width: 0; height: 0; }
    .slider { position: absolute; cursor: pointer; inset: 0; background: #cbd5e1; border-radius: 24px; transition: .3s; }
    .slider:before { content: ''; position: absolute; height: 18px; width: 18px; left: 3px; bottom: 3px; background: white; border-radius: 50%; transition: .3s; }
    input:checked + .slider { background: #667eea; }
    input:checked + .slider:before { transform: translateX(20px); }
    .save-note { color: #16a34a; font-weight: 600; margin-top: 1rem; }
    .badge { padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.72rem; font-weight: 600; text-transform: uppercase; }
    .badge.action-login { background: #dbeafe; color: #2563eb; }
    .badge.action-create { background: #dcfce7; color: #16a34a; }
    .badge.action-update { background: #fef9c3; color: #ca8a04; }
    .badge.action-delete { background: #fee2e2; color: #dc2626; }
    .badge.action-approve { background: #dcfce7; color: #16a34a; }
    @media (max-width: 768px) { .settings-grid { grid-template-columns: 1fr; } .tabs { flex-direction: column; } }
  `]
})
export class AdminSetupComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(Auth);
  private baseUrl = 'http://localhost:3000';

  activeTab = 'users';
  users: any[] = [];
  auditLogs: any[] = [];
  currentUsername = '';
  settingsSaved = false;

  settings = {
    sessionTimeout: 10,
    offsetPolicy: false,
    workingDaysPerMonth: 22,
    maxLoginAttempts: 5,
    emailDomain: '@payroll.com'
  };

  ngOnInit() {
    this.currentUsername = this.auth.getUser()?.username || '';
    this.loadUsers();
    this.loadSettings();
  }

  loadUsers() {
    this.http.get<any[]>(`${this.baseUrl}/user`).subscribe({
      next: (data) => this.users = data,
      error: () => Swal.fire('Error', 'Failed to load users', 'error')
    });
  }

  loadSettings() {
    this.http.get<any[]>(`${this.baseUrl}/systemSettings`).subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          this.settings = { ...this.settings, ...data[0] };
        }
      },
      error: () => {} // settings collection may not exist yet, use defaults
    });
  }

  loadAuditLogs() {
    this.http.get<any[]>(`${this.baseUrl}/auditLogs`).subscribe({
      next: (data) => this.auditLogs = data.sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
      error: () => this.auditLogs = []
    });
  }

  updateRole(user: any) {
    this.http.patch(`${this.baseUrl}/user/${user.id}`, { role: user.role }).subscribe({
      next: () => Swal.fire('Updated', `${user.fullName}'s role updated to ${user.role}`, 'success'),
      error: () => Swal.fire('Error', 'Failed to update role', 'error')
    });
  }

  resetPassword(user: any) {
    Swal.fire({
      title: 'Reset Password',
      html: `Set new password for <strong>${user.fullName}</strong>`,
      input: 'password',
      inputPlaceholder: 'New password (min 8 chars)',
      showCancelButton: true,
      confirmButtonText: 'Reset',
      inputValidator: (val) => {
        if (!val || val.length < 8) return 'Password must be at least 8 characters';
        return null;
      }
    }).then(r => {
      if (!r.isConfirmed || !r.value) return;
      this.http.patch(`${this.baseUrl}/user/${user.id}`, { password: r.value }).subscribe({
        next: () => Swal.fire('Done', 'Password reset successfully.', 'success'),
        error: () => Swal.fire('Error', 'Failed to reset password', 'error')
      });
    });
  }

  deleteUser(user: any) {
    Swal.fire({
      title: 'Delete User',
      text: `Delete user ${user.fullName}? This cannot be undone.`,
      icon: 'warning', showCancelButton: true,
      confirmButtonColor: '#d33', confirmButtonText: 'Delete'
    }).then(r => {
      if (!r.isConfirmed) return;
      this.http.delete(`${this.baseUrl}/user/${user.id}`).subscribe({
        next: () => { Swal.fire('Deleted', 'User deleted.', 'success'); this.loadUsers(); },
        error: () => Swal.fire('Error', 'Failed to delete', 'error')
      });
    });
  }

  saveSettings() {
    this.http.get<any[]>(`${this.baseUrl}/systemSettings`).subscribe({
      next: (existing) => {
        const call = existing && existing.length > 0
          ? this.http.put(`${this.baseUrl}/systemSettings/${existing[0].id}`, { id: existing[0].id, ...this.settings })
          : this.http.post(`${this.baseUrl}/systemSettings`, this.settings);
        call.subscribe({
          next: () => {
            this.settingsSaved = true;
            setTimeout(() => this.settingsSaved = false, 2000);
          }
        });
      },
      error: () => {
        // Create settings collection entry
        this.http.post(`${this.baseUrl}/systemSettings`, this.settings).subscribe();
      }
    });
  }

  clearLogs() {
    Swal.fire({
      title: 'Clear Audit Logs',
      text: 'This will permanently delete all audit logs. Continue?',
      icon: 'warning', showCancelButton: true,
      confirmButtonColor: '#d33', confirmButtonText: 'Clear All'
    }).then(r => {
      if (!r.isConfirmed) return;
      // Delete logs one by one (json-server has no bulk delete)
      const deletes = this.auditLogs.map(log =>
        this.http.delete(`${this.baseUrl}/auditLogs/${log.id}`).toPromise()
      );
      Promise.all(deletes).then(() => {
        this.auditLogs = [];
        Swal.fire('Cleared', 'Audit logs cleared.', 'success');
      });
    });
  }
}
