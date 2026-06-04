import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Goal } from '../../models/goal.model';
import { GoalService } from '../../services/goal.service';
import { FinanceDataService } from '../../services/finance-data.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-goals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './goals.component.html',
  styleUrl: './goals.component.css'
})
export class GoalsComponent implements OnInit {

  goals: Goal[] = [];
  loading = true;
  showModal = false;
  isEditing = false;
  currentGoal!: Goal;
  toasts: { id: number; message: string; type: 'success' | 'error' }[] = [];

  constructor(
    private goalService: GoalService,
    private financeData: FinanceDataService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.currentGoal = this.getEmptyGoal();
  }

  ngOnInit(): void {
    this.financeData.goals$.subscribe(data => {
      this.goals = data;
      this.cdr.markForCheck();
    });
    this.loadGoals();

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        if (event.urlAfterRedirects.startsWith('/goals')) {
          this.loadGoals();
        }
      });
  }

  loadGoals(): void {
    this.loading = true;
    this.goalService.getAllGoals().pipe(
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (goals) => {
        this.financeData.setGoals(goals);
        this.cdr.markForCheck();
      },
      error: () => {
        this.showToast('Failed to load goals', 'error');
        this.cdr.markForCheck();
      }
    });
  }

  openAddModal(): void {
    this.isEditing = false;
    this.currentGoal = this.getEmptyGoal();
    this.showModal = true;
  }

  openEditModal(goal: Goal): void {
    this.isEditing = true;
    this.currentGoal = { ...goal };
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.currentGoal = this.getEmptyGoal();
  }

  saveGoal(): void {
    if (!this.isFormValid()) {
      this.showToast('Please fill in a title and valid amounts', 'error');
      return;
    }

    const wasEditing = this.isEditing;
    const goalToSave = { ...this.currentGoal };
    const request = this.isEditing
      ? this.goalService.updateGoal(goalToSave)
      : this.goalService.addGoal(goalToSave);

    this.closeModal();

    request.subscribe({
      next: (savedGoal) => {
        this.showToast(wasEditing ? 'Goal updated' : 'Goal added', 'success');
        this.financeData.upsertGoal(wasEditing ? savedGoal : savedGoal);
        this.financeData.loadAll();
        this.cdr.markForCheck();
      },
      error: () => {
        this.showToast('Failed to save goal', 'error');
        this.isEditing = wasEditing;
        this.currentGoal = goalToSave;
        this.showModal = true;
        this.cdr.markForCheck();
      }
    });
  }

  deleteGoal(goal: Goal): void {
    if (!goal.id) return;

    this.goalService.deleteGoal(goal.id).subscribe({
      next: () => {
        this.showToast('Goal deleted', 'success');
        this.financeData.removeGoal(goal.id!);
        this.financeData.loadAll();
        this.cdr.markForCheck();
      },
      error: () => {
        this.showToast('Failed to delete goal', 'error');
        this.cdr.markForCheck();
      }
    });
  }

  get progressTotal(): number {
    const target = this.goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
    const current = this.goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
    return target > 0 ? Math.min((current / target) * 100, 100) : 0;
  }

  progress(goal: Goal): number {
    return goal.targetAmount > 0 ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100) : 0;
  }

  remaining(goal: Goal): number {
    return Math.max(goal.targetAmount - goal.currentAmount, 0);
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2
    }).format(amount);
  }

  private getEmptyGoal(): Goal {
    return {
      userId: this.authService.getUserId(),
      title: '',
      targetAmount: 0,
      currentAmount: 0
    };
  }

  private isFormValid(): boolean {
    return !!this.currentGoal.title.trim()
      && this.currentGoal.targetAmount > 0
      && this.currentGoal.currentAmount >= 0;
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    const toast = { id: Date.now() + Math.random(), message, type };
    this.toasts = [...this.toasts, toast];
    this.cdr.markForCheck();
    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== toast.id);
      this.cdr.markForCheck();
    }, 3000);
  }
}
