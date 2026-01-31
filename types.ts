
export type Category = 'Ingrediente' | 'Embalagem';
export type Unit = 'g' | 'kg' | 'ml' | 'l' | 'unidade';
export type ItemType = 'Direto' | 'Indireto';

export interface Insumo {
  id: string;
  code: string;
  name: string;
  category: Category;
  unit: Unit;
  type: ItemType;
}

export interface Compra {
  id: string;
  date: string;
  itemId: string;
  quantity: number;
  unit: Unit;
  totalValue: number;
}

export interface RecipeItem {
  itemId: string;
  quantity: number; 
}

export interface Production {
  id: string;
  date: string;
  batches: number; 
  yieldPerBatch: number; // Novo: rendimento customizado por batch
  totalPuddings: number; 
  totalCost: number;
  unitCost: number;
}

export interface Sale {
  id: string;
  date: string;
  quantity: number;
  unitPrice: number;
  revenue: number;
}

export interface AppState {
  insumos: Insumo[];
  compras: Compra[];
  recipe: RecipeItem[];
  productions: Production[];
  sales: Sale[];
  initialBalance: number; // Novo: Saldo inicial para histórico
}
