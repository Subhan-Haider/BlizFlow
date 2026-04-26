// AI Insights Service - Provides AI-powered insights for business data
import { getAIInsight } from '@/lib/api/openrouter';

export interface BusinessMetrics {
  totalRevenue: number;
  activeClients: number;
  outstandingInvoices: number;
  overdueAmount: number;
  overdueCount: number;
  revenueChange: number;
  monthlyRevenue: Array<{ month: string; revenue: number }>;
}

export interface InventoryMetrics {
  totalProducts: number;
  totalValue: number;
  totalInvestment?: number;
  potentialProfit?: number;
  categoryCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  turnoverRate?: number;
  topCategory?: string;
  topCategoryValue?: number;
  isBalanced?: boolean;
}

export interface ClientData {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  address?: string;
}

export interface ReportData {
  totalRevenue: number;
  totalExpenses: number;
  profit: number;
  revenueByMonth: Record<string, number>;
  expensesByCategory: Record<string, number>;
  topClientsList: Array<{ name: string; revenue: number }>;
}

export interface BudgetingMetrics {
  totalBudget: number;
  totalSpent: number;
  utilizationPercentage: number;
  overBudgetCount: number;
  underBudgetCount: number;
  budgetByCategory: Record<string, { budget: number; spent: number }>;
}

export interface CRMMetrics {
  totalContacts: number;
  totalDeals: number;
  activeDealsCount: number;
  pipelineValue: number;
  closedWonCount: number;
  closedWonValue: number;
  closedLostCount: number;
  winRate: number;
  averageDealValue: number;
}

export interface SalesForecastingMetrics {
  averageRevenue: number;
  growthRate: number;
  totalForecast: number;
  forecastMonth1?: number;
  forecastMonth2?: number;
  forecastMonth3?: number;
  pipelineValue: number;
  wonDealsCount: number;
  wonDealsValue: number;
}

/**
 * Generate AI-powered business summary
 */
export async function generateBusinessSummary(metrics: BusinessMetrics): Promise<string> {
  const prompt = `Generate a concise, professional business summary based on these metrics:
- Total Revenue: $${metrics.totalRevenue.toLocaleString()}
- Active Clients: ${metrics.activeClients}
- Outstanding Invoices: $${metrics.outstandingInvoices.toLocaleString()}
- Overdue Amount: $${metrics.overdueAmount.toLocaleString()} (${metrics.overdueCount} invoices)
- Revenue Change: ${metrics.revenueChange >= 0 ? '+' : ''}${metrics.revenueChange.toFixed(1)}%

Provide a professional, actionable business summary. Use clean Markdown formatting.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    console.warn('[AI Insights] OpenRouter failed, using basic summary');
    return `Business Summary: Total revenue is $${metrics.totalRevenue.toLocaleString()} with ${metrics.activeClients} active clients. There are ${metrics.overdueCount} overdue invoices totaling $${metrics.overdueAmount.toLocaleString()}. Revenue has changed by ${metrics.revenueChange.toFixed(1)}% recently.`;
  }
}

export interface ExpenseMetrics { 
  totalExpenses: number; 
  expenseCount: number; 
  expensesByCategory: Record<string, number>;
  averageExpense?: number;
  previousPeriodExpenses?: number;
  period?: string;
  largestExpense?: number;
  smallestExpense?: number;
}

/**
 * Generate AI-powered expense summary
 */
export async function generateExpenseSummary(
  metrics: ExpenseMetrics,
  period: string = 'this month'
): Promise<string> {
  const categorySummary = Object.entries(metrics.expensesByCategory)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([cat, amt]) => `${cat}: $${amt.toLocaleString()}`)
    .join(', ');

  const prompt = `Provide a concise expense analysis for ${period}:
- Total Expenses: $${metrics.totalExpenses.toLocaleString()}
- Transaction Count: ${metrics.expenseCount}
- Top Categories: ${categorySummary}
${metrics.previousPeriodExpenses ? `- Previous Period: $${metrics.previousPeriodExpenses.toLocaleString()}` : ''}

Analyze trends and suggest cost-saving opportunities. Use clean Markdown.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return `Expense Summary (${period}): Total expenses of $${metrics.totalExpenses.toLocaleString()} across ${metrics.expenseCount} transactions. Top categories include: ${categorySummary}.`;
  }
}

