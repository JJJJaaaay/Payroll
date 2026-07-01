import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CardModule } from 'primeng/card';
import { EmployeeService } from '../../core/services/employee.service';
import { PayrollService } from '../../core/services/payroll.service';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { Employee } from '../../core/interfaces/employee.model';

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [CommonModule, RouterModule, CardModule],
  template: `
    <div class="dashboard-home">
      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-icon">👥</div>
          <div class="stat-value">{{ totalEmployees }}</div>
          <div class="stat-label">Total Employees</div>
        </div>
        <div class="stat-card green">
          <div class="stat-icon">✅</div>
          <div class="stat-value">{{ activeEmployees }}</div>
          <div class="stat-label">Active Employees</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-icon">🏢</div>
          <div class="stat-value">{{ departments }}</div>
          <div class="stat-label">Departments</div>
        </div>
        <div class="stat-card gold">
          <div class="stat-icon">💰</div>
          <div class="stat-value">{{ totalPayroll | currency:'PHP':'symbol':'1.0-0' }}</div>
          <div class="stat-label">Monthly Payroll (est.)</div>
        </div>
      </div>

      <div class="secondary-stats">
        <div class="stat-card orange">
          <div class="stat-icon">📋</div>
          <div class="stat-value">{{ pendingLeaves }}</div>
          <div class="stat-label">Pending Leave Requests</div>
          <a routerLink="/leave-approvals" class="card-link">View →</a>
        </div>
        <div class="stat-card teal">
          <div class="stat-icon">⏰</div>
          <div class="stat-value">{{ pendingOT }}</div>
          <div class="stat-label">Pending OT Requests</div>
          <a routerLink="/ot-requests" class="card-link">View →</a>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">👤</div>
          <div class="stat-value">{{ pendingRegistrations }}</div>
          <div class="stat-label">Pending Registrations</div>
          <a routerLink="/employees" class="card-link">View →</a>
        </div>
        <div class="stat-card indigo">
          <div class="stat-icon">💳</div>
          <div class="stat-value">{{ activeLoans }}</div>
          <div class="stat-label">Active Loans</div>
          <a routerLink="/loans" class="card-link">View →</a>
        </div>
      </div>

      <div class="bottom-row">
        <p-card header="📋 Recent Employees" styleClass="recent-card">
          <ul class="emp-list" *ngIf="recentEmployees.length > 0">
            <li *ngFor="let emp of recentEmployees">
              <div class="emp-info">
                <strong>{{ emp.fullName }}</strong>
                <span class="emp-dept">{{ emp.department }}</span>
              </div>
              <span [class]="'badge ' + emp.employmentStatus">{{ emp.employmentStatus }}</span>
            </li>
          </ul>
          <p *ngIf="recentEmployees.length === 0" style="color:#94a3b8;text-align:center">No employees yet.</p>
        </p-card>

        <p-card header="💼 Payroll Periods" styleClass="recent-card">
          <ul class="emp-list" *ngIf="recentPeriods.length > 0">
            <li *ngFor="let p of recentPeriods">
              <div class="emp-info">
                <strong>{{ p.startDate }} → {{ p.endDate }}</strong>
              </div>
              <span [class]="'badge ' + p.status">{{ p.status }}</span>
            </li>
          </ul>
          <p *ngIf="recentPeriods.length === 0" style="color:#94a3b8;text-align:center">No payroll periods yet.</p>
        </p-card>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-home { padding: 1rem; }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .secondary-stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .stat-card {
      border-radius: 16px;
      padding: 1.25rem;
      text-align: center;
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
      transition: transform 0.2s;
      position: relative;
      background: white;
      border-top: 4px solid transparent;
    }
    .stat-card:hover { transform: translateY(-4px); }
    .stat-card.blue { border-top-color: #3b82f6; }
    .stat-card.green { border-top-color: #22c55e; }
    .stat-card.purple { border-top-color: #a855f7; }
    .stat-card.gold { border-top-color: #f59e0b; }
    .stat-card.orange { border-top-color: #f97316; }
    .stat-card.teal { border-top-color: #14b8a6; }
    .stat-card.red { border-top-color: #ef4444; }
    .stat-card.indigo { border-top-color: #6366f1; }
    .stat-icon { font-size: 2rem; margin-bottom: 0.4rem; }
    .stat-value { font-size: 1.6rem; font-weight: 700; color: #1e293b; }
    .stat-label { color: #64748b; font-size: 0.82rem; margin-top: 0.2rem; }
    .card-link { display: block; margin-top: 0.5rem; font-size: 0.8rem; color: #3b82f6; text-decoration: none; font-weight: 600; }
    .card-link:hover { text-decoration: underline; }
    .bottom-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
    .emp-list { list-style: none; padding: 0; margin: 0; }
    .emp-list li { display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0; border-bottom: 1px solid #f1f5f9; }
    .emp-list li:last-child { border-bottom: none; }
    .emp-info { display: flex; flex-direction: column; }
    .emp-dept { font-size: 0.8rem; color: #64748b; }
    .badge { padding: 0.2rem 0.6rem; border-radius: 20px; font-size: 0.72rem; font-weight: 600; text-transform: uppercase; }
    .badge.active { background: #dcfce7; color: #16a34a; }
    .badge.inactive { background: #fee2e2; color: #dc2626; }
    .badge.terminated { background: #f1f5f9; color: #64748b; }
    .badge.draft { background: #fef9c3; color: #ca8a04; }
    .badge.approved { background: #dcfce7; color: #16a34a; }
    .badge.released { background: #dbeafe; color: #2563eb; }
    @media (max-width: 768px) { .bottom-row { grid-template-columns: 1fr; } }
  `]
})
export class DashboardHomeComponent implements OnInit {
  private employeeService = inject(EmployeeService);
  private payrollService = inject(PayrollService);
  private http = inject(HttpClient);

  totalEmployees = 0;
  activeEmployees = 0;
  departments = 0;
  totalPayroll = 0;
  pendingLeaves = 0;
  pendingOT = 0;
  pendingRegistrations = 0;
  activeLoans = 0;
  recentEmployees: Employee[] = [];
  recentPeriods: any[] = [];

  ngOnInit() {
    forkJoin({
      employees: this.employeeService.getEmployees(),
      periods: this.payrollService.getPeriods(),
      leaves: this.http.get<any[]>('http://localhost:3000/leaveRequests?status=pending'),
      ot: this.http.get<any[]>('http://localhost:3000/otRequests?status=pending'),
      users: this.http.get<any[]>('http://localhost:3000/user?role=pending'),
      loans: this.http.get<any[]>('http://localhost:3000/loans?status=active')
    }).subscribe({
      next: ({ employees, periods, leaves, ot, users, loans }) => {
        this.totalEmployees = employees.length;
        this.activeEmployees = employees.filter(e => e.employmentStatus === 'active').length;
        this.departments = new Set(employees.map(e => e.department)).size;
        this.totalPayroll = employees.filter(e => e.employmentStatus === 'active').reduce((s, e) => s + e.basicSalary, 0);
        this.recentEmployees = [...employees].slice(-5).reverse();
        this.recentPeriods = [...periods].slice(-5).reverse();
        this.pendingLeaves = leaves.length;
        this.pendingOT = ot.length;
        this.pendingRegistrations = users.length;
        this.activeLoans = loans.length;
      }
    });
  }
}
