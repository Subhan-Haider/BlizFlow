# Desktop analytics

Dashboard and Reports have independent chart layouts per business on this device. Use Analytics from a business page to bring its dataset to the front of Reports. Use + Chart, drag the grip to reorder, or use the chart menu to move, resize, choose colors, inspect data, open another workspace window, print, or export. Expand fills the workspace. Escape returns to the grid. Save layout stores widget choices, size, order, primary colors, grouping and hidden series. Reset layout restores the defaults. Date filters are session preferences.

Use the legend to hide series. On Cartesian charts hold Ctrl while scrolling to zoom and drag to pan. Select a mark for related records. View data provides a keyboard-accessible table with the same record details. Use the first series selector for single-series visualizations. Choosing progress or gauge selects invoice counts, histogram selects invoice amount distribution and calendar uses a daily time series. Use a range of up to one year for calendars. Use the table for more than 3,000 groups and narrow the dates for plotting.

## Data definitions

- Data comes from the active desktop business. Local saves update charts. Changes from other windows refresh open dashboards when no dialog is open. The existing authorized manual sync covers eligible invoice summaries and contacts only. No chart data is sent to an external analytics service.
- Invoice dates are issue dates with the current payment state. Paid less expenses is a simple operating measure, not audited profit. Outstanding invoices do not count as paid. Active clients are distinct invoiced client names per period, excluding walk-ins.
- The Reports table may show several currencies. The chart heading identifies the one currency plotted. Select a currency to change it. No exchange rates are assumed.
- Compare uses the immediately preceding equal number of days. Previous data aligns by day offset. Single-series views show only the chosen series. Current inventory, CRM, orders, quotes, projects and tasks are snapshots. Projects and tasks are independent of currency.
- POS cash uses recorded sale identifiers. Other invoice payment methods are unknown. Product units use recorded stock movements. Older sales without identifiers or SKU movements cannot be classified reliably.
- Exports contain the visible chart. Review the output before sharing business data.

## Design and engineering sources

[Power BI interactions](https://learn.microsoft.com/en-us/power-bi/explore-reports/end-user-interactions) and [Tableau filter actions](https://help.tableau.com/current/pro/desktop/en-gb/actions_filter.htm) informed selection and detail views. [Excel chart types](https://support.microsoft.com/en-us/excel/available-chart-types-in-office) informed financial combinations. [QuickBooks dashboard discussion](https://quickbooks.intuit.com/community/reports-and-accounting-5/how-do-i-customize-the-dashboard-and-its-widgets-in-quickbooks-online-34251) informed widget customization.

[Apache ECharts](https://echarts.apache.org/handbook/en/best-practices/canvas-vs-svg/) provides SVG rendering, interaction events and specialized series within the existing DOM renderer. [Chart.js](https://www.chartjs.org/docs/) targets canvas, [Recharts](https://github.com/recharts/recharts) uses React, and [D3](https://github.com/d3/d3) supplies lower-level visualization primitives. ECharts is bundled locally, lazy loaded, and distributed with license notices.

Run npm test for aggregation tests. In PowerShell set $env:CHART_MATRIX='1' and run npm run test:charts for all chart formats and the Electron smoke suite. The print test intercepts the driver call and verifies cancellation. Physical printers still require manual verification.
