import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Transaction } from '../../models/transaction.model';
import { Goal } from '../../models/goal.model';
import { FinanceDataService } from '../../services/finance-data.service';
import { TransactionService } from '../../services/transaction.service';
import { GoalService } from '../../services/goal.service';
import { CategoryService } from '../../services/category.service';

interface CategorySpend {
  name: string;
  amount: number;
  percent: number;
}

interface MonthSummary {
  label: string;
  income: number;
  expense: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {

  transactions: Transaction[] = [];
  goals: Goal[] = [];
  loading = true;
  categoryNames = new Map<number, string>([
    [1, 'Salary'],
    [2, 'Food'],
    [3, 'Rent'],
    [4, 'Transport'],
    [5, 'Entertainment']
  ]);

  constructor(
    private financeData: FinanceDataService,
    private transactionService: TransactionService,
    private goalService: GoalService,
    private categoryService: CategoryService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.financeData.transactions$.subscribe(data => {
      this.transactions = data;
      this.cdr.markForCheck();
    });
    this.financeData.goals$.subscribe(data => {
      this.goals = data;
      this.cdr.markForCheck();
    });
    this.financeData.categories$.subscribe(categories => {
      categories.forEach(category => {
        if (category.id !== undefined) {
          this.categoryNames.set(category.id, category.name);
        }
      });
      this.cdr.markForCheck();
    });

    this.loadDashboardData();

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        if (event.urlAfterRedirects.startsWith('/dashboard')) {
          this.loadDashboardData();
        }
      });
  }

  loadDashboardData(): void {
    this.loading = true;

    forkJoin({
      transactions: this.transactionService.getAllTransactions().pipe(catchError(() => of([] as Transaction[]))),
      goals: this.goalService.getAllGoals().pipe(catchError(() => of([] as Goal[]))),
      categories: this.categoryService.getAllCategories().pipe(catchError(() => of([])))
    }).pipe(
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe(({ transactions, goals, categories }) => {
      this.financeData.setTransactions(transactions);
      this.financeData.setGoals(goals);
      this.financeData.setCategories(categories);
      categories.forEach(category => {
        if (category.id !== undefined) {
          this.categoryNames.set(category.id, category.name);
        }
      });
      this.cdr.markForCheck();
    });
  }

  get totalIncome(): number {
    return this.transactions
      .filter(transaction => transaction.type === 'INCOME')
      .reduce((sum, transaction) => sum + transaction.amount, 0);
  }

  get totalExpense(): number {
    return this.transactions
      .filter(transaction => transaction.type === 'EXPENSE')
      .reduce((sum, transaction) => sum + transaction.amount, 0);
  }

  get balance(): number {
    return this.totalIncome - this.totalExpense;
  }

  get savingsRate(): number {
    return this.totalIncome > 0 ? Math.max((this.balance / this.totalIncome) * 100, 0) : 0;
  }

  get goalProgress(): number {
    const target = this.goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
    const current = this.goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
    return target > 0 ? Math.min((current / target) * 100, 100) : 0;
  }

  get monthlySummaries(): MonthSummary[] {
    const summaries = new Map<string, MonthSummary>();

    this.transactions.forEach(transaction => {
      const date = new Date(transaction.date + 'T00:00:00');
      const key = transaction.date.slice(0, 7);
      const label = date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

      if (!summaries.has(key)) {
        summaries.set(key, { label, income: 0, expense: 0 });
      }

      const summary = summaries.get(key)!;
      if (transaction.type === 'INCOME') {
        summary.income += transaction.amount;
      } else {
        summary.expense += transaction.amount;
      }
    });

    return Array.from(summaries.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([, summary]) => summary);
  }

  get categorySpending(): CategorySpend[] {
    const totals = new Map<number, number>();

    this.transactions
      .filter(transaction => transaction.type === 'EXPENSE')
      .forEach(transaction => {
        totals.set(transaction.categoryId, (totals.get(transaction.categoryId) || 0) + transaction.amount);
      });

    const total = Array.from(totals.values()).reduce((sum, value) => sum + value, 0);

    return Array.from(totals.entries())
      .map(([categoryId, amount]) => ({
        name: this.categoryNames.get(categoryId) || `Category ${categoryId}`,
        amount,
        percent: total > 0 ? (amount / total) * 100 : 0
      }))
      .sort((a, b) => b.amount - a.amount);
  }

  get insight(): string {
    if (this.transactions.length === 0) {
      return 'Add transactions to generate spending insights.';
    }

    if (this.balance < 0) {
      return 'Expenses are higher than income. Review the largest categories first.';
    }

    if (this.savingsRate >= 20) {
      return 'Strong savings rate. You are keeping more than 20% of income.';
    }

    return 'Positive balance. Try increasing goal contributions to improve progress.';
  }

  barHeight(value: number): number {
    const maxValue = Math.max(...this.monthlySummaries.flatMap(month => [month.income, month.expense]), 1);
    return Math.max((value / maxValue) * 140, 6);
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }
}
