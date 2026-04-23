/**
 * Built-in Summary Templates
 * Used as fallback when Local AI gives generic/unhelpful answers or when all AI services fail
 */

// Define types locally to avoid circular dependency
interface InventoryMetrics {
  totalProducts: number;
  totalValue: number;
  categoryCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  turnoverRate?: number;
  topCategory?: string;
  topCategoryValue?: number;
}

interface CRMMetrics {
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

interface ExpenseMetrics {
  totalExpenses: number;
  expenseCount: number;
  expensesByCategory: Record<string, number>;
  period?: string;
  previousPeriodExpenses?: number;
  averageExpense?: number;
}

interface BudgetingMetrics {
  totalBudget: number;
  totalSpent: number;
  categoryCount: number;
  overBudgetCount: number;
  underBudgetCount: number;
  totalOverBudget: number;
  totalUnderBudget: number;
  utilizationPercentage: number;
  topCategory?: string;
  topCategoryBudget?: number;
  topCategoryStatus?: 'over' | 'under' | 'on track';
}

interface SalesForecastingMetrics {
  averageRevenue: number;
  growthRate: number;
  totalForecast: number;
  pipelineValue: number;
  wonDealsCount: number;
  wonDealsValue: number;
}

/**
 * Check if an AI answer is generic/unhelpful
 */
export function isGenericAnswer(answer: string): boolean {
  const genericPatterns = [
    /to help with/i,
    /i recommend/i,
    /identify your needs/i,
    /choose the right solution/i,
    /implement systematically/i,
    /monitor and optimize/i,
    /step 1/i,
    /step 2/i,
    /step 3/i,
    /step 4/i,
    /here are some/i,
    /consider the following/i,
    /it's important to/i,
  ];
  
  return genericPatterns.some(pattern => pattern.test(answer));
}

/**
 * Generate inventory summary from built-in templates
 */
export function generateBuiltInInventorySummary(metrics: InventoryMetrics): string {
  const {
    totalProducts,
    totalValue,
    categoryCount,
    lowStockCount,
    outOfStockCount,
    turnoverRate,
    topCategory,
    topCategoryValue,
  } = metrics;

  // Calculate ratios
  const lowStockRatio = totalProducts > 0 ? (lowStockCount / totalProducts) * 100 : 0;
  const outOfStockRatio = totalProducts > 0 ? (outOfStockCount / totalProducts) * 100 : 0;
  const avgValuePerProduct = totalProducts > 0 ? totalValue / totalProducts : 0;

  // Select category based on inventory health
  let category: 'excellent' | 'good' | 'needs_attention' | 'critical';
  
  if (outOfStockRatio === 0 && lowStockRatio < 10 && turnoverRate && turnoverRate > 4) {
    category = 'excellent';
  } else if (outOfStockRatio < 5 && lowStockRatio < 20) {
    category = 'good';
  } else if (outOfStockRatio >= 10 || lowStockRatio >= 30) {
    category = 'critical';
  } else {
    category = 'needs_attention';
  }

  const templates: Record<string, string[]> = {
    excellent: [
      `📦 Excellent Inventory Management!

Your inventory is well-managed with ${totalProducts} products valued at $${totalValue.toLocaleString()}. The inventory is well-distributed across ${categoryCount} categories, and your stock levels are healthy.

With only ${lowStockCount} items running low and ${outOfStockCount === 0 ? 'no items' : `${outOfStockCount} items`} out of stock, you have excellent stock control. ${turnoverRate ? `Your inventory turnover rate of ${turnoverRate.toFixed(2)} indicates efficient inventory management.` : ''}${topCategory ? ` The ${topCategory} category represents your largest inventory segment at $${topCategoryValue?.toLocaleString()}.` : ''}

**Recommendations:**
- Continue monitoring stock levels to maintain this excellent position
- Consider expanding successful categories
- Review fast-moving items for bulk ordering opportunities`,

      `✅ Strong Inventory Health!

Your inventory shows strong management with ${totalProducts} products totaling $${totalValue.toLocaleString()} across ${categoryCount} categories. Stock levels are well-maintained.

Low stock items (${lowStockCount}) and out-of-stock items (${outOfStockCount}) are minimal, indicating effective inventory control. ${turnoverRate ? `The turnover rate of ${turnoverRate.toFixed(2)} shows good inventory velocity.` : ''}${topCategory ? ` Your top category, ${topCategory}, accounts for $${topCategoryValue?.toLocaleString()} in inventory value.` : ''}

**Action Items:**
- Maintain current inventory monitoring practices
- Optimize reorder points for low stock items
- Analyze top-performing categories for growth opportunities`
    ],

    good: [
      `📊 Good Inventory Status

Your inventory consists of ${totalProducts} products with a total value of $${totalValue.toLocaleString()}, organized across ${categoryCount} categories. Overall inventory management is solid.

You have ${lowStockCount} items that need restocking and ${outOfStockCount} items currently out of stock. ${turnoverRate ? `Your inventory turnover rate is ${turnoverRate.toFixed(2)}.` : ''}${topCategory ? ` The ${topCategory} category is your largest with $${topCategoryValue?.toLocaleString()} in value.` : ''}

**Recommendations:**
- Prioritize restocking the ${lowStockCount} low stock items
- Address the ${outOfStockCount} out-of-stock items to avoid lost sales
- Review reorder points to optimize stock levels
- Monitor inventory turnover to ensure efficient use of capital`,

      `💼 Healthy Inventory Operations

Inventory management is functioning well with ${totalProducts} products valued at $${totalValue.toLocaleString()}. Your ${categoryCount} categories provide good product diversity.

Stock status: ${lowStockCount} items are low and ${outOfStockCount} items are out of stock. ${turnoverRate ? `Turnover rate of ${turnoverRate.toFixed(2)} indicates ${turnoverRate > 3 ? 'good' : 'moderate'} inventory movement.` : ''}${topCategory ? ` ${topCategory} leads with $${topCategoryValue?.toLocaleString()} in inventory value.` : ''}

**Focus Areas:**
- Replenish low stock items before they run out
- Restock out-of-stock items to capture sales opportunities
- Analyze category performance for optimization
- Set up automated low stock alerts`
    ],

    needs_attention: [
      `⚠️ Inventory Attention Required

Your inventory has ${totalProducts} products worth $${totalValue.toLocaleString()} across ${categoryCount} categories. However, stock management needs attention.

You have ${lowStockCount} items running low (${lowStockRatio.toFixed(1)}% of inventory) and ${outOfStockCount} items out of stock (${outOfStockRatio.toFixed(1)}%). ${turnoverRate ? `Turnover rate of ${turnoverRate.toFixed(2)} may need improvement.` : ''}${topCategory ? ` ${topCategory} is your top category at $${topCategoryValue?.toLocaleString()}.` : ''}

**Priority Actions:**
- Immediately restock the ${outOfStockCount} out-of-stock items
- Replenish the ${lowStockCount} low stock items to prevent stockouts
- Review and adjust reorder points
- Implement automated stock alerts
- Analyze slow-moving inventory for clearance opportunities`,

      `🔍 Inventory Management Review Needed

Inventory status: ${totalProducts} products valued at $${totalValue.toLocaleString()} in ${categoryCount} categories. Stock level management requires improvement.

Critical issues: ${lowStockCount} low stock items (${lowStockRatio.toFixed(1)}%) and ${outOfStockCount} out-of-stock items (${outOfStockRatio.toFixed(1)}%) need immediate attention. ${turnoverRate ? `Turnover rate of ${turnoverRate.toFixed(2)} suggests ${turnoverRate < 2 ? 'slow' : 'moderate'} inventory movement.` : ''}${topCategory ? ` Top category: ${topCategory} ($${topCategoryValue?.toLocaleString()}).` : ''}

**Urgent Steps:**
- Restock all out-of-stock items immediately
- Address low stock items to prevent further stockouts
- Review inventory management processes
- Set up regular stock level monitoring
- Consider implementing just-in-time ordering for fast movers`
    ],

    critical: [
      `🚨 Critical Inventory Situation

Your inventory of ${totalProducts} products ($${totalValue.toLocaleString()}) across ${categoryCount} categories shows critical stock management issues.

URGENT: ${outOfStockCount} items are out of stock (${outOfStockRatio.toFixed(1)}% of inventory) and ${lowStockCount} items are low (${lowStockRatio.toFixed(1)}%). This level of stockouts can significantly impact sales and customer satisfaction. ${turnoverRate ? `Turnover rate of ${turnoverRate.toFixed(2)} indicates ${turnoverRate < 1.5 ? 'very slow' : 'slow'} inventory movement.` : ''}${topCategory ? ` ${topCategory} category: $${topCategoryValue?.toLocaleString()}.` : ''}

**Emergency Actions:**
- Restock all out-of-stock items immediately - this is critical
- Replenish low stock items before they run out
- Review entire inventory management system
- Implement automated reorder system
- Consider emergency ordering for critical items
- Analyze why stockouts occurred and prevent recurrence
- Review supplier relationships and lead times`,

      `🔴 Inventory Crisis Management

Inventory status is critical: ${totalProducts} products worth $${totalValue.toLocaleString()} in ${categoryCount} categories, but stock management is failing.

CRITICAL: ${outOfStockCount} out-of-stock items (${outOfStockRatio.toFixed(1)}%) and ${lowStockCount} low stock items (${lowStockRatio.toFixed(1)}%) represent a serious inventory crisis. This threatens sales, customer satisfaction, and business operations. ${turnoverRate ? `Turnover rate: ${turnoverRate.toFixed(2)}.` : ''}${topCategory ? ` Top category ${topCategory}: $${topCategoryValue?.toLocaleString()}.` : ''}

**Crisis Response:**
- Make inventory restocking your #1 priority
- Order all out-of-stock items immediately
- Expedite orders for low stock items
- Review and overhaul inventory management processes
- Implement real-time stock monitoring
- Set up automatic reorder triggers
- Consider backup suppliers for critical items
- Review inventory forecasting and planning
- Assign dedicated staff to inventory management`
    ]
  };

  const categoryTemplates = templates[category] || templates.good;
  const selectedTemplate = categoryTemplates[Math.floor(Math.random() * categoryTemplates.length)];
  
  return selectedTemplate;
}

/**
 * Generate CRM summary from built-in templates
 */
export function generateBuiltInCRMSummary(metrics: CRMMetrics): string {
  const {
    totalContacts,
    totalDeals,
    activeDealsCount,
    pipelineValue,
    closedWonCount,
    closedWonValue,
    closedLostCount,
    winRate,
    averageDealValue,
  } = metrics;

  const winRateCategory = winRate >= 50 ? 'excellent' : winRate >= 30 ? 'good' : winRate >= 15 ? 'needs_attention' : 'critical';
  const pipelineHealth = pipelineValue > closedWonValue * 2 ? 'strong' : pipelineValue > closedWonValue ? 'moderate' : 'weak';

  const templates: Record<string, string[]> = {
    excellent: [
      `🎯 Outstanding CRM Performance!

Your CRM shows excellent results with ${totalContacts} contacts and ${totalDeals} total deals. You have ${activeDealsCount} active deals in your pipeline worth $${pipelineValue.toLocaleString()}, indicating strong sales activity.

Your win rate of ${winRate.toFixed(1)}% is excellent, with ${closedWonCount} deals won totaling $${closedWonValue.toLocaleString()}. The average deal value of $${averageDealValue.toLocaleString()} shows healthy deal sizes. You've lost ${closedLostCount} deals, but your strong win rate compensates.

**Recommendations:**
- Continue your successful sales approach
- Focus on maintaining high win rates
- Expand pipeline to leverage strong conversion
- Analyze won deals to replicate success patterns`,

      `🌟 Strong Sales Pipeline!

Excellent CRM metrics: ${totalContacts} contacts, ${totalDeals} deals, and ${activeDealsCount} active opportunities worth $${pipelineValue.toLocaleString()}.

Your ${winRate.toFixed(1)}% win rate is outstanding, resulting in ${closedWonCount} won deals worth $${closedWonValue.toLocaleString()}. Average deal size of $${averageDealValue.toLocaleString()} is healthy. ${closedLostCount} lost deals provide learning opportunities.

**Action Items:**
- Maintain current sales strategies
- Scale successful approaches
- Review lost deals for improvement areas
- Build on strong pipeline foundation`
    ],

    good: [
      `✅ Solid CRM Performance

Your CRM manages ${totalContacts} contacts with ${totalDeals} total deals. You have ${activeDealsCount} active deals in the pipeline valued at $${pipelineValue.toLocaleString()}.

Win rate of ${winRate.toFixed(1)}% is solid, with ${closedWonCount} deals won ($${closedWonValue.toLocaleString()}). Average deal value is $${averageDealValue.toLocaleString()}. You've lost ${closedLostCount} deals, which is manageable.

**Recommendations:**
- Work on improving win rate from ${winRate.toFixed(1)}% to 40%+
- Focus on converting more active deals
- Analyze lost deals to identify patterns
- Strengthen pipeline with qualified leads
- Improve average deal value through upselling`,

      `📊 Good Sales Activity

CRM status: ${totalContacts} contacts, ${totalDeals} deals, ${activeDealsCount} active opportunities worth $${pipelineValue.toLocaleString()}.

Your ${winRate.toFixed(1)}% win rate shows decent performance, with ${closedWonCount} won deals totaling $${closedWonValue.toLocaleString()}. Average deal: $${averageDealValue.toLocaleString()}. Lost deals: ${closedLostCount}.

**Focus Areas:**
- Increase win rate through better qualification
- Improve pipeline conversion rates
- Review lost deals for common issues
- Enhance deal nurturing processes
- Target higher-value opportunities`
    ],

    needs_attention: [
      `⚠️ CRM Improvement Needed

Your CRM tracks ${totalContacts} contacts and ${totalDeals} deals. You have ${activeDealsCount} active deals in pipeline worth $${pipelineValue.toLocaleString()}.

Win rate of ${winRate.toFixed(1)}% needs improvement. You've won ${closedWonCount} deals ($${closedWonValue.toLocaleString()}) but lost ${closedLostCount}, indicating conversion challenges. Average deal value: $${averageDealValue.toLocaleString()}.

**Priority Actions:**
- Focus on improving win rate (target 30%+)
- Better qualify leads before entering pipeline
- Strengthen sales process and follow-up
- Analyze lost deals to identify weaknesses
- Provide sales training on objection handling
- Review and improve pipeline stages`,

      `🔍 Sales Process Review Required

CRM metrics: ${totalContacts} contacts, ${totalDeals} deals, ${activeDealsCount} active opportunities ($${pipelineValue.toLocaleString()}).

Win rate of ${winRate.toFixed(1)}% is below optimal. Won: ${closedWonCount} deals ($${closedWonValue.toLocaleString()}). Lost: ${closedLostCount} deals. Average deal: $${averageDealValue.toLocaleString()}.

**Critical Steps:**
- Implement lead qualification process
- Improve sales training and techniques
- Review and optimize sales pipeline stages
- Analyze why deals are being lost
- Set up regular pipeline reviews
- Focus on high-probability opportunities first`
    ],

    critical: [
      `🚨 Critical CRM Performance Issues

Your CRM has ${totalContacts} contacts and ${totalDeals} deals, with ${activeDealsCount} active deals worth $${pipelineValue.toLocaleString()}.

CRITICAL: Win rate of ${winRate.toFixed(1)}% is very low. Only ${closedWonCount} deals won ($${closedWonValue.toLocaleString()}) vs ${closedLostCount} lost. Average deal: $${averageDealValue.toLocaleString()}. This indicates serious sales process problems.

**Emergency Actions:**
- Overhaul sales process immediately
- Implement strict lead qualification
- Provide comprehensive sales training
- Review every lost deal in detail
- Focus on improving conversion at each stage
- Consider sales coaching or consulting
- Set up daily pipeline reviews
- Prioritize high-probability deals only`,

      `🔴 Sales Process Crisis

CRM status: ${totalContacts} contacts, ${totalDeals} deals, ${activeDealsCount} active ($${pipelineValue.toLocaleString()}).

URGENT: ${winRate.toFixed(1)}% win rate is critically low. Won: ${closedWonCount} ($${closedWonValue.toLocaleString()}). Lost: ${closedLostCount}. Average: $${averageDealValue.toLocaleString()}. This threatens business sustainability.

**Crisis Response:**
- Make sales process improvement #1 priority
- Stop pursuing low-probability deals
- Implement rigorous lead qualification
- Provide immediate sales training
- Review and fix each pipeline stage
- Analyze all lost deals for patterns
- Consider hiring sales consultant
- Set up daily sales team meetings
- Focus only on qualified, high-probability opportunities`
    ]
  };

  const categoryTemplates = templates[winRateCategory] || templates.good;
  const selectedTemplate = categoryTemplates[Math.floor(Math.random() * categoryTemplates.length)];
  
  return selectedTemplate;
}

/**
 * Generate expense summary from built-in templates
 */
export function generateBuiltInExpenseSummary(metrics: ExpenseMetrics): string {
  const {
    totalExpenses,
    expenseCount,
    expensesByCategory,
    period = 'month',
    previousPeriodExpenses,
    averageExpense,
  } = metrics;

  const expenseChange = previousPeriodExpenses 
    ? ((totalExpenses - previousPeriodExpenses) / previousPeriodExpenses) * 100 
    : 0;
  
  const topCategories = Object.entries(expensesByCategory)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3);