/**
 * Generate AI-powered client notes and talking points
 */
export async function generateClientNotes(
  client: ClientData,
  relatedInvoices?: Array<{ id: string; total: number; status: string; issueDate: string; clientName: string }>
): Promise<string> {
  const invoiceSummary = relatedInvoices && relatedInvoices.length > 0
    ? `\n\nInvoice History:
- Total Invoices: ${relatedInvoices.length}
- Total Value: $${relatedInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0).toLocaleString()}
- Status: ${relatedInvoices.filter(inv => inv.status === 'paid').length} paid, ${relatedInvoices.filter(inv => inv.status === 'overdue').length} overdue`
    : '\n\nNo invoice history available.';

  const prompt = `Generate comprehensive client notes and strategic talking points for a meeting with:
- Name: ${client.name}
- Company: ${client.company || 'Not provided'}
${invoiceSummary}

Provide a detailed, professional summary for a business meeting.
- Use standard Markdown only (headers, lists, bold text).
- DO NOT use HTML tags like <br>. Use newlines for spacing.
- DO NOT use complex tables. Use clean bulleted lists for data.
- Highlight key talking points based on history.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return `Client Notes for ${client.name}${client.company ? ` (${client.company})` : ''}: ${invoiceSummary}`;
  }
}

/**
 * Generate AI-powered report summary from financial data
 */
export async function generateReportSummary(reportData: ReportData, invoiceCount: number, clientCount: number): Promise<string> {
  const prompt = `Analyze this financial report:
- Revenue: $${reportData.totalRevenue.toLocaleString()}
- Expenses: $${reportData.totalExpenses.toLocaleString()}
- Profit: $${reportData.profit.toLocaleString()}
- Invoices: ${invoiceCount}
- Clients: ${clientCount}

Provide 3-4 paragraphs of detailed professional financial analysis. Use standard Markdown.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return `Financial Report: Total revenue of $${reportData.totalRevenue.toLocaleString()} and expenses of $${reportData.totalExpenses.toLocaleString()}, resulting in $${reportData.profit.toLocaleString()} profit.`;
  }
}

/**
 * Generate AI-powered inventory summary from inventory metrics
 */
export async function generateInventorySummary(metrics: InventoryMetrics): Promise<string> {
  const prompt = `Analyze these inventory metrics:
- Total Products: ${metrics.totalProducts}
- Sell Value: $${metrics.totalValue.toLocaleString()}
${metrics.totalInvestment ? `- Buy Cost (Investment): $${metrics.totalInvestment.toLocaleString()}` : ''}
${metrics.potentialProfit ? `- Estimated Unrealized Profit: $${metrics.potentialProfit.toLocaleString()}` : ''}
- Low Stock items: ${metrics.lowStockCount}
- Out of Stock items: ${metrics.outOfStockCount}
${metrics.topCategory ? `- Top Category by Value: ${metrics.topCategory}` : ''}

Provide a professional inventory health assessment and profitability analysis using clean Markdown.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return `Inventory Summary: ${metrics.totalProducts} products totaling $${metrics.totalValue.toLocaleString()}. ${metrics.lowStockCount} items are low on stock and ${metrics.outOfStockCount} are out of stock.`;
  }
}

/**
 * Generate AI-powered CRM summary from metrics
 */
export async function generateCRMSummary(metrics: CRMMetrics): Promise<string> {
  const prompt = `Analyze these CRM metrics:
- Total Contacts: ${metrics.totalContacts}
- Total Deals: ${metrics.totalDeals}
- Active Deals: ${metrics.activeDealsCount}
- Pipeline Value: $${metrics.pipelineValue.toLocaleString()}
- Closed Won: ${metrics.closedWonCount} ($${metrics.closedWonValue.toLocaleString()})
- Closed Lost: ${metrics.closedLostCount}
- Win Rate: ${metrics.winRate.toFixed(1)}%
- Average Deal Size: $${metrics.averageDealValue.toLocaleString()}

Provide insights on sales performance and pipeline health using clean Markdown.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return `CRM Summary: ${metrics.totalContacts} contacts and ${metrics.totalDeals} deals. Win rate is ${metrics.winRate.toFixed(1)}% and pipeline value is $${metrics.pipelineValue.toLocaleString()}.`;
  }
}

