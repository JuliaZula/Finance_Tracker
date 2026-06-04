export interface Category {
  id?: number;
  userId?: number;
  name: string;
  type: 'INCOME' | 'EXPENSE';
}
