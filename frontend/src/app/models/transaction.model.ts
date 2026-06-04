export interface Transaction {
  id?: number;
  userId: number;
  categoryId: number;
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  description: string;
  date: string; // ISO date string yyyy-MM-dd
  recurring?: boolean;
  recurrenceFrequency?: string | null;
}