  const category = expenseChange > 20 ? 'increasing' : expenseChange < -10 ? 'decreasing' : 'stable';

  const templates: Record<string, string[]> = {
    increasing: [
      `📈 Expense Analysis - Increasing Trend

Your ${period} expenses total $${totalExpenses.toLocaleString()} across ${expenseCount} transactions. Expenses have increased by ${expenseChange.toFixed(1)}%${previousPeriodExpenses ? ` from $${previousPeriodExpenses.toLocaleString()}` : ''}, which requires attention.

${topCategories.length > 0 ? `Top expense categories: ${topCategories.map(([cat, amt]) => `${cat} ($${amt.toLocaleString()})`).join(', ')}.` : ''}${averageExpense ? ` Average expense: $${averageExpense.toLocaleString()}.` : ''}

**Recommendations:**
- Review expense increases to identify causes
- Analyze top categories for cost optimization
- Set expense budgets for high-spending categories
- Implement expense approval processes
- Look for opportunities to reduce costs`,

      `💰 Expense Review - Growth Detected

Total ${period} expenses: $${totalExpenses.toLocaleString()} (${expenseCount} transactions). Expenses are up ${expenseChange.toFixed(1)}%${previousPeriodExpenses ? ` from previous period's $${previousPeriodExpenses.toLocaleString()}` : ''}.

${topCategories.length > 0 ? `Largest categories: ${topCategories.map(([cat, amt]) => `${cat}: $${amt.toLocaleString()}`).join(', ')}.` : ''}${averageExpense ? ` Average: $${averageExpense.toLocaleString()} per transaction.` : ''}

**Action Items:**
- Investigate reasons for expense growth
- Review and optimize top spending categories
- Establish spending limits where appropriate
- Monitor expense trends closely
- Identify non-essential expenses for reduction`
    ],

    decreasing: [
      `📉 Expense Analysis - Cost Reduction Success

Your ${period} expenses are $${totalExpenses.toLocaleString()} across ${expenseCount} transactions. Great news: expenses decreased by ${Math.abs(expenseChange).toFixed(1)}%${previousPeriodExpenses ? ` from $${previousPeriodExpenses.toLocaleString()}` : ''}, showing effective cost management.

${topCategories.length > 0 ? `Main categories: ${topCategories.map(([cat, amt]) => `${cat} ($${amt.toLocaleString()})`).join(', ')}.` : ''}${averageExpense ? ` Average expense: $${averageExpense.toLocaleString()}.` : ''}

**Recommendations:**
- Continue cost optimization efforts
- Maintain expense monitoring
- Identify what drove the reduction to replicate
- Review if further reductions are possible
- Ensure cost cuts don't impact operations`,

      `✅ Positive Expense Trend

${period.charAt(0).toUpperCase() + period.slice(1)} expenses: $${totalExpenses.toLocaleString()} (${expenseCount} transactions). Expenses reduced by ${Math.abs(expenseChange).toFixed(1)}%${previousPeriodExpenses ? ` from $${previousPeriodExpenses.toLocaleString()}` : ''} - excellent cost control!

${topCategories.length > 0 ? `Top categories: ${topCategories.map(([cat, amt]) => `${cat}: $${amt.toLocaleString()}`).join(', ')}.` : ''}${averageExpense ? ` Average: $${averageExpense.toLocaleString()}.` : ''}

**Next Steps:**
- Maintain current cost management practices
- Continue monitoring expense trends
- Document successful cost reduction strategies
- Look for additional optimization opportunities`
    ],

    stable: [
      `📊 Stable Expense Management

Your ${period} expenses total $${totalExpenses.toLocaleString()} across ${expenseCount} transactions. Expenses are ${expenseChange === 0 ? 'stable' : expenseChange > 0 ? `up ${expenseChange.toFixed(1)}%` : `down ${Math.abs(expenseChange).toFixed(1)}%`}${previousPeriodExpenses ? ` compared to $${previousPeriodExpenses.toLocaleString()}` : ''}, showing consistent spending patterns.

${topCategories.length > 0 ? `Primary expense categories: ${topCategories.map(([cat, amt]) => `${cat} ($${amt.toLocaleString()})`).join(', ')}.` : ''}${averageExpense ? ` Average expense: $${averageExpense.toLocaleString()}.` : ''}

**Recommendations:**
- Continue monitoring expenses
- Look for optimization opportunities in top categories
- Set budgets to maintain control
- Review expenses for potential savings
- Ensure spending aligns with business goals`,

      `💼 Consistent Expense Patterns

${period.charAt(0).toUpperCase() + period.slice(1)} expenses: $${totalExpenses.toLocaleString()} (${expenseCount} transactions). Spending is ${expenseChange === 0 ? 'stable' : expenseChange > 0 ? `increasing by ${expenseChange.toFixed(1)}%` : `decreasing by ${Math.abs(expenseChange).toFixed(1)}%`}${previousPeriodExpenses ? ` from $${previousPeriodExpenses.toLocaleString()}` : ''}.

${topCategories.length > 0 ? `Key categories: ${topCategories.map(([cat, amt]) => `${cat}: $${amt.toLocaleString()}`).join(', ')}.` : ''}${averageExpense ? ` Average: $${averageExpense.toLocaleString()} per transaction.` : ''}

**Focus Areas:**
- Maintain expense visibility
- Optimize spending in largest categories
- Review expense approval processes
- Identify opportunities for cost efficiency
- Align expenses with strategic priorities`
    ]
  };

