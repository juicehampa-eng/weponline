
export enum TransactionType {
  SALE = 'SALE',
  PURCHASE = 'PURCHASE',
  EXPENSE = 'EXPENSE'
}

export interface Sale {
  id: string;
  date: string;
  cash: number;
  visa: number;
  total: number;
  signature: string;
}

export interface Purchase {
  id: string;
  date: string;
  item: string;
  quantity: number;
  amount: number;
  signature: string;
}

export interface Expense {
  id: string;
  date: string;
  description: string;
  amount: number;
  signature: string;
}

export interface AccountingState {
  sales: Sale[];
  purchases: Purchase[];
  expenses: Expense[];
}
