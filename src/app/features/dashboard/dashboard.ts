import {
  Component,
  OnInit,
  OnDestroy,
  HostListener,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { AvatarModule } from 'primeng/avatar';
import { filter } from 'rxjs/operators';
import { Auth } from '../../core/services/auth';
import { MenuService, MenuItem } from '../../core/services/menu.service';
import { LoadingService } from '../../core/services/loading.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonModule, CardModule, AvatarModule],
  template: `
    <div class="layout-container">
      <!-- Mobile header -->
      <div class="mobile-header">
        <button class="hamburger" (click)="sidebarOpen = !sidebarOpen">
          <i class="pi pi-bars"></i>
        </button>
        <h2>Payroll</h2>
      </div>
      <!-- Sidebar backdrop on mobile -->
      <div class="sidebar-backdrop" *ngIf="sidebarOpen" (click)="sidebarOpen = false"></div>

      <div class="sidebar" [class.sidebar-open]="sidebarOpen">
        <div class="logo">
          <h2>Payroll</h2>
        </div>
        <div class="user-info">
          <p-avatar icon="pi pi-user" styleClass="mr-2" shape="circle"></p-avatar>
          <div class="user-details">
            <div class="user-name">{{ userFullName }}</div>
            <div class="user-role">{{ userRole }}</div>
          </div>
        </div>
        <div class="timer-display" *ngIf="showTimer">
          <i class="pi pi-clock"></i> Session: <strong>{{ formattedTime }}</strong>
        </div>
        <div class="menu-items">
          @for (menu of menus; track menu.label) {
            <div class="menu-item">
              @if (menu.children && menu.children.length > 0) {
                <div class="menu-parent" (click)="toggleSubmenu(menu.label)">
                  <i [class]="menu.icon"></i>
                  <span>{{ menu.label }}</span>
                  <i class="pi pi-chevron-down" [class.rotated]="isExpanded(menu.label)"></i>
                </div>
                <div class="submenu" *ngIf="isExpanded(menu.label)">
                  @for (child of menu.children; track child.label) {
                    <a [routerLink]="child.routerLink" routerLinkActive="active" (click)="sidebarOpen = false">
                      <i [class]="child.icon"></i>
                      <span>{{ child.label }}</span>
                    </a>
                  }
                </div>
              } @else {
                <a [routerLink]="menu.routerLink" routerLinkActive="active" (click)="sidebarOpen = false">
                  <i [class]="menu.icon"></i>
                  <span>{{ menu.label }}</span>
                </a>
              }
            </div>
          }
        </div>
        <div class="logout-btn">
          <button
            pButton
            (click)="logout()"
            class="p-button-danger w-full"
            label="Logout"
            icon="pi pi-sign-out"
          ></button>
        </div>
      </div>
      <div class="main-content" [class.blur]="isExpired">
        <div class="header">
          <h1>{{ pageTitle }}</h1>
        </div>
        <div class="content">
          <router-outlet></router-outlet>
        </div>
        <!-- Global loading overlay — shown automatically for every HTTP request -->
        <div class="global-loading" *ngIf="loadingService.isLoading()">
          <div class="spinner-box">
            <i class="pi pi-spin pi-spinner" style="font-size:2.5rem;color:#667eea"></i>
            <p>Loading...</p>
          </div>
        </div>
        <div *ngIf="isExpired" class="expired-overlay">
          <div class="expired-card">
            <i class="pi pi-clock" style="font-size: 3rem;"></i>
            <h3>Session Expired</h3>
            <p>You have been inactive for too long.</p>
            <button pButton label="Login Again" (click)="forceLogout()"></button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .layout-container {
        display: flex;
        min-height: 100vh;
      }
      .mobile-header {
        display: none;
        position: fixed;
        top: 0; left: 0; right: 0;
        background: #1a1a2e;
        color: white;
        padding: 0.75rem 1rem;
        align-items: center;
        gap: 1rem;
        z-index: 1100;
        height: 56px;
      }
      .mobile-header h2 { margin: 0; font-size: 1.2rem; color: white; }
      .hamburger { background: none; border: none; color: white; font-size: 1.4rem; cursor: pointer; }
      .sidebar-backdrop {
        display: none;
        position: fixed; inset: 0;
        background: rgba(0,0,0,0.5);
        z-index: 1150;
      }
      .sidebar {
        width: 280px;
        background: linear-gradient(180deg, #1a1a2e 0%, #16213e 100%);
        color: white;
        display: flex;
        flex-direction: column;
        position: fixed;
        height: 100vh;
        overflow-y: auto;
        z-index: 1200;
        transition: transform 0.3s ease;
      }
      .logo {
        padding: 24px 20px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .user-info {
        padding: 20px;
        display: flex;
        align-items: center;
        gap: 12px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .timer-display {
        padding: 12px 20px;
        background: rgba(0, 0, 0, 0.3);
        font-size: 0.9rem;
        display: flex;
        align-items: center;
        gap: 8px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .menu-items {
        flex: 1;
        padding: 20px 0;
      }
      .menu-item {
        margin-bottom: 4px;
      }
      .menu-parent {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 20px;
        color: rgba(255, 255, 255, 0.8);
        cursor: pointer;
        transition: all 0.3s ease;
      }
      .menu-parent:hover {
        background: rgba(255, 255, 255, 0.1);
        color: white;
      }
      .menu-parent .pi-chevron-down {
        margin-left: auto;
        transition: transform 0.2s;
      }
      .menu-parent .pi-chevron-down.rotated {
        transform: rotate(180deg);
      }
      .submenu a {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 20px 10px 48px;
        color: rgba(255, 255, 255, 0.7);
        text-decoration: none;
        transition: all 0.3s ease;
        font-size: 0.9rem;
      }
      .submenu a:hover {
        background: rgba(255, 255, 255, 0.1);
        color: white;
      }
      .submenu a.active {
        background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
        color: white;
      }
      .menu-item a:not(.submenu a) {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 20px;
        color: rgba(255, 255, 255, 0.8);
        text-decoration: none;
        transition: all 0.3s ease;
      }
      .menu-item a:not(.submenu a):hover {
        background: rgba(255, 255, 255, 0.1);
        color: white;
      }
      .menu-item a.active {
        background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
        color: white;
      }
      .logout-btn {
        padding: 20px;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
      }
      .main-content {
        flex: 1;
        margin-left: 280px;
        background: #f5f6fa;
        min-height: 100vh;
        position: relative;
      }
      .header {
        background: white;
        padding: 20px 30px;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
      }
      .content {
        padding: 30px;
      }
      .blur {
        filter: blur(4px);
        pointer-events: none;
      }
      /* Global HTTP loading overlay */
      .global-loading {
        position: fixed;
        top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(255,255,255,0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        pointer-events: none;
      }
      .spinner-box {
        background: white;
        padding: 1.5rem 2rem;
        border-radius: 16px;
        box-shadow: 0 8px 30px rgba(0,0,0,0.15);
        text-align: center;
        pointer-events: none;
      }
      .spinner-box p { margin: 0.5rem 0 0; color: #64748b; font-size: 0.9rem; }
      .expired-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 2000;
        pointer-events: auto;
      }
      .expired-card {
        background: white;
        padding: 30px;
        border-radius: 20px;
        text-align: center;
      }
      .expired-card button {
        margin-top: 15px;
      }
      /* Mobile responsive */
      @media (max-width: 768px) {
        .mobile-header { display: flex; }
        .sidebar-backdrop { display: block; }
        .sidebar {
          transform: translateX(-100%);
          top: 0;
        }
        .sidebar.sidebar-open { transform: translateX(0); }
        .main-content { margin-left: 0; padding-top: 56px; }
        .header { padding: 12px 16px; }
        .content { padding: 16px; }
      }
    `,
  ],
})
export class DashboardComponent implements OnInit, OnDestroy {
  private authService = inject(Auth);
  private router = inject(Router);
  private menuService = inject(MenuService);
  private cdr = inject(ChangeDetectorRef);
  loadingService = inject(LoadingService);

