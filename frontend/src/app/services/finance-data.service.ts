import { Injectable } from '@angular/core';
import { BehaviorSubject, Subscription, forkJoin, interval, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { Category } from '../models/category.model';
import { Goal } from '../models/goal.model';
import { Transaction } from '../models/transaction.model';
import { CategoryService } from './category.service';
import { GoalService } from './goal.service';
import { TransactionService } from './transaction.service';

@Injectable({
  providedIn: 'root'
})
export class FinanceDataService {

  private transactionsSubject = new BehaviorSubject<Transaction[]>([]);
  private goalsSubject = new BehaviorSubject<Goal[]>([]);
  private categoriesSubject = new BehaviorSubject<Category[]>([]);
  private loadingSubject = new BehaviorSubject<boolean>(false);

  transactions$ = this.transactionsSubject.asObservable();
  goals$ = this.goalsSubject.asObservable();
  categories$ = this.categoriesSubject.asObservable();
  loading$ = this.loadingSubject.asObservable();
  private autoRefreshSubscription?: Subscription;
  private refreshInProgress = false;

  constructor(
    private transactionService: TransactionService,
    private goalService: GoalService,
    private categoryService: CategoryService
  ) {}

  loadAll(): void {
    if (this.refreshInProgress) {
      return;
    }

    this.refreshInProgress = true;
    this.loadingSubject.next(true);

    forkJoin({
      transactions: this.transactionService.getAllTransactions().pipe(
        catchError((error) => {
          console.error('Failed to load transactions', error);
          return of(this.transactionsSubject.value);
        })
      ),
      goals: this.goalService.getAllGoals().pipe(
        catchError((error) => {
          console.error('Failed to load goals', error);
          return of(this.goalsSubject.value);
        })
      ),
      categories: this.categoryService.getAllCategories().pipe(
        catchError((error) => {
          console.error('Failed to load categories', error);
          return of(this.categoriesSubject.value);
        })
      )
    }).pipe(
      finalize(() => {
        this.refreshInProgress = false;
        this.loadingSubject.next(false);
      })
    ).subscribe(({ transactions, goals, categories }) => {
      this.transactionsSubject.next(
        [...transactions].sort((a, b) => b.date.localeCompare(a.date))
      );
      this.goalsSubject.next(goals);
      this.setCategories(categories);
    });
  }

  startAutoRefresh(): void {
    if (this.autoRefreshSubscription) {
      return;
    }

    this.loadAll();
    this.autoRefreshSubscription = interval(3000).subscribe(() => this.loadAll());
  }

  stopAutoRefresh(): void {
    this.autoRefreshSubscription?.unsubscribe();
    this.autoRefreshSubscription = undefined;
  }

  refreshTransactions(filters: {
    search?: string;
    type?: string;
    categoryId?: string | number;
    dateFrom?: string;
    dateTo?: string;
    amountMin?: string | number;
    amountMax?: string | number;
  } = {}): void {
    this.loadingSubject.next(true);
    this.transactionService.getFilteredTransactions(filters).subscribe({
      next: (transactions) => {
        this.transactionsSubject.next(
          [...transactions].sort((a, b) => b.date.localeCompare(a.date))
        );
        this.loadingSubject.next(false);
      },
      error: (error) => {
        this.loadingSubject.next(false);
        console.error('Failed to refresh transactions', error);
      }
    });
  }

  refreshGoals(): void {
    this.loadingSubject.next(true);
    this.goalService.getAllGoals().subscribe({
      next: (goals) => {
        this.goalsSubject.next(goals);
        this.loadingSubject.next(false);
      },
      error: (error) => {
        this.loadingSubject.next(false);
        console.error('Failed to refresh goals', error);
      }
    });
  }

  refreshCategories(): void {
    this.categoryService.getAllCategories().subscribe({
      next: (categories) => {
        this.setCategories(categories);
      },
      error: (error) => {
        console.error('Failed to refresh categories', error);
      }
    });
  }

  setTransactions(transactions: Transaction[]): void {
    this.transactionsSubject.next(
      [...transactions].sort((a, b) => b.date.localeCompare(a.date))
    );
  }

  upsertTransaction(transaction: Transaction): void {
    const transactions = [...this.transactionsSubject.value];
    const existingIndex = transactions.findIndex(existing => existing.id === transaction.id);

    if (existingIndex >= 0) {
      transactions[existingIndex] = transaction;
    } else {
      transactions.unshift(transaction);
    }

    this.setTransactions(transactions);
  }

  removeTransaction(id: number): void {
    this.setTransactions(this.transactionsSubject.value.filter(transaction => transaction.id !== id));
  }

  setGoals(goals: Goal[]): void {
    this.goalsSubject.next(goals);
  }

  upsertGoal(goal: Goal): void {
    const goals = [...this.goalsSubject.value];
    const existingIndex = goals.findIndex(existing => existing.id === goal.id);

    if (existingIndex >= 0) {
      goals[existingIndex] = goal;
    } else {
      goals.unshift(goal);
    }

    this.setGoals(goals);
  }

  removeGoal(id: number): void {
    this.setGoals(this.goalsSubject.value.filter(goal => goal.id !== id));
  }

  setCategories(categories: Category[]): void {
    this.categoriesSubject.next([...categories].sort((a, b) => {
      const typeCompare = a.type.localeCompare(b.type);
      return typeCompare !== 0 ? typeCompare : a.name.localeCompare(b.name);
    }));
  }

  upsertCategory(category: Category): void {
    const categories = [...this.categoriesSubject.value];
    const existingIndex = categories.findIndex(existing => existing.id === category.id);

    if (existingIndex >= 0) {
      categories[existingIndex] = category;
    } else {
      categories.push(category);
    }

    this.setCategories(categories);
  }

  removeCategory(id: number): void {
    this.setCategories(this.categoriesSubject.value.filter(category => category.id !== id));
  }
}
