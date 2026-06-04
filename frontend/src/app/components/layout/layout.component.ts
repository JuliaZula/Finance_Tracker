import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { FinanceDataService } from '../../services/finance-data.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent {
  sidebarOpen = true;

  constructor(
    private financeData: FinanceDataService,
    public authService: AuthService,
    private router: Router
  ) {
    this.financeData.startAutoRefresh();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  refreshTransactions(): void {
    this.financeData.refreshTransactions();
    this.financeData.refreshCategories();
  }

  refreshGoals(): void {
    this.financeData.refreshGoals();
  }

  refreshCategories(): void {
    this.financeData.refreshCategories();
    this.financeData.refreshTransactions();
  }

  refreshDashboard(): void {
    this.financeData.loadAll();
  }
}
