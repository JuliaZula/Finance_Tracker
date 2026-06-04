import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { retry, timeout } from 'rxjs/operators';
import { Goal } from '../models/goal.model';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class GoalService {

  private apiUrl = `${environment.apiUrl}/goals`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getAllGoals(): Observable<Goal[]> {
    const params = { userId: String(this.authService.getUserId()) };

    return this.http.get<Goal[]>(this.apiUrl, { params }).pipe(
      timeout(5000),
      retry({ count: 2, delay: 400 })
    );
  }

  addGoal(goal: Goal): Observable<Goal> {
    return this.http.post<Goal>(this.apiUrl, this.withUserId(goal));
  }

  updateGoal(goal: Goal): Observable<Goal> {
    const userId = this.authService.getUserId();
    return this.http.put<Goal>(`${this.apiUrl}/${goal.id}`, this.withUserId(goal), {
      params: { userId: String(userId) }
    });
  }

  deleteGoal(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      params: { userId: String(this.authService.getUserId()) },
      responseType: 'text'
    });
  }

  private withUserId(goal: Goal): Goal {
    return { ...goal, userId: this.authService.getUserId() };
  }
}