  const categoryTemplates = templates[category] || templates.stable;
  const selectedTemplate = categoryTemplates[Math.floor(Math.random() * categoryTemplates.length)];
  
  return selectedTemplate;
}

/**
 * Generate budgeting summary from built-in templates
 */
export function generateBuiltInBudgetingSummary(metrics: BudgetingMetrics): string {
  const {
    totalBudget,
    totalSpent,
    categoryCount,
    overBudgetCount,
    underBudgetCount,
    totalOverBudget,
    totalUnderBudget,
    utilizationPercentage,
    topCategory,
    topCategoryStatus,
  } = metrics;

  const category = utilizationPercentage > 100 ? 'over_budget' : utilizationPercentage > 90 ? 'near_limit' : utilizationPercentage < 70 ? 'under_budget' : 'on_track';

  const templates: Record<string, string[]> = {
    on_track: [
      `✅ Budget On Track

Your budget performance is healthy with $${totalSpent.toLocaleString()} spent out of $${totalBudget.toLocaleString()} budget (${utilizationPercentage.toFixed(1)}% utilization) across ${categoryCount} categories.

You have ${overBudgetCount} categories over budget by $${totalOverBudget.toLocaleString()} and ${underBudgetCount} categories under budget with $${totalUnderBudget.toLocaleString()} in savings.${topCategory ? ` Your top category, ${topCategory}, is ${topCategoryStatus === 'over' ? 'over budget' : topCategoryStatus === 'under' ? 'under budget' : 'on track'}.` : ''}

**Recommendations:**
- Continue monitoring budget performance
- Address over-budget categories
- Leverage under-budget savings
- Maintain current spending discipline`,

      `📊 Budget Performance Good

Budget status: $${totalSpent.toLocaleString()} spent of $${totalBudget.toLocaleString()} (${utilizationPercentage.toFixed(1)}%). ${categoryCount} categories tracked.

Over budget: ${overBudgetCount} categories ($${totalOverBudget.toLocaleString()}). Under budget: ${underBudgetCount} categories ($${totalUnderBudget.toLocaleString()} savings).${topCategory ? ` ${topCategory} category: ${topCategoryStatus}.` : ''}

**Action Items:**
- Review over-budget categories for adjustments
- Consider reallocating under-budget funds
- Maintain budget discipline
- Monitor trends for future planning`
    ],

    near_limit: [
      `⚠️ Budget Near Limit

You've spent $${totalSpent.toLocaleString()} of your $${totalBudget.toLocaleString()} budget (${utilizationPercentage.toFixed(1)}%), approaching your limit across ${categoryCount} categories.

${overBudgetCount} categories are over budget by $${totalOverBudget.toLocaleString()}, while ${underBudgetCount} are under with $${totalUnderBudget.toLocaleString()} savings.${topCategory ? ` ${topCategory}: ${topCategoryStatus}.` : ''}

**Priority Actions:**
- Closely monitor remaining budget
- Control spending in over-budget categories
- Consider reallocating from under-budget areas
- Review all upcoming expenses
- Implement spending freezes if needed`,

      `🔍 Budget Monitoring Required

Budget utilization at ${utilizationPercentage.toFixed(1)}%: $${totalSpent.toLocaleString()} of $${totalBudget.toLocaleString()} spent. ${categoryCount} categories.

Over budget: ${overBudgetCount} ($${totalOverBudget.toLocaleString()}). Under budget: ${underBudgetCount} ($${totalUnderBudget.toLocaleString()}).${topCategory ? ` Top category ${topCategory}: ${topCategoryStatus}.` : ''}

**Urgent Steps:**
- Tighten spending controls immediately
- Review all category budgets
- Reallocate funds from under-budget to over-budget
- Approve only essential expenses
- Plan for potential budget overrun`
    ],

    over_budget: [
      `🚨 Budget Exceeded

CRITICAL: You've exceeded your budget, spending $${totalSpent.toLocaleString()} against $${totalBudget.toLocaleString()} budget (${utilizationPercentage.toFixed(1)}% utilization). ${categoryCount} categories tracked.

${overBudgetCount} categories are over budget by $${totalOverBudget.toLocaleString()}. ${underBudgetCount} categories are under with $${totalUnderBudget.toLocaleString()} savings.${topCategory ? ` ${topCategory}: ${topCategoryStatus}.` : ''}

**Emergency Actions:**
- Freeze all non-essential spending immediately
- Review and cut expenses in over-budget categories
- Reallocate from under-budget categories
- Review budget accuracy for next period
- Implement strict approval process for all expenses`,

      `🔴 Budget Crisis

URGENT: Budget exceeded by ${(totalSpent - totalBudget).toLocaleString()}. Spent: $${totalSpent.toLocaleString()} of $${totalBudget.toLocaleString()} (${utilizationPercentage.toFixed(1)}%). ${categoryCount} categories.

Over budget: ${overBudgetCount} ($${totalOverBudget.toLocaleString()}). Under budget: ${underBudgetCount} ($${totalUnderBudget.toLocaleString()}).${topCategory ? ` ${topCategory}: ${topCategoryStatus}.` : ''}

**Crisis Response:**
- Stop all discretionary spending
- Review every expense for necessity
- Cut costs in over-budget categories
- Transfer funds from under-budget areas
- Require approval for all new expenses
- Review budget planning process
- Consider emergency budget adjustment`
    ],

    under_budget: [
      `💰 Budget Underutilized

You've spent $${totalSpent.toLocaleString()} of your $${totalBudget.toLocaleString()} budget (${utilizationPercentage.toFixed(1)}% utilization), leaving room for strategic investments across ${categoryCount} categories.

${overBudgetCount} categories are over budget by $${totalOverBudget.toLocaleString()}, while ${underBudgetCount} are under with $${totalUnderBudget.toLocaleString()} in savings.${topCategory ? ` ${topCategory}: ${topCategoryStatus}.` : ''}

**Recommendations:**
- Consider strategic investments with remaining budget
- Address over-budget categories
- Review if budget allocations are accurate
- Plan for next period budget adjustments
- Leverage savings for growth opportunities`,

      `📉 Budget Underutilization

Budget status: $${totalSpent.toLocaleString()} spent of $${totalBudget.toLocaleString()} (${utilizationPercentage.toFixed(1)}%). ${categoryCount} categories.

Over: ${overBudgetCount} ($${totalOverBudget.toLocaleString()}). Under: ${underBudgetCount} ($${totalUnderBudget.toLocaleString()} savings).${topCategory ? ` ${topCategory}: ${topCategoryStatus}.` : ''}

**Opportunities:**
- Use remaining budget for strategic initiatives
- Rebalance category allocations
- Address over-budget areas
- Plan budget adjustments for accuracy
- Invest savings in growth areas`
    ]
  };

  const categoryTemplates = templates[category] || templates.on_track;
  const selectedTemplate = categoryTemplates[Math.floor(Math.random() * categoryTemplates.length)];
  
  return selectedTemplate;
}

