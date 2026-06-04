import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { Category } from '../../models/category.model';
import { Transaction } from '../../models/transaction.model';
import { CategoryService } from '../../services/category.service';
import { FinanceDataService } from '../../services/finance-data.service';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.css'
})
export class CategoriesComponent implements OnInit {

  categories: Category[] = [];
  transactions: Transaction[] = [];
  loading = true;
  saving = false;
  showModal = false;
  isEditing = false;
  currentCategory: Category = this.getEmptyCategory();
  toasts: { id: number; message: string; type: 'success' | 'error' }[] = [];

  constructor(
    private categoryService: CategoryService,
    private financeData: FinanceDataService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.financeData.categories$.subscribe(categories => {
      this.categories = categories;
      this.cdr.markForCheck();
    });

    this.financeData.transactions$.subscribe(transactions => {
      this.transactions = transactions;
      this.cdr.markForCheck();
    });

    this.loadCategories();
    this.financeData.refreshTransactions();
  }

  loadCategories(): void {
    this.loading = true;
    this.categoryService.getAllCategories().pipe(
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: categories => {
        this.financeData.setCategories(categories);
        this.cdr.markForCheck();
      },
      error: () => {
        this.showToast('Failed to load categories', 'error');
        this.cdr.markForCheck();
      }
    });
  }

  openAddModal(): void {
    this.isEditing = false;
    this.currentCategory = this.getEmptyCategory();
    this.showModal = true;
  }

  openEditModal(category: Category): void {
    this.isEditing = true;
    this.currentCategory = { ...category };
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.saving = false;
    this.currentCategory = this.getEmptyCategory();
  }

  saveCategory(): void {
    if (!this.isFormValid()) {
      this.showToast('Please enter a category name and type', 'error');
      return;
    }

    this.saving = true;
    const wasEditing = this.isEditing;
    const categoryToSave = {
      ...this.currentCategory,
      name: this.currentCategory.name.trim()
    };
    const request = wasEditing
      ? this.categoryService.updateCategory(categoryToSave)
      : this.categoryService.addCategory(categoryToSave);

    request.pipe(
      finalize(() => {
        this.saving = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: savedCategory => {
        this.financeData.upsertCategory(savedCategory);
        this.showToast(wasEditing ? 'Category updated' : 'Category added', 'success');
        this.closeModal();
      },
      error: () => {
        this.showToast('Failed to save category', 'error');
      }
    });
  }

  deleteCategory(category: Category): void {
    if (!category.id) return;

    const usageCount = this.getUsageCount(category.id);
    if (usageCount > 0) {
      this.showToast(`Cannot delete: used by ${usageCount} transaction(s)`, 'error');
      return;
    }

    this.categoryService.deleteCategory(category.id).subscribe({
      next: () => {
        this.financeData.removeCategory(category.id!);
        this.showToast('Category deleted', 'success');
        this.cdr.markForCheck();
      },
      error: (error) => {
        const message = error.status === 409
          ? 'Cannot delete: this category is used by transactions'
          : 'Failed to delete category';
        this.showToast(message, 'error');
        this.loadCategories();
      }
    });
  }

  get incomeCategories(): Category[] {
    return this.categories.filter(category => category.type === 'INCOME');
  }

  get expenseCategories(): Category[] {
    return this.categories.filter(category => category.type === 'EXPENSE');
  }

  getUsageCount(categoryId?: number): number {
    if (!categoryId) return 0;
    return this.transactions.filter(transaction => transaction.categoryId === categoryId).length;
  }

  getTypeLabel(type: Category['type']): string {
    return type === 'INCOME' ? 'Income' : 'Expense';
  }

  private getEmptyCategory(): Category {
    return {
      name: '',
      type: 'EXPENSE'
    };
  }

  private isFormValid(): boolean {
    return !!this.currentCategory.name.trim()
      && (this.currentCategory.type === 'INCOME' || this.currentCategory.type === 'EXPENSE');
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
