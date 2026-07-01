import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ButtonModule } from 'primeng/button';
import { FormsModule } from '@angular/forms';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { passwordMismatchvalidator } from '../../../shared/password-mismatch.directive';
import { AutoCapitalizeDirective } from '../../../shared/auto-capitalize.directive';
import { Auth } from '../../../core/services/auth';
import { DepartmentService } from '../../../core/services/department.service';
import { Department } from '../../../core/interfaces/department.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    CommonModule,
    CardModule,
    InputTextModule,
    PasswordModule,
    ButtonModule,
    RouterModule,
    AutoCompleteModule,
    AutoCapitalizeDirective,
  ],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class RegisterComponent implements OnInit {
  private authService = inject(Auth);
  private departmentService = inject(DepartmentService);
  public router = inject(Router);

  bubbles: any[] = [];
  departmentsList: Department[] = [];
  filteredDepartments: Department[] = [];
  selectedDepartment: any = null;

  registerForm = new FormGroup(
    {
      firstName: new FormControl('', [Validators.required, Validators.pattern('^[A-Za-z]{2,50}$')]),
      lastName: new FormControl('', [Validators.required, Validators.pattern('^[A-Za-z]{2,50}$')]),
      email: new FormControl('', [
        Validators.required,
        Validators.pattern('^[a-zA-Z0-9._%+-]+@payroll\\.com$'),
      ]),
      password: new FormControl('', [Validators.required, Validators.minLength(6)]),
      confirmPassword: new FormControl('', [Validators.required]),
      department: new FormControl('', [Validators.required]),
      position: new FormControl('', [Validators.required]),
      hireDate: new FormControl('', [Validators.required, this.validateHireDate.bind(this)]),
      basicSalary: new FormControl('', [
        Validators.required,
        Validators.min(1),
        Validators.max(500000),
      ]),
      phoneNumber: new FormControl('', [Validators.required, Validators.pattern('^[0-9]{11}$')]),
      address: new FormControl(''),
    },
    { validators: passwordMismatchvalidator },
  );

  positions: string[] = [
    'Manager',
    'Supervisor',
    'Staff',
    'Associate',
    'Developer',
    'Analyst',
    'Coordinator',
    'Director',
    'VP',
  ];

  ngOnInit() {
    this.createBubbles();
    this.departmentService.getDepartments().subscribe({
      next: (data) => {
        this.departmentsList = data.filter((d) => d.status === 'active');
      },
      error: () => console.error('Failed to load departments'),
    });
  }

  createBubbles() {
    this.bubbles = [];
    for (let i = 0; i < 20; i++) {
      this.bubbles.push({
        size: Math.random() * 100 + 30,
        left: Math.random() * 100,
        top: Math.random() * 100,
      });
    }
  }

  searchDepartment(event: any) {
    const query = event.query.toLowerCase();
    this.filteredDepartments = this.departmentsList.filter(
      (dept) => dept.name.toLowerCase().includes(query) || dept.code.toLowerCase().includes(query),
    );
  }

  onDepartmentSelect(event: any) {
    if (event) {
      this.registerForm.patchValue({ department: event.name });
    }
  }

  preventInvalidSalaryKeys(event: KeyboardEvent) {
    if (['-', 'e', 'E', '+', '.'].includes(event.key)) event.preventDefault();
  }

  preventPhoneLetters(event: KeyboardEvent) {
    if (
      !/[0-9]/.test(event.key) &&
      !['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.key)
    )
      event.preventDefault();
  }

  validateHireDate(control: any) {
    const selectedDate = new Date(control.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const minDate = new Date();
    minDate.setFullYear(today.getFullYear() - 80);
    if (selectedDate > today) return { future: true };
    if (selectedDate < minDate) return { tooOld: true };
    return null;
  }

  onRegister() {
    if (this.registerForm.invalid) {
      Swal.fire('Incomplete', 'Please fill all required fields correctly.', 'warning');
      return;
    }

    const form = this.registerForm.value;
    const fullName = `${form.firstName} ${form.lastName}`;
    const userData = {
      firstName: form.firstName,
      lastName: form.lastName,
      fullName: fullName,
      username: form.email,
      password: form.password,
      role: 'pending',
      employeeDetails: {
        department: form.department,
        position: form.position,
        hireDate: form.hireDate,
        basicSalary: form.basicSalary,
        phoneNumber: form.phoneNumber,
        address: form.address,
        status: 'pending',
      },
    };

    this.authService.registerUser(userData).subscribe({
      next: () => {
        Swal.fire('Registration Submitted', 'Your account is pending approval by HR.', 'success');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        Swal.fire(
          'Error',
          err.error?.message || 'Registration failed. Email may already exist.',
          'error',
        );
      },
    });
  }
}
