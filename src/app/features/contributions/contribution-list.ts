import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ContributionService } from '../../core/services/contribution.service';
import { ContributionBracket } from '../../core/interfaces/contribution.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-contribution-list',
  standalone: true,
  imports: [CommonModule, TableModule, ButtonModule, CardModule],
  template: `
    <div class="list-wrapper">
      <div class="list-container">
        <div class="header-actions">
          <div>
            <h2 class="page-title">🏦 Government Contributions</h2>
            <p class="page-subtitle">SSS, PhilHealth, Pag-IBIG brackets</p>
          </div>
          <button
            pButton
            label="Add Bracket"
            icon="pi pi-plus"
            class="p-button-success add-btn"
            (click)="goToAdd()"
          ></button>
        </div>

        <p-card class="table-card">
          <p-table [value]="contributions" [paginator]="true" [rows]="10">
            <ng-template pTemplate="header">
              <tr>
                <th>Type</th>
                <th>Salary From</th>
                <th>Salary To</th>
                <th>Employee Share</th>
                <th>Employer Share</th>
                <th>Year</th>
                <th>Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-c>
              <tr>
                <td>{{ c.type | uppercase }}</td>
                <td>{{ c.salaryFrom | currency: 'PHP' }}</td>
                <td>{{ c.salaryTo | currency: 'PHP' }}</td>
                <td>{{ c.employeeShare | currency: 'PHP' }}</td>
                <td>{{ c.employerShare | currency: 'PHP' }}</td>
                <td>{{ c.year }}</td>
                <td>
                  <button
                    pButton
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-warning p-button-text"
                    (click)="edit(c)"
                  ></button>
                  <button
                    pButton
                    icon="pi pi-trash"
                    class="p-button-rounded p-button-danger p-button-text"
                    (click)="deleteContribution(c)"
                  ></button>
                </td>
              </tr>
            </ng-template>
          </p-table>
        </p-card>
      </div>
    </div>
  `,
  styles: [
    `
      .list-wrapper {
        background: linear-gradient(135deg, #f0f2f5 0%, #e0e5ec 100%);
        min-height: calc(100vh - 120px);
        padding: 2rem;
      }
      .list-container {
        max-width: 1200px;
        margin: 0 auto;
      }
      .header-actions {
        display: flex;
        justify-content: space-between;
        margin-bottom: 1.5rem;
      }
      .page-title {
        margin: 0;
        font-size: 1.8rem;
        font-weight: 700;
        background: linear-gradient(135deg, #1e293b, #2d3a4e);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      .page-subtitle {
        color: #5b6e8c;
        margin: 0;
      }
      .add-btn {
        border-radius: 30px;
        padding: 0.5rem 1.2rem;
      }
      .table-card {
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 15px 35px rgba(0, 0, 0, 0.1);
      }
    `,
  ],
})
export class ContributionListComponent implements OnInit {
  private contributionService = inject(ContributionService);
  private router = inject(Router);
  contributions: ContributionBracket[] = [];

  ngOnInit() {
    this.load();
  }

  load() {
    this.contributionService.getContributions().subscribe({
      next: (data) => (this.contributions = data),
      error: () => Swal.fire('Error', 'Failed to load', 'error'),
    });
  }

  edit(c: ContributionBracket) {
    this.router.navigate([`/contributions/edit/${c.id}`]);
  }

  deleteContribution(c: ContributionBracket) {
    Swal.fire({
      title: 'Delete Bracket',
      text: `Delete ${c.type} bracket for salary range ${c.salaryFrom}-${c.salaryTo}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Delete',
    }).then((result) => {
      if (result.isConfirmed) {
        this.contributionService.deleteContribution(c.id!).subscribe({
          next: () => {
            Swal.fire('Deleted', 'Bracket removed', 'success');
            this.load();
          },
          error: () => Swal.fire('Error', 'Cannot delete', 'error'),
        });
      }
    });
  }

  goToAdd() {
    this.router.navigate(['/contributions/add']);
  }
}
