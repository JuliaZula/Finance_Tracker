import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { retry, timeout } from 'rxjs/operators';
import { Category } from '../models/category.model';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {

  private apiUrl = `${environment.apiUrl}/categories`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getAllCategories(): Observable<Category[]> {
    const params = { userId: String(this.authService.getUserId()) };

    return this.http.get<Category[]>(this.apiUrl, { params }).pipe(
      timeout(5000),
      retry({ count: 2, delay: 400 })
    );
  }

  addCategory(category: Category): Observable<Category> {
    return this.http.post<Category>(this.apiUrl, this.withUserId(category));
  }

  updateCategory(category: Category): Observable<Category> {
    const userId = this.authService.getUserId();
    return this.http.put<Category>(`${this.apiUrl}/${category.id}`, this.withUserId(category), {
      params: { userId: String(userId) }
    });
  }

  deleteCategory(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      params: { userId: String(this.authService.getUserId()) },
      responseType: 'text'
    });
  }

  private withUserId(category: Category): Category {
    return { ...category, userId: this.authService.getUserId() };
  }
}
