import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { TransactionService } from '../../services/transaction.service';
import { FinanceDataService } from '../../services/finance-data.service';
import { AuthService } from '../../services/auth.service';
import { Transaction } from '../../models/transaction.model';
import { Category } from '../../models/category.model';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transactions.component.html',
  styleUrl: './transactions.component.css'
})
export class TransactionsComponent implements OnInit {

  transactions: Transaction[] = [];
  filteredTransactions: Transaction[] = [];
  categories: Category[] = [];
  loading = true;

  // Modal state
  showModal = false;
  isEditing = false;
  currentTransaction!: Transaction;

  // Delete confirmation
  showDeleteConfirm = false;
  transactionToDelete: Transaction | null = null;

  // Toast
  toasts: { id: number; message: string; type: 'success' | 'error' }[] = [];

  // Filters
  filters = {
    search: '',
    type: '',
    categoryId: '',
    period: '',
    dateFrom: '',
    dateTo: '',
    amountMin: '' as string | number,
    amountMax: '' as string | number,
  };
  showFilters = false;

  readonly recurrenceOptions = ['WEEKLY', 'MONTHLY', 'YEARLY'];

  constructor(
    private transactionService: TransactionService,
    private financeData: FinanceDataService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.currentTransaction = this.getEmptyTransaction();
  }

