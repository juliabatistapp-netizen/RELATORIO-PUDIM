
import { 
  ClipboardList, 
  ShoppingCart, 
  Warehouse, 
  ChefHat, 
  Activity, 
  DollarSign, 
  Wallet, 
  BarChart3 
} from 'lucide-react';
import React from 'react';

export const PUDDINGS_PER_BATCH = 8;

export const TABS = [
  { id: 'cadastro', label: 'Cadastro Insumos', icon: <ClipboardList className="w-5 h-5" /> },
  { id: 'compras', label: 'Compras/Estoque', icon: <ShoppingCart className="w-5 h-5" /> },
  { id: 'estoque', label: 'Estoque Atual', icon: <Warehouse className="w-5 h-5" /> },
  { id: 'receita', label: 'Receita Base', icon: <ChefHat className="w-5 h-5" /> },
  { id: 'producao', label: 'Produção', icon: <Activity className="w-5 h-5" /> },
  { id: 'vendas', label: 'Vendas', icon: <DollarSign className="w-5 h-5" /> },
  { id: 'fluxo', label: 'Fluxo de Caixa', icon: <Wallet className="w-5 h-5" /> },
  { id: 'relatorio', label: 'Relatório Mensal', icon: <BarChart3 className="w-5 h-5" /> },
];

export const INITIAL_INSUMOS = [
  { id: '1', code: 'LC-001', name: 'Leite Condensado', category: 'Ingrediente', unit: 'g', type: 'Direto' },
  { id: '2', code: 'AC-001', name: 'Açúcar', category: 'Ingrediente', unit: 'g', type: 'Direto' },
  { id: '3', code: 'CL-001', name: 'Creme de Leite', category: 'Ingrediente', unit: 'g', type: 'Direto' },
  { id: '4', code: 'OV-001', name: 'Ovos', category: 'Ingrediente', unit: 'unidade', type: 'Direto' },
  { id: '5', code: 'FO-001', name: 'Forma 120ml', category: 'Embalagem', unit: 'unidade', type: 'Indireto' },
  { id: '6', code: 'CO-001', name: 'Colher', category: 'Embalagem', unit: 'unidade', type: 'Indireto' },
  { id: '7', code: 'SA-001', name: 'Saco Plástico', category: 'Embalagem', unit: 'unidade', type: 'Indireto' },
];