/**
 * Generate sales forecasting summary from built-in templates
 */
export function generateBuiltInSalesForecastingSummary(metrics: SalesForecastingMetrics): string {
  const {
    averageRevenue,
    growthRate,
    totalForecast,
    pipelineValue,
    wonDealsCount,
    wonDealsValue,
  } = metrics;

  const category = growthRate >= 20 ? 'strong_growth' : growthRate >= 5 ? 'moderate_growth' : growthRate > 0 ? 'slow_growth' : 'declining';

  const templates: Record<string, string[]> = {
    strong_growth: [
      `🚀 Strong Sales Growth Forecast!

Your sales forecast shows excellent momentum with average monthly revenue of $${averageRevenue.toLocaleString()} and a ${growthRate >= 0 ? '+' : ''}${growthRate.toFixed(1)}% growth rate. Forecasted revenue for the next period is $${totalForecast.toLocaleString()}.

Your sales pipeline contains $${pipelineValue.toLocaleString()} in potential deals, and you've already won ${wonDealsCount} deals worth $${wonDealsValue.toLocaleString()}. This strong pipeline supports continued growth.

**Recommendations:**
- Maintain growth momentum
- Focus on converting pipeline opportunities
- Scale successful sales strategies
- Invest in sales team expansion
- Leverage strong position for market expansion`,

      `📈 Excellent Sales Trajectory

Sales forecast indicates strong growth: $${averageRevenue.toLocaleString()} average revenue with ${growthRate >= 0 ? '+' : ''}${growthRate.toFixed(1)}% growth. Next period forecast: $${totalForecast.toLocaleString()}.

Pipeline value: $${pipelineValue.toLocaleString()}. Won deals: ${wonDealsCount} ($${wonDealsValue.toLocaleString()}). This positions you well for continued success.

**Action Items:**
- Capitalize on growth trends
- Accelerate pipeline conversion
- Replicate winning sales approaches
- Plan for scaling operations
- Monitor market opportunities`
    ],

    moderate_growth: [
      `✅ Positive Sales Forecast

Your sales forecast shows steady growth with $${averageRevenue.toLocaleString()} average monthly revenue and ${growthRate >= 0 ? '+' : ''}${growthRate.toFixed(1)}% growth rate. Forecasted revenue: $${totalForecast.toLocaleString()}.

Pipeline contains $${pipelineValue.toLocaleString()} in opportunities. You've won ${wonDealsCount} deals totaling $${wonDealsValue.toLocaleString()}, showing solid sales activity.

**Recommendations:**
- Build on current growth momentum
- Focus on improving growth rate
- Strengthen pipeline development
- Enhance sales conversion processes
- Identify opportunities to accelerate growth`,

      `📊 Steady Sales Growth

Forecast: $${averageRevenue.toLocaleString()} avg revenue, ${growthRate >= 0 ? '+' : ''}${growthRate.toFixed(1)}% growth. Next period: $${totalForecast.toLocaleString()}.

Pipeline: $${pipelineValue.toLocaleString()}. Won: ${wonDealsCount} deals ($${wonDealsValue.toLocaleString()}). Growth is positive but can be accelerated.

**Focus Areas:**
- Maintain growth trajectory
- Improve conversion rates
- Expand pipeline opportunities
- Optimize sales processes
- Target higher growth rates`
    ],

    slow_growth: [
      `⚠️ Slow Sales Growth

Sales forecast shows $${averageRevenue.toLocaleString()} average revenue with ${growthRate >= 0 ? '+' : ''}${growthRate.toFixed(1)}% growth rate. Forecast: $${totalForecast.toLocaleString()}.

Pipeline value: $${pipelineValue.toLocaleString()}. Won deals: ${wonDealsCount} ($${wonDealsValue.toLocaleString()}). Growth is positive but needs acceleration.

**Priority Actions:**
- Focus on increasing growth rate
- Strengthen pipeline development
- Improve sales conversion
- Review and optimize sales strategies
- Identify barriers to faster growth
- Consider sales training or process improvements`,

      `🔍 Sales Growth Needs Attention

Forecast: $${averageRevenue.toLocaleString()} avg, ${growthRate >= 0 ? '+' : ''}${growthRate.toFixed(1)}% growth. Next period: $${totalForecast.toLocaleString()}.

Pipeline: $${pipelineValue.toLocaleString()}. Won: ${wonDealsCount} ($${wonDealsValue.toLocaleString()}). Growth is slow and requires focus.

**Critical Steps:**
- Develop strategies to accelerate growth
- Expand pipeline significantly
- Improve win rates
- Review sales process effectiveness
- Set aggressive growth targets
- Invest in sales development`
    ],

    declining: [
      `🚨 Declining Sales Forecast

URGENT: Sales forecast shows $${averageRevenue.toLocaleString()} average revenue with ${growthRate >= 0 ? '+' : ''}${growthRate.toFixed(1)}% growth (declining trend). Forecast: $${totalForecast.toLocaleString()}.

Pipeline: $${pipelineValue.toLocaleString()}. Won: ${wonDealsCount} ($${wonDealsValue.toLocaleString()}). Declining growth threatens business sustainability.

**Emergency Actions:**
- Immediately address declining sales
- Aggressively build pipeline
- Review and overhaul sales strategies
- Provide urgent sales training
- Analyze market conditions
- Consider pricing or product adjustments
- Focus on customer retention
- Develop new sales channels`,

      `🔴 Sales Decline Crisis

CRITICAL: Forecast shows declining sales: $${averageRevenue.toLocaleString()} avg, ${growthRate >= 0 ? '+' : ''}${growthRate.toFixed(1)}% growth. Forecast: $${totalForecast.toLocaleString()}.

Pipeline: $${pipelineValue.toLocaleString()}. Won: ${wonDealsCount} ($${wonDealsValue.toLocaleString()}). This decline requires immediate action.

**Crisis Response:**
- Make sales recovery #1 priority
- Implement emergency sales initiatives
- Review all sales processes
- Provide comprehensive sales training
- Analyze competitive landscape
- Consider strategic pivots
- Focus on high-probability opportunities
- Engage sales consultant if needed`
    ]
  };

  const categoryTemplates = templates[category] || templates.moderate_growth;
  const selectedTemplate = categoryTemplates[Math.floor(Math.random() * categoryTemplates.length)];
  
  return selectedTemplate;
}

