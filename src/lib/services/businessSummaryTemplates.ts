/**
 * Built-in Business Summary Templates
 * Used as final fallback when all AI services (including Local AI) fail
 */

import type { BusinessMetrics } from './ai-insights';

/**
 * Generate business summary from built-in templates based on metrics
 */
export function generateBuiltInBusinessSummary(metrics: BusinessMetrics): string {
  const {
    totalRevenue,
    activeClients,
    outstandingInvoices,
    overdueAmount,
    overdueCount,
    revenueChange,
  } = metrics;

  // Calculate ratios for template selection
  const outstandingRatio = totalRevenue > 0 ? (outstandingInvoices / totalRevenue) * 100 : 0;
  const overdueRatio = totalRevenue > 0 ? (overdueAmount / totalRevenue) * 100 : 0;
  const avgRevenuePerClient = activeClients > 0 ? totalRevenue / activeClients : 0;

  // Select template category based on business health
  let category: 'excellent' | 'good' | 'growing' | 'needs_attention' | 'critical';
  
  if (revenueChange >= 15 && overdueRatio < 5 && outstandingRatio < 20) {
    category = 'excellent';
  } else if (revenueChange >= 5 && overdueRatio < 10 && outstandingRatio < 30) {
    category = 'good';
  } else if (revenueChange > 0 && overdueRatio < 15) {
    category = 'growing';
  } else if (overdueRatio >= 15 || outstandingRatio >= 40) {
    category = 'critical';
  } else {
    category = 'needs_attention';
  }

  // Template variations for each category
  const templates: Record<string, string[]> = {
    excellent: [
      `🎉 Outstanding Performance!

Your business is thriving with exceptional financial health. You've generated $${totalRevenue.toLocaleString()} in total revenue with ${activeClients} active clients, demonstrating strong market presence and customer loyalty.

With only $${outstandingInvoices.toLocaleString()} in outstanding invoices (${outstandingRatio.toFixed(1)}% of revenue) and $${overdueAmount.toLocaleString()} overdue (${overdueRatio.toFixed(1)}%), your cash flow management is excellent. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue growth shows strong momentum.

**Recommendations:**
- Continue your excellent collection practices
- Consider expanding your client base to leverage this strong position
- Invest in growth opportunities while maintaining financial discipline`,

      `🌟 Exceptional Business Health!

Congratulations! Your business performance is outstanding. With $${totalRevenue.toLocaleString()} in revenue across ${activeClients} clients, you've built a solid and profitable operation.

Your receivables management is exemplary - only $${outstandingInvoices.toLocaleString()} outstanding and $${overdueAmount.toLocaleString()} overdue. This strong cash flow position, combined with ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue growth, positions you well for continued success.

**Action Items:**
- Maintain your current collection efficiency
- Explore opportunities to scale operations
- Consider strategic investments to accelerate growth`,

      `✨ Strong Financial Position!

Your business demonstrates excellent financial management. Revenue of $${totalRevenue.toLocaleString()} with ${activeClients} active clients shows healthy operations, and your low outstanding receivables ($${outstandingInvoices.toLocaleString()}) indicate effective cash flow management.

The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue increase reflects positive growth trends. With minimal overdue amounts ($${overdueAmount.toLocaleString()}), you have strong working capital to support business expansion.

**Next Steps:**
- Leverage your strong financial position for growth
- Maintain current collection practices
- Consider diversifying revenue streams`
    ],

    good: [
      `✅ Solid Business Performance!

Your business is performing well with $${totalRevenue.toLocaleString()} in total revenue and ${activeClients} active clients. This demonstrates a stable customer base and consistent operations.

You have $${outstandingInvoices.toLocaleString()} in outstanding invoices and $${overdueAmount.toLocaleString()} in overdue payments. While manageable, focusing on timely collections will improve cash flow. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue change shows ${revenueChange >= 0 ? 'positive' : 'some'} growth momentum.

**Recommendations:**
- Implement automated payment reminders for outstanding invoices
- Follow up on the ${overdueCount} overdue invoices to accelerate collections
- Continue building on your current growth trajectory`,

      `📊 Healthy Business Operations!

Good news! Your business shows healthy financial metrics. With $${totalRevenue.toLocaleString()} in revenue across ${activeClients} clients, you've established a solid foundation.

Managing $${outstandingInvoices.toLocaleString()} in outstanding receivables requires attention, especially the $${overdueAmount.toLocaleString()} that's overdue. Your ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue trend indicates ${revenueChange >= 0 ? 'growth' : 'stability'}.

**Action Items:**
- Prioritize collection of overdue invoices
- Set up payment reminders for clients with outstanding balances
- Monitor cash flow to ensure continued operations`,

      `💼 Steady Business Growth!

Your business maintains steady performance with $${totalRevenue.toLocaleString()} in revenue and ${activeClients} active clients. This shows consistent operations and customer retention.

There are $${outstandingInvoices.toLocaleString()} in outstanding invoices, including $${overdueAmount.toLocaleString()} overdue. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue change suggests ${revenueChange >= 0 ? 'positive momentum' : 'stability'}.

**Focus Areas:**
- Improve collection processes for outstanding invoices
- Address overdue payments promptly
- Build on current performance to drive growth`
    ],

    growing: [
      `📈 Positive Growth Trajectory!

Your business is on an upward path! With $${totalRevenue.toLocaleString()} in revenue and ${activeClients} clients, you're building momentum. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue growth is encouraging.

However, managing $${outstandingInvoices.toLocaleString()} in outstanding invoices needs attention. The $${overdueAmount.toLocaleString()} in overdue payments should be prioritized to maintain healthy cash flow as you grow.

**Recommendations:**
- Implement systematic follow-ups for outstanding invoices
- Focus on collecting overdue amounts to support growth
- Consider offering payment plans for larger outstanding balances
- Maintain growth while establishing strong collection practices`,

      `🚀 Building Business Momentum!

Great progress! Your business shows positive growth with $${totalRevenue.toLocaleString()} in revenue across ${activeClients} clients. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue increase indicates strong development.

To support this growth, address the $${outstandingInvoices.toLocaleString()} in outstanding invoices. The $${overdueAmount.toLocaleString()} overdue requires immediate attention to ensure cash flow keeps pace with expansion.

**Action Plan:**
- Create a structured collection process
- Follow up on all overdue invoices
- Set clear payment terms for new clients
- Monitor receivables closely during growth phase`,

      `🌱 Growing Business Operations!

Your business is expanding with $${totalRevenue.toLocaleString()} in revenue and ${activeClients} clients. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue growth shows promising development.

Managing receivables is crucial during growth. You have $${outstandingInvoices.toLocaleString()} outstanding, with $${overdueAmount.toLocaleString()} overdue. Establishing strong collection practices now will support sustainable growth.

**Key Actions:**
- Prioritize overdue invoice collection
- Automate payment reminders
- Review payment terms for new clients
- Track receivables aging regularly`
    ],

    needs_attention: [
      `⚠️ Business Performance Review Needed

Your business has generated $${totalRevenue.toLocaleString()} in revenue with ${activeClients} active clients. While operations continue, there are areas requiring attention.

You have $${outstandingInvoices.toLocaleString()} in outstanding invoices, with $${overdueAmount.toLocaleString()} overdue. This represents ${overdueRatio.toFixed(1)}% of your revenue, which impacts cash flow. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue change needs monitoring.

**Priority Actions:**
- Immediately follow up on all overdue invoices
- Implement stricter payment terms for new clients
- Consider offering early payment discounts
- Review client credit terms
- Set up automated collection reminders`,

      `🔍 Cash Flow Management Required

Business operations show $${totalRevenue.toLocaleString()} in revenue across ${activeClients} clients. However, cash flow management needs improvement.

With $${outstandingInvoices.toLocaleString()} outstanding and $${overdueAmount.toLocaleString()} overdue (${overdueRatio.toFixed(1)}% of revenue), collections require immediate focus. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue trend should be monitored.

**Critical Steps:**
- Contact all clients with overdue invoices today
- Establish payment plans for large outstanding balances
- Review and tighten credit policies
- Consider invoice factoring for immediate cash needs
- Implement weekly receivables review process`,

      `📋 Financial Management Focus

Your business operates with $${totalRevenue.toLocaleString()} in revenue and ${activeClients} clients. Financial management improvements are needed to optimize operations.

Outstanding receivables of $${outstandingInvoices.toLocaleString()}, including $${overdueAmount.toLocaleString()} overdue, need systematic attention. This affects working capital and business flexibility. Revenue change of ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% requires strategic planning.

**Improvement Plan:**
- Develop a structured collection workflow
- Assign dedicated time weekly for receivables management
- Offer payment incentives for early settlement
- Review client payment history before extending credit
- Consider professional collection services for long-overdue accounts`
    ],

    critical: [
      `🚨 Urgent Cash Flow Action Required

Your business has $${totalRevenue.toLocaleString()} in revenue with ${activeClients} clients, but cash flow management requires immediate attention.

Critical situation: $${outstandingInvoices.toLocaleString()} in outstanding invoices, with $${overdueAmount.toLocaleString()} overdue (${overdueRatio.toFixed(1)}% of revenue). This significantly impacts business operations. Revenue change of ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% must be addressed alongside collections.

**Immediate Actions:**
- Contact all overdue clients immediately via phone
- Send formal payment demand letters
- Consider legal action for severely overdue accounts
- Implement strict payment terms: require deposits or prepayment
- Review all client credit limits and terms
- Consider invoice financing to improve immediate cash flow
- Hold new sales until collections improve`,

      `⚠️ Critical Financial Situation

Business revenue of $${totalRevenue.toLocaleString()} across ${activeClients} clients shows activity, but receivables management is critical.

URGENT: $${outstandingInvoices.toLocaleString()} outstanding with $${overdueAmount.toLocaleString()} overdue represents ${overdueRatio.toFixed(1)}% of revenue - this threatens business sustainability. The ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% revenue change must be addressed.

**Emergency Measures:**
- Prioritize collection as top business activity
- Implement daily follow-ups on overdue accounts
- Require payment before new work/services
- Consider stopping services to non-paying clients
- Explore invoice factoring or business loans
- Review all client relationships and payment terms
- Seek professional financial advice`,

      `🔴 Cash Flow Crisis Management

Your business shows $${totalRevenue.toLocaleString()} in revenue with ${activeClients} clients, but cash flow requires emergency attention.

CRITICAL: $${outstandingInvoices.toLocaleString()} in receivables with $${overdueAmount.toLocaleString()} overdue (${overdueRatio.toFixed(1)}% of revenue) creates serious cash flow constraints. Revenue trend of ${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}% cannot offset collection issues.

**Crisis Response:**
- Make collections your #1 priority immediately
- Assign dedicated staff to collections full-time
- Implement payment-on-delivery for all new work
- Suspend services to clients with overdue balances
- Consider professional collection agency for accounts 60+ days overdue
- Review business model and payment terms
- Explore emergency financing options
- Consult with financial advisor immediately`
    ]
  };

  // Get templates for selected category
  const categoryTemplates = templates[category] || templates.good;
  
  // Select a random template from the category
  const selectedTemplate = categoryTemplates[Math.floor(Math.random() * categoryTemplates.length)];
  
  return selectedTemplate;
}

