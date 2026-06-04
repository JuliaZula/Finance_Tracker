import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { retry, timeout } from 'rxjs/operators';
import { Transaction } from '../models/transaction.model';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class TransactionService {

  private apiUrl = `${environment.apiUrl}/transactions`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getAllTransactions(): Observable<Transaction[]> {
    const params = { userId: String(this.authService.getUserId()) };

    return this.http.get<Transaction[]>(this.apiUrl, { params }).pipe(
      timeout(5000),
      retry({ count: 2, delay: 400 })
    );
  }

  getFilteredTransactions(filters: {
    search?: string;
    type?: string;
    categoryId?: string | number;
    dateFrom?: string;
    dateTo?: string;
    amountMin?: string | number;
    amountMax?: string | number;
  }): Observable<Transaction[]> {
    const params: Record<string, string> = {
      userId: String(this.authService.getUserId())
    };

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params[key] = String(value);
      }
    });

    return this.http.get<Transaction[]>(this.apiUrl, { params }).pipe(
      timeout(5000),
      retry({ count: 2, delay: 400 })
    );
  }

  addTransaction(transaction: Transaction): Observable<Transaction> {
    return this.http.post<Transaction>(this.apiUrl, this.withUserId(transaction));
  }

  updateTransaction(transaction: Transaction): Observable<Transaction> {
    const userId = this.authService.getUserId();
    return this.http.put<Transaction>(`${this.apiUrl}/${transaction.id}`, this.withUserId(transaction), {
      params: { userId: String(userId) }
    });
  }

  deleteTransaction(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      params: { userId: String(this.authService.getUserId()) },
      responseType: 'text'
    });
  }

  private withUserId(transaction: Transaction): Transaction {
    return { ...transaction, userId: this.authService.getUserId() };
  }
}
