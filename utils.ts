
import { Compra, Production, RecipeItem, Insumo, AppState, Sale } from './types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

/**
 * Calcula o estado atual do estoque percorrendo todo o histórico.
 * Excel-like logic: processa entradas e saídas cronologicamente.
 */
export const calculateStockState = (state: AppState) => {
  const stockSummary: Record<string, { 
    quantity: number; 
    averagePrice: number; 
    totalValue: number;
    consumed: number;
    purchased: number;
  }> = {};

  // Inicializa o dicionário de insumos
  state.insumos.forEach(item => {
    stockSummary[item.id] = { quantity: 0, averagePrice: 0, totalValue: 0, consumed: 0, purchased: 0 };
  });

  // 1. Processa as Compras (Entradas)
  const sortedPurchases = [...state.compras].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  sortedPurchases.forEach(compra => {
    const current = stockSummary[compra.itemId];
    if (!current) return;
    
    const qty = Number(compra.quantity) || 0;
    const val = Number(compra.totalValue) || 0;
    
    const newValue = current.totalValue + val;
    const newQty = current.quantity + qty;
    
    current.averagePrice = newQty > 0 ? newValue / newQty : current.averagePrice;
    current.quantity = newQty;
    current.totalValue = newValue;
    current.purchased += qty;
  });

  // 2. Processa as Produções (Saídas)
  state.productions.forEach(prod => {
    state.recipe.forEach(ri => {
      const current = stockSummary[ri.itemId];
      if (!current) return;
      
      const consumedInProd = (Number(ri.quantity) || 0) * (Number(prod.batches) || 0);
      current.quantity -= consumedInProd;
      current.consumed += consumedInProd;
      // Re-calcula o valor total baseado no preço médio
      current.totalValue = current.quantity * current.averagePrice;
    });
  });

  return stockSummary;
};

export const calculateBatchCost = (state: AppState) => {
  const stock = calculateStockState(state);
  let totalCost = 0;
  state.recipe.forEach(ri => {
    const avgPrice = stock[ri.itemId]?.averagePrice || 0;
    totalCost += (Number(ri.quantity) || 0) * avgPrice;
  });
  return totalCost;
};

export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

export const formatNumber = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value);
};

export const getMonthYear = (dateStr: string) => dateStr.substring(0, 7);

export const exportToExcel = (data: any[], fileName: string) => {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Relatorio");
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
};

export interface PDFSection {
  title: string;
  columns: string[];
  rows: any[][];
}

export const generatePDFReport = (
  mainTitle: string, 
  period: string, 
  summary: { label: string, value: string }[], 
  sections: PDFSection[]
) => {
  const doc = new jsPDF();
  
  // Header Design
  doc.setFillColor(16, 185, 129); // Emerald 600
  doc.rect(0, 0, 210, 45, 'F');
  
  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text(mainTitle, 15, 25);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Período Contábil: ${period}`, 15, 33);
  doc.text(`Documento Gerado em: ${new Date().toLocaleString('pt-BR')}`, 15, 38);
  
  let currentY = 60;

  // Bloco de Resumo Financeiro
  doc.setFontSize(14);
  doc.setTextColor(31, 41, 55);
  doc.setFont("helvetica", "bold");
  doc.text("SUMÁRIO EXECUTIVO FINANCEIRO", 15, currentY);
  
  currentY += 8;
  doc.setDrawColor(229, 231, 235);
  doc.line(15, currentY, 195, currentY);
  currentY += 10;

  summary.forEach((item) => {
    const isNegative = item.value.includes("-");
    
    doc.setFontSize(11);
    doc.setTextColor(75, 85, 99);
    doc.setFont("helvetica", "normal");
    doc.text(item.label, 15, currentY);
    
    doc.setTextColor(isNegative ? 185 : 16, isNegative ? 28 : 185, isNegative ? 28 : 129);
    doc.setFont("helvetica", "bold");
    doc.text(item.value, 120, currentY);
    
    currentY += 8;
    if (currentY > 275) { doc.addPage(); currentY = 20; }
  });

  currentY += 15;

  // Tabelas de Detalhamento
  sections.forEach((section) => {
    if (currentY > 230) { doc.addPage(); currentY = 20; }
    
    doc.setFontSize(12);
    doc.setTextColor(16, 185, 129);
    doc.setFont("helvetica", "bold");
    doc.text(section.title.toUpperCase(), 15, currentY);
    
    autoTable(doc, {
      startY: currentY + 5,
      head: [section.columns],
      body: section.rows,
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] },
      styles: { fontSize: 9 },
      margin: { left: 15, right: 15 }
    });
    
    currentY = (doc as any).lastAutoTable.finalY + 15;
  });
  
  doc.save(`${mainTitle.replace(/\s/g, '_')}_${period}.pdf`);
};