/**
 * Generate AI-powered budgeting summary
 */
export async function generateBudgetingSummary(metrics: BudgetingMetrics): Promise<string> {
  const prompt = `Analyze this budget performance:
- Total Budget: $${metrics.totalBudget.toLocaleString()}
- Total Spent: $${metrics.totalSpent.toLocaleString()}
- Utilization: ${metrics.utilizationPercentage.toFixed(1)}%
- Over Budget Categories: ${metrics.overBudgetCount}

Provide a professional budget assessment and recommendations using clean Markdown.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return `Budgeting Summary: $${metrics.totalSpent.toLocaleString()} spent out of $${metrics.totalBudget.toLocaleString()} budgeted (${metrics.utilizationPercentage.toFixed(1)}% utilization).`;
  }
}

/**
 * Generate AI-powered sales forecasting summary
 */
export async function generateSalesForecastingSummary(metrics: SalesForecastingMetrics): Promise<string> {
  const prompt = `Analyze these forecasting metrics:
- Average Monthly Revenue: $${metrics.averageRevenue.toLocaleString()}
- Growth Rate: ${metrics.growthRate.toFixed(1)}%
- Total 3-Month Forecast: $${metrics.totalForecast.toLocaleString()}
- Pipeline Value: $${metrics.pipelineValue.toLocaleString()}

Provide professional sales trend analysis and growth predictions using clean Markdown.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return `Sales Forecast: Based on a ${metrics.growthRate.toFixed(1)}% growth rate, we forecast $${metrics.totalForecast.toLocaleString()} in revenue over the next 3 months.`;
  }
}

/**
 * Generate AI-powered smart replenishment plan
 */
export async function generateSmartReplenishmentPlan(
  lowStockItems: Array<{ name: string; quantity: number; buyPrice: number; price: number; category: string }>,
  suppliers: Array<{ name: string; category: string; rating: number }>
): Promise<string> {
  const itemsList = lowStockItems.map(i => `- ${i.name} (${i.quantity} left, Cost: $${i.buyPrice}, Sell: $${i.price})`).join('\n');
  const suppliersList = suppliers.map(s => `- ${s.name} (${s.category}, Rating: ${s.rating}/5)`).join('\n');

  const prompt = `Generate a smart inventory replenishment strategy based on this data:

Low Stock Items:
${itemsList}

Available Suppliers:
${suppliersList}

Provide:
1. Priority list of what to restock first and why.
2. Best supplier matches for each category.
3. Estimated investment vs potential profit calculation.
4. Professional advice on stock optimization.

Use clean Markdown formatting.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return "Unable to generate smart plan at this time. Please check your inventory manually.";
  }
}

/**
 * Generate AI-powered customer churn and VIP analysis
 */
export async function generateChurnAnalysis(
  contacts: Array<{ name: string; totalSpent: number; totalOrders: number; lastPurchaseDate?: any }>
): Promise<string> {
  const contactSummary = contacts
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, 15)
    .map(c => `- ${c.name}: $${c.totalSpent.toLocaleString()} (${c.totalOrders} orders, Last: ${c.lastPurchaseDate ? new Date(c.lastPurchaseDate.toDate()).toLocaleDateString() : 'Never'})`)
    .join('\n');

  const prompt = `Analyze this customer data to identify VIPs and At-Risk (Churning) customers:

Top Customers:
${contactSummary}

Provide:
1. VIP Identification: Who are the most valuable customers?
2. Churn Risk: Which customers haven't purchased recently and need re-engagement?
3. Retention Strategy: Specific actions to keep these customers.
4. Growth Opportunities: How to turn regular customers into VIPs.

Use clean Markdown formatting.`;

  try {
    const result = await getAIInsight(prompt);
    if (result) return result;
    throw new Error('AI providers failed');
  } catch (error: any) {
    return "Churn analysis unavailable. Review customer 'Last Purchase Date' manually for insights.";
  }
}


