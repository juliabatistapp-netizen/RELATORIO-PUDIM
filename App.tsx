
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { TABS, INITIAL_INSUMOS } from './constants.tsx';
import { AppState, Insumo, Compra, RecipeItem, Production, Sale } from './types';
import { 
  calculateStockState, 
  calculateBatchCost, 
  formatCurrency, 
  formatNumber, 
  getMonthYear, 
  generatePDFReport, 
  exportToExcel,
  PDFSection 
} from './utils';
import { 
  PlusCircle, 
  Trash2, 
  Layers, 
  ShoppingBag, 
  Warehouse, 
  Activity, 
  Wallet, 
  FileText, 
  Table as TableIcon, 
  ChefHat, 
  Edit2, 
  Check, 
  X, 
  TrendingUp, 
  ShoppingCart, 
  CloudCheck, 
  RefreshCw, 
  Save, 
  User, 
  AlertCircle,
  Package,
  DollarSign
} from 'lucide-react';

// Configuração Supabase (URL Corrigida)
const SUPABASE_URL = 'https://afuekwdqtkvocdggsnvr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_sJZjduCarOWxpjK8cCZ2qg_jC2Hox-5';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const STORAGE_KEY_USER = 'pudim_master_user_id';
const STORAGE_KEY_LOCAL = 'pudim_master_last_state';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('relatorio');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().substring(0, 7));
  const [userId, setUserId] = useState(() => localStorage.getItem(STORAGE_KEY_USER) || 'Admin_Pudim');
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'error' | 'loading'>('loading');
  
  const [state, setState] = useState<AppState>({
    insumos: INITIAL_INSUMOS as Insumo[],
    compras: [],
    recipe: [
      { itemId: '1', quantity: 395 }, 
      { itemId: '2', quantity: 200 }, 
      { itemId: '3', quantity: 200 }, 
      { itemId: '4', quantity: 3 },   
      { itemId: '5', quantity: 1 },   
      { itemId: '6', quantity: 1 },   
      { itemId: '7', quantity: 1 },   
    ],
    productions: [],
    sales: [],
    initialBalance: 0
  });

  // --- SINCRONIZAÇÃO SUPABASE ---

  const loadFromCloud = useCallback(async (id: string) => {
    setSyncStatus('loading');
    try {
      const { data, error } = await supabase
        .from('confeitaria_data')
        .select('state')
        .eq('id', id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data?.state) {
        setState(data.state);
        setSyncStatus('synced');
      } else {
        const local = localStorage.getItem(STORAGE_KEY_LOCAL);
        if (local) setState(JSON.parse(local));
        setSyncStatus('synced');
      }
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    loadFromCloud(userId);
  }, [userId, loadFromCloud]);

  const syncToCloud = useCallback(async (stateToSave: AppState) => {
    setSyncStatus('syncing');
    try {
      const { error } = await supabase
        .from('confeitaria_data')
        .upsert({ id: userId, state: stateToSave, updated_at: new Date().toISOString() });

      if (error) throw error;
      localStorage.setItem(STORAGE_KEY_LOCAL, JSON.stringify(stateToSave));
      setSyncStatus('synced');
    } catch (err) {
      console.error('Erro ao salvar:', err);
      setSyncStatus('error');
    }
  }, [userId]);

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (syncStatus === 'loading') return;
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(() => {
      syncToCloud(state);
    }, 1500);

    return () => { if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current); };
  }, [state, syncToCloud, syncStatus]);

  // --- CÁLCULOS TÉCNICOS ---

  const stockSummary = useMemo(() => calculateStockState(state), [state]);
  const currentBatchCost = useMemo(() => calculateBatchCost(state), [state]);
  
  const filteredSales = state.sales.filter(s => getMonthYear(s.date) === selectedMonth);
  const filteredProds = state.productions.filter(p => getMonthYear(p.date) === selectedMonth);
  const filteredPurchases = state.compras.filter(c => getMonthYear(c.date) === selectedMonth);

  const monthRevenue = filteredSales.reduce((acc, s) => acc + s.revenue, 0);
  const monthProdCost = filteredProds.reduce((acc, p) => acc + p.totalCost, 0);
  const monthPurchasesCost = filteredPurchases.reduce((acc, c) => acc + c.totalValue, 0);
  const monthProfit = monthRevenue - monthProdCost;

  const totalBalance = useMemo(() => {
    const rev = state.sales.reduce((a,s) => a+s.revenue, 0);
    const exp = state.compras.reduce((a,c) => a+c.totalValue, 0);
    return (state.initialBalance || 0) + rev - exp;
  }, [state]);

  // --- COMPONENTES DE INTERFACE ---

  const renderHeader = () => (
    <header className="bg-emerald-600 text-white p-6 shadow-lg mb-6 rounded-b-3xl">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-white/20 p-3 rounded-2xl">
            <Layers className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">Pudim Master Cloud</h1>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase">
                {syncStatus === 'synced' && <><CloudCheck className="w-4 h-4 text-emerald-300" /> Sincronizado</>}
                {syncStatus === 'syncing' && <><RefreshCw className="w-4 h-4 animate-spin" /> Salvando...</>}
                {syncStatus === 'loading' && <><RefreshCw className="w-4 h-4 animate-spin" /> Carregando...</>}
                {syncStatus === 'error' && <><AlertCircle className="w-4 h-4 text-red-300" /> Erro Cloud</>}
              </div>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <User className="w-3 h-3 opacity-70" />
              {isEditingUser ? (
                <div className="flex items-center gap-2">
                  <input 
                    className="bg-emerald-700 text-white px-2 py-0.5 rounded outline-none border border-white/20 text-xs"
                    value={userId}
                    onChange={e => setUserId(e.target.value)}
                    onBlur={() => { setIsEditingUser(false); localStorage.setItem(STORAGE_KEY_USER, userId); }}
                    autoFocus
                  />
                </div>
              ) : (
                <span className="text-xs opacity-80 cursor-pointer" onClick={() => setIsEditingUser(true)}>
                  ID da Conta: <strong>{userId}</strong>
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-4">
          <div className="bg-emerald-700/50 p-4 rounded-2xl text-center min-w-[150px] border border-white/10 shadow-inner">
            <p className="text-[10px] uppercase font-bold text-emerald-100 opacity-60">Saldo Histórico</p>
            <p className="text-2xl font-black">{formatCurrency(totalBalance)}</p>
          </div>
          <div className="flex flex-col justify-center">
            <select 
              value={selectedMonth} 
              onChange={e => setSelectedMonth(e.target.value)}
              className="bg-white text-emerald-700 font-bold p-2.5 rounded-xl border-none shadow-md"
            >
              {[...new Set([...state.sales, ...state.productions, ...state.compras].map(i => getMonthYear(i.date)))].sort().reverse().map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
              {!([...new Set([...state.sales, ...state.productions, ...state.compras].map(i => getMonthYear(i.date)))].includes(new Date().toISOString().substring(0, 7))) && (
                <option value={new Date().toISOString().substring(0, 7)}>{new Date().toISOString().substring(0, 7)}</option>
              )}
            </select>
          </div>
        </div>
      </div>
    </header>
  );

  // Fix: Added missing renderTabs function to handle navigation between sections
  const renderTabs = () => (
    <nav className="max-w-7xl mx-auto px-6 mb-8 overflow-x-auto no-scrollbar">
      <div className="flex gap-2 min-w-max">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 scale-105'
                : 'bg-white text-gray-500 hover:bg-emerald-50 hover:text-emerald-600 shadow-sm'
            }`}
          >
            {tab.icon}
            <span className="text-sm whitespace-nowrap">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );

  const RelatorioTab = () => {
    const handlePDF = () => {
      const summary = [
        { label: "Vendas Totais (Faturamento Bruto)", value: formatCurrency(monthRevenue) },
        { label: "Custo Insumos (Produção Realizada)", value: `-${formatCurrency(monthProdCost)}` },
        { label: "Lucro Operacional Estimado", value: formatCurrency(monthProfit) },
        { label: "Saídas de Caixa (Compras do Mês)", value: `-${formatCurrency(monthPurchasesCost)}` },
        { label: "RESULTADO LÍQUIDO FINANCEIRO", value: formatCurrency(monthRevenue - monthPurchasesCost) },
        { label: "VALOR EM ESTOQUE ATUAL", value: formatCurrency(Object.values(stockSummary).reduce((a,s)=>a+s.totalValue,0)) }
      ];

      const sections: PDFSection[] = [
        {
          title: "Histórico de Vendas",
          columns: ["Data", "Qtd", "Unit", "Total"],
          rows: filteredSales.map(s => [s.date, `${s.quantity} un`, formatCurrency(s.unitPrice), formatCurrency(s.revenue)])
        },
        {
          title: "Histórico de Produção",
          columns: ["Data", "Receitas", "Unidades", "Custo Total"],
          rows: filteredProds.map(p => [p.date, p.batches, `${p.totalPuddings} un`, formatCurrency(p.totalCost)])
        },
        {
          title: "Posição de Estoque",
          columns: ["Item", "Saldo", "PMP", "Subtotal"],
          rows: state.insumos.map(i => {
            const s = stockSummary[i.id];
            return [i.name, `${formatNumber(s.quantity)} ${i.unit}`, formatCurrency(s.averagePrice), formatCurrency(s.totalValue)];
          })
        }
      ];

      generatePDFReport("Balanço Profissional Mensal", selectedMonth, summary, sections);
    };

    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="text-2xl font-bold text-gray-800">Painel de Resultados - {selectedMonth}</h3>
            <p className="text-sm text-gray-500">Visão consolidada de caixa, lucro e estoque.</p>
          </div>
          <button onClick={handlePDF} className="bg-red-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-red-700 shadow-lg active:scale-95 transition-all">
            <FileText className="w-5 h-5" /> Exportar Balanço PDF
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-3xl border-l-8 border-emerald-500 shadow-sm">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Faturamento</p>
            <p className="text-3xl font-black text-emerald-600">{formatCurrency(monthRevenue)}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border-l-8 border-orange-500 shadow-sm">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Custo Insumos</p>
            <p className="text-3xl font-black text-orange-600">{formatCurrency(monthProdCost)}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border-l-8 border-blue-500 shadow-sm">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Lucro Líquido</p>
            <p className="text-3xl font-black text-blue-600">{formatCurrency(monthRevenue - monthPurchasesCost)}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border-l-8 border-purple-500 shadow-sm">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Valor Estoque</p>
            <p className="text-3xl font-black text-purple-600">{formatCurrency(Object.values(stockSummary).reduce((a,s)=>a+s.totalValue,0))}</p>
          </div>
        </div>

        {/* Tabelas e Movimentação */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-6 rounded-3xl border shadow-sm">
            <h4 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><DollarSign className="w-5 h-5 text-emerald-500" /> Vendas Recentes</h4>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-400 text-xs font-bold uppercase border-b">
                <tr><th className="p-3 text-left">Data</th><th className="p-3 text-center">Un</th><th className="p-3 text-right">Valor</th></tr>
              </thead>
              <tbody>
                {filteredSales.map(s => (
                  <tr key={s.id} className="border-b hover:bg-gray-50"><td className="p-3">{s.date}</td><td className="p-3 text-center font-bold">{s.quantity}</td><td className="p-3 text-right font-bold text-emerald-600">{formatCurrency(s.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-gray-900 text-white p-8 rounded-3xl shadow-xl">
             <h4 className="font-bold text-emerald-400 mb-6 flex items-center gap-2 text-lg"><Wallet className="w-6 h-6" /> Balanço de Caixa Mensal</h4>
             <div className="space-y-4">
               <div className="flex justify-between border-b border-gray-800 pb-3"><span>Receitas (Vendas)</span><span className="text-emerald-400 font-bold">+{formatCurrency(monthRevenue)}</span></div>
               <div className="flex justify-between border-b border-gray-800 pb-3"><span>Despesas (Compras)</span><span className="text-red-400 font-bold">-{formatCurrency(monthPurchasesCost)}</span></div>
               <div className="flex justify-between pt-4 text-xl font-black"><span>Saldo Final</span><span className={monthRevenue - monthPurchasesCost >= 0 ? 'text-emerald-300' : 'text-red-400'}>{formatCurrency(monthRevenue - monthPurchasesCost)}</span></div>
             </div>
          </div>
        </div>
      </div>
    );
  };

  const ComprasTab = () => {
    const [compra, setCompra] = useState({ date: new Date().toISOString().split('T')[0], itemId: state.insumos[0]?.id || '', qty: 0, val: 0 });
    const add = () => {
      if (compra.qty <= 0 || compra.val <= 0) return;
      const insumo = state.insumos.find(i=>i.id===compra.itemId);
      if(!insumo) return;
      setState(p => ({ ...p, compras: [...p.compras, { id: Date.now().toString(), date: compra.date, itemId: compra.itemId, quantity: compra.qty, unit: insumo.unit, totalValue: compra.val }] }));
      setCompra({...compra, qty: 0, val: 0});
    };
    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-emerald-500" /> Registrar Compra</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <select value={compra.itemId} onChange={e => setCompra({...compra, itemId: e.target.value})} className="border p-2.5 rounded-xl">
              {state.insumos.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <input type="number" placeholder="Qtd" value={compra.qty || ''} onChange={e => setCompra({...compra, qty: Number(e.target.value)})} className="border p-2.5 rounded-xl" />
            <input type="number" placeholder="Valor Total" value={compra.val || ''} onChange={e => setCompra({...compra, val: Number(e.target.value)})} className="border p-2.5 rounded-xl" />
            <button onClick={add} className="bg-emerald-500 text-white font-bold rounded-xl px-4 py-2 hover:bg-emerald-600 transition-all">Lançar Compra</button>
          </div>
        </div>
        <div className="bg-white rounded-2xl border overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 font-bold uppercase text-[10px] text-gray-400 border-b">
              <tr><th className="p-4">Data</th><th className="p-4">Item</th><th className="p-4">Qtd</th><th className="p-4">Valor</th><th className="p-4 text-center">Excluir</th></tr>
            </thead>
            <tbody className="divide-y">
              {filteredPurchases.reverse().map(c => (
                <tr key={c.id} className="hover:bg-gray-50"><td className="p-4">{c.date}</td><td className="p-4 font-bold">{state.insumos.find(i=>i.id===c.itemId)?.name}</td><td className="p-4">{formatNumber(c.quantity)} {c.unit}</td><td className="p-4 font-bold text-emerald-600">{formatCurrency(c.totalValue)}</td><td className="p-4 text-center"><button onClick={() => setState(s => ({ ...s, compras: s.compras.filter(comp => comp.id !== c.id) }))} className="text-red-300 hover:text-red-600"><Trash2 className="w-4 h-4 mx-auto" /></button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const ProducaoTab = () => {
    const [prod, setProd] = useState({ date: new Date().toISOString().split('T')[0], batches: 1, yield: 8 });
    const add = () => {
      const totalCost = prod.batches * currentBatchCost;
      const totalPuddings = prod.batches * prod.yield;
      setState(p => ({ ...p, productions: [...p.productions, { id: Date.now().toString(), date: prod.date, batches: prod.batches, yieldPerBatch: prod.yield, totalPuddings, totalCost, unitCost: totalCost / (totalPuddings || 1) }] }));
    };
    return (
      <div className="space-y-6">
        <div className="bg-white p-8 rounded-3xl shadow-sm border max-w-xl mx-auto text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto text-emerald-600 shadow-inner"><Activity className="w-8 h-8" /></div>
          <h2 className="text-2xl font-black text-gray-800">Nova Jornada de Produção</h2>
          <div className="grid grid-cols-2 gap-4 text-left">
            <div><label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Data</label><input type="date" value={prod.date} onChange={e => setProd({...prod, date: e.target.value})} className="w-full border p-3 rounded-2xl bg-gray-50 font-bold" /></div>
            <div><label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Receitas</label><input type="number" value={prod.batches} onChange={e => setProd({...prod, batches: Number(e.target.value)})} className="w-full border p-3 rounded-2xl bg-gray-50 font-bold" /></div>
          </div>
          <div className="text-left"><label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Pudins por Receita</label><input type="number" value={prod.yield} onChange={e => setProd({...prod, yield: Number(e.target.value)})} className="w-full border p-4 rounded-2xl bg-emerald-50 text-emerald-700 text-2xl font-black" /></div>
          <div className="p-4 bg-gray-50 rounded-2xl flex justify-between font-bold text-gray-600 border border-gray-100"><span>Custo Estimado da Fornada:</span><span>{formatCurrency(prod.batches * currentBatchCost)}</span></div>
          <button onClick={add} className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl shadow-xl hover:bg-emerald-700 transition-all active:scale-95 text-lg uppercase">Lançar Produção e Baixar Estoque</button>
        </div>
      </div>
    );
  };

  const EstoqueTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-8 rounded-3xl border shadow-sm flex items-center gap-6">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl"><Warehouse className="w-8 h-8" /></div>
          <div><p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Patrimônio Insumos</p><p className="text-3xl font-black text-emerald-600">{formatCurrency(Object.values(stockSummary).reduce((a,s)=>a+s.totalValue,0))}</p></div>
        </div>
        <div className="bg-white p-8 rounded-3xl border shadow-sm flex items-center gap-6">
          <div className="p-4 bg-orange-50 text-orange-600 rounded-2xl"><Package className="w-8 h-8" /></div>
          <div><p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Itens em Alerta</p><p className="text-3xl font-black text-orange-600">{Object.values(stockSummary).filter(s => s.quantity < 5).length}</p></div>
        </div>
      </div>
      <div className="bg-white rounded-3xl border overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-xs font-bold uppercase text-gray-400 border-b">
            <tr><th className="p-5">Insumo</th><th className="p-5">Saldo Atual</th><th className="p-5">Custo Médio</th><th className="p-5 text-right">Valor em Estoque</th></tr>
          </thead>
          <tbody className="divide-y">
            {state.insumos.map(i => {
              const s = stockSummary[i.id];
              const isLow = s.quantity < 5;
              return (
                <tr key={i.id} className={isLow ? 'bg-orange-50/20' : ''}>
                  <td className="p-5 font-bold text-gray-800">{i.name}</td>
                  <td className="p-5"><span className={`px-3 py-1 rounded-full text-[10px] font-bold mr-3 ${isLow ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-600'}`}>{isLow ? 'REPOR' : 'OK'}</span>{formatNumber(s.quantity)} {i.unit}</td>
                  <td className="p-5 text-gray-500">{formatCurrency(s.averagePrice)}</td>
                  <td className="p-5 text-right font-black">{formatCurrency(s.totalValue)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const VendasTab = () => {
    const [venda, setVenda] = useState({ date: new Date().toISOString().split('T')[0], qty: 0, price: 0 });
    const add = () => {
      if (venda.qty <= 0 || venda.price <= 0) return;
      setState(p => ({ ...p, sales: [...p.sales, { id: Date.now().toString(), date: venda.date, quantity: venda.qty, unitPrice: venda.price, revenue: venda.qty * venda.price }] }));
      setVenda({...venda, qty: 0, price: 0});
    };
    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-800"><DollarSign className="w-5 h-5 text-emerald-500" /> Registrar Venda Direta</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input type="date" value={venda.date} onChange={e => setVenda({...venda, date: e.target.value})} className="border p-2.5 rounded-xl text-sm" />
            <input type="number" placeholder="Quantidade" value={venda.qty || ''} onChange={e => setVenda({...venda, qty: Number(e.target.value)})} className="border p-2.5 rounded-xl text-sm" />
            <input type="number" placeholder="Preço de Venda/Un" value={venda.price || ''} onChange={e => setVenda({...venda, price: Number(e.target.value)})} className="border p-2.5 rounded-xl text-sm" />
            <button onClick={add} className="bg-emerald-600 text-white rounded-xl px-4 py-2 font-bold hover:bg-emerald-700 transition-all shadow-md active:scale-95">Confirmar Venda</button>
          </div>
        </div>
      </div>
    );
  };

  const FluxoTab = () => (
    <div className="space-y-6">
      <div className="bg-emerald-600 text-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-center relative overflow-hidden">
        <div className="relative z-10 text-center md:text-left mb-6 md:mb-0">
          <p className="opacity-70 font-bold uppercase text-[10px] tracking-widest mb-2">Balanço Histórico Consolidado</p>
          <h3 className="text-5xl font-black">{formatCurrency(totalBalance)}</h3>
          <p className="mt-2 text-xs font-medium opacity-60">Soma de todas as entradas menos saídas reais de caixa.</p>
        </div>
        <Wallet className="w-48 h-48 absolute -right-8 -bottom-8 opacity-10 transform -rotate-12" />
      </div>
      <div className="bg-white rounded-3xl border overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 font-bold uppercase text-xs text-gray-400 border-b">
            <tr><th className="p-5">Data</th><th className="p-5">Tipo de Operação</th><th className="p-5 text-right">Montante</th></tr>
          </thead>
          <tbody className="divide-y">
            {[...state.compras.map(c=>({date:c.date, desc: `Saída (Compra): ${state.insumos.find(i=>i.id===c.itemId)?.name}`, val: -c.totalValue})), ...state.sales.map(s=>({date:s.date, desc: `Entrada (Venda): ${s.quantity} pudins`, val: s.revenue}))].sort((a,b)=>new Date(b.date).getTime() - new Date(a.date).getTime()).map((t, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="p-5 font-mono text-[10px] text-gray-400">{t.date}</td>
                <td className="p-5 font-bold text-gray-700">{t.desc}</td>
                <td className={`p-5 text-right font-black ${t.val>0?'text-emerald-600':'text-red-500'}`}>{formatCurrency(t.val)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="pb-12 min-h-screen bg-gray-50 text-gray-900">
      {renderHeader()}
      {renderTabs()}
      <main className="max-w-7xl mx-auto px-6 mt-8">
        {activeTab === 'relatorio' && <RelatorioTab />}
        {activeTab === 'compras' && <ComprasTab />}
        {activeTab === 'producao' && <ProducaoTab />}
        {activeTab === 'estoque' && <EstoqueTab />}
        {activeTab === 'vendas' && <VendasTab />}
        {activeTab === 'fluxo' && <FluxoTab />}
        {activeTab === 'cadastro' && <div className="p-10 text-center text-gray-400 italic">Módulo de cadastro em modo leitura. Edite no código constants.tsx para novos itens base.</div>}
        {activeTab === 'receita' && <div className="p-10 text-center text-gray-400 italic">Receita Base fixa conforme ficha técnica original.</div>}
      </main>
      <footer className="mt-24 py-12 border-t text-center text-gray-400 text-[10px] uppercase font-bold tracking-widest">
        <div className="flex justify-center items-center gap-4 mb-3">
          <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full shadow-sm"><CloudCheck className="w-3 h-3" /> Supabase Sincronizado</span>
          <span className="text-gray-200">|</span>
          <span>Pudim Master PRO Cloud v7.0.1</span>
        </div>
        <p className="max-w-md mx-auto leading-relaxed">Conta vinculada ao ID: {userId}. Seus dados estão salvos e seguros na nuvem da Supabase.</p>
      </footer>
    </div>
  );
};

export default App;