  userFullName = '';
  userRole = '';
  menus: MenuItem[] = [];
  pageTitle = 'Dashboard';
  isExpired = false;
  showTimer = false;
  sidebarOpen = false;
  expandedMenus: Set<string> = new Set();

  private idleTime = 10 * 60;
  private warnAfter = 30;
  private remaining = this.idleTime;
  private idleTimer: any;
  private countdown: any;
  formattedTime = '00:00';

  ngOnInit() {
    this.userFullName = this.authService.getUserFullName();
    this.userRole = this.authService.getUserRole();
    this.menus = this.menuService.getUserMenus();
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }
    this.updatePageTitle();
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.updatePageTitle());
    this.resetIdle();
    // Optionally expand Maintenance by default
    this.expandedMenus.add('Maintenance');
  }

  updatePageTitle() {
    const path = window.location.pathname;
    // Check both top-level and child menus
    let found = this.menus.find((m) => m.routerLink === path);
    if (!found) {
      for (const menu of this.menus) {
        if (menu.children) {
          found = menu.children.find((c) => c.routerLink === path);
          if (found) break;
        }
      }
    }
    this.pageTitle = found ? found.label : 'Dashboard';
  }

  toggleSubmenu(label: string) {
    if (this.expandedMenus.has(label)) {
      this.expandedMenus.delete(label);
    } else {
      this.expandedMenus.add(label);
    }
    this.cdr.detectChanges();
  }

  isExpanded(label: string): boolean {
    return this.expandedMenus.has(label);
  }

  resetIdle() {
    if (this.isExpired) return;
    this.remaining = this.idleTime;
    this.updateTimerDisplay();
    this.showTimer = false;
    this.cdr.detectChanges();

    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.countdown) clearInterval(this.countdown);

    this.idleTimer = setTimeout(() => {
      this.showTimer = true;
      this.cdr.detectChanges();
      this.startCountdown();
    }, this.warnAfter * 1000);
  }

  startCountdown() {
    if (this.countdown) clearInterval(this.countdown);
    this.countdown = setInterval(() => {
      if (this.remaining <= 0) {
        clearInterval(this.countdown);
        this.isExpired = true;
        this.showTimer = false;
        this.cdr.detectChanges();
      } else {
        this.remaining--;
        this.updateTimerDisplay();
        this.cdr.detectChanges();
      }
    }, 1000);
  }

  updateTimerDisplay() {
    const mins = Math.floor(this.remaining / 60);
    const secs = this.remaining % 60;
    this.formattedTime = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  @HostListener('window:mousemove')
  @HostListener('window:click')
  @HostListener('window:keydown')
  handleActivity() {
    if (this.isExpired) {
      this.forceLogout();
    } else {
      this.resetIdle();
    }
  }

  forceLogout() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.countdown) clearInterval(this.countdown);
    this.authService.logout();
  }

  logout() {
    this.forceLogout();
  }

  ngOnDestroy() {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (this.countdown) clearInterval(this.countdown);
  }
}
