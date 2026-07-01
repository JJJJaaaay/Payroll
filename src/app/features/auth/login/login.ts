import { Component, OnInit, AfterViewInit, ChangeDetectorRef, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { PasswordModule } from 'primeng/password';
import { RouterModule, Router } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ButtonModule,
    CardModule,
    CommonModule,
    InputTextModule,
    FormsModule,
    PasswordModule,
    RouterModule,
  ],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginComponent implements OnInit, AfterViewInit {
  private Auth = inject(Auth);
  private Router = inject(Router);
  value: string = '';
  bubbles: any[] = [];
  passwordDirty = false;
  passwordTouched = false;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.createBubbles();
    // Use isLoggedIn() instead of reading localStorage directly — consistent
    // with the rest of the auth system now that everything uses sessionStorage.
    if (this.Auth.isLoggedIn()) {
      this.Router.navigate(['/dashboard']);
    }
  }

  ngAfterViewInit() {
    this.createBubbles();
    this.cdr.detectChanges();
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

  login = {
    username: '',
    password: '',
  };

  onLogin() {
    this.passwordTouched = true;
    this.passwordDirty = true;

    if (!this.login.username || !this.login.password) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Please enter both username and password!',
        confirmButtonColor: '#3085d6',
      });
      return;
    }

    Swal.fire({
      title: 'Logging in...',
      text: 'Please wait',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    this.Auth.login(this.login).subscribe({
      next: (response: any) => {
        Swal.close();
        if (response && response.user) {
          Swal.fire({
            icon: 'success',
            title: 'Success!',
            text: `Welcome back, ${response.user.fullName}!`,
            showConfirmButton: false,
            timer: 1500,
          });
          setTimeout(() => {
            this.Router.navigate(['/dashboard']);
          }, 1500);
        } else {
          Swal.fire({
            icon: 'error',
            title: 'Login Failed',
            text: 'Invalid email or password!',
            confirmButtonColor: '#d33',
          });
        }
      },
      error: (err) => {
        Swal.close();
        Swal.fire({
          icon: 'error',
          title: 'Login Failed',
          text: err.message || 'Invalid credentials!',
          confirmButtonColor: '#d33',
        });
      },
    });
  }
}