  ngOnInit(): void {
    this.financeData.transactions$.subscribe(data => {
      if (!this.hasActiveFilters) {
        this.transactions = data;
        this.filteredTransactions = [...data];
      }
      this.cdr.markForCheck();
    });

    this.financeData.categories$.subscribe(data => {
      this.categories = data;
      this.cdr.markForCheck();
    });

    this.loadTransactions();
    this.loadCategories();

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        if (event.urlAfterRedirects.startsWith('/transactions')) {
          this.loadTransactions();
          this.loadCategories();
        }
      });
  }

  // ── Data Loading ──────────────────────────────────────

  loadTransactions(): void {
    this.loading = true;
    this.transactionService.getFilteredTransactions(this.filters).pipe(
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (transactions) => {
        const sortedTransactions = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
        this.transactions = sortedTransactions;
        this.filteredTransactions = sortedTransactions;

        if (!this.hasActiveFilters) {
          this.financeData.setTransactions(sortedTransactions);
        }

        this.cdr.markForCheck();
      },
      error: () => {
        this.showToast('Failed to load transactions', 'error');
        this.cdr.markForCheck();
      }
    });
  }

  loadCategories(): void {
    this.financeData.refreshCategories();
  }

  // ── CRUD Operations ───────────────────────────────────

  openAddModal(): void {
    this.isEditing = false;
    this.currentTransaction = this.getEmptyTransaction();
    this.showModal = true;
  }

  openEditModal(transaction: Transaction): void {
    this.isEditing = true;
    this.currentTransaction = { ...transaction };
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.currentTransaction = this.getEmptyTransaction();
  }

  saveTransaction(): void {
    if (!this.isFormValid()) {
      this.showToast('Please fill in all required fields', 'error');
      return;
    }

    const wasEditing = this.isEditing;
    const transactionToSave = { ...this.currentTransaction };
    const request = wasEditing
      ? this.transactionService.updateTransaction(transactionToSave)
      : this.transactionService.addTransaction(transactionToSave);

    this.closeModal();

    request.subscribe({
      next: (savedTransaction) => {
        this.showToast(wasEditing ? 'Transaction updated successfully' : 'Transaction added successfully', 'success');
        this.financeData.upsertTransaction(savedTransaction);
        this.financeData.loadAll();
        this.cdr.markForCheck();
      },
      error: () => {
        this.showToast(wasEditing ? 'Failed to update transaction' : 'Failed to add transaction', 'error');
        this.isEditing = wasEditing;
        this.currentTransaction = transactionToSave;
        this.showModal = true;
        this.cdr.markForCheck();
      }
    });
  }

  confirmDelete(transaction: Transaction): void {
    this.transactionToDelete = transaction;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
    this.transactionToDelete = null;
  }

  deleteTransaction(): void {
    if (!this.transactionToDelete?.id) return;

    this.transactionService.deleteTransaction(this.transactionToDelete.id).subscribe({
      next: () => {
        this.showToast('Transaction deleted', 'success');
        this.financeData.removeTransaction(this.transactionToDelete!.id!);
        this.financeData.loadAll();
        this.cancelDelete();
        this.cdr.markForCheck();
      },
      error: () => {
        this.showToast('Failed to delete transaction', 'error');
        this.cdr.markForCheck();
      }
    });
  }

  // ── Filtering ─────────────────────────────────────────

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  applyFilters(): void {
    this.loadTransactions();
  }

  clearFilters(): void {
    this.filters = {
      search: '',
      type: '',
      categoryId: '',
      period: '',
      dateFrom: '',
      dateTo: '',
      amountMin: '',
      amountMax: '',
    };
    this.applyFilters();
  }

  applyPeriodPreset(): void {
    const now = new Date();

    if (!this.filters.period) {
      this.filters.dateFrom = '';
      this.filters.dateTo = '';
      return;
    }

    if (this.filters.period === 'this-month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      this.filters.dateFrom = this.toDateInputValue(firstDay);
      this.filters.dateTo = this.toDateInputValue(lastDay);
    }

    if (this.filters.period === 'last-month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
      this.filters.dateFrom = this.toDateInputValue(firstDay);
      this.filters.dateTo = this.toDateInputValue(lastDay);
    }

    if (this.filters.period === 'last-30-days') {
      const start = new Date(now);
      start.setDate(now.getDate() - 30);
      this.filters.dateFrom = this.toDateInputValue(start);
      this.filters.dateTo = this.toDateInputValue(now);
    }
  }

  get hasActiveFilters(): boolean {
    return !!(
      this.filters.search ||
      this.filters.type ||
      this.filters.categoryId ||
      this.filters.period ||
      this.filters.dateFrom ||
      this.filters.dateTo ||
      this.filters.amountMin !== '' ||
      this.filters.amountMax !== ''
    );
  }

  // ── Helpers ───────────────────────────────────────────

  getCategoryName(categoryId: number): string {
    const cat = this.categories.find(c => c.id === categoryId);
    return cat ? cat.name : 'Unknown';
  }

  getEmptyTransaction(): Transaction {
    return {
      userId: this.authService.getUserId(),
      categoryId: 0,
      type: 'EXPENSE',
      amount: 0,
      description: '',
      date: new Date().toISOString().split('T')[0],
      recurring: false,
      recurrenceFrequency: null
    };
  }

  onRecurringToggle(): void {
    if (!this.currentTransaction.recurring) {
      this.currentTransaction.recurrenceFrequency = null;
      return;
    }

    if (!this.currentTransaction.recurrenceFrequency) {
      this.currentTransaction.recurrenceFrequency = 'MONTHLY';
    }
  }

  isFormValid(): boolean {
    const recurringValid = !this.currentTransaction.recurring || !!this.currentTransaction.recurrenceFrequency;

    return (
      !!this.currentTransaction.description.trim() &&
      this.currentTransaction.categoryId > 0 &&
      this.currentTransaction.amount > 0 &&
      !!this.currentTransaction.date &&
      !!this.currentTransaction.type &&
      recurringValid
    );
  }

  formatAmount(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2
    }).format(amount);
  }

  formatDate(dateStr: string): string {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  private toDateInputValue(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  get totalIncome(): number {
    return this.filteredTransactions
      .filter(t => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0);
  }

  get totalExpense(): number {
    return this.filteredTransactions
      .filter(t => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);
  }

  get balance(): number {
    return this.totalIncome - this.totalExpense;
  }

  // ── Toast ─────────────────────────────────────────────

  showToast(message: string, type: 'success' | 'error'): void {
    const toast = { id: Date.now() + Math.random(), message, type };
    this.toasts = [...this.toasts, toast];
    this.cdr.markForCheck();
    setTimeout(() => {
      this.toasts = this.toasts.filter(t => t.id !== toast.id);
      this.cdr.markForCheck();
    }, 3500);
  }
}
