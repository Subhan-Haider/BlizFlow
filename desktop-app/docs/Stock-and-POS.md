# Inventory and cash checkout

Select a product explicitly to move stock. A typed description is a custom item. Existing records are never matched by title. Each workspace tracks its own products and quantities locally.

| Event | Stock effect |
| --- | --- |
| Invoice draft, quote, CRM deal or held sale | None |
| Issue an invoice or convert a linked quote | Deduct linked quantities |
| Mark paid or unpaid | None |
| Ship or complete a linked order | Deduct once |
| Invoice order on a fulfilled order | Link the invoice without a second deduction |
| Reopen or cancel a fulfilled order before invoicing | Return units |
| Save a linked purchase expense | Receive the selected quantity at the entered total cost |
| Correct or delete a purchase | Apply the difference if enough units remain |
| Complete a cash sale | Deduct and record the paid invoice together |

Use **Invoice order** on a fulfilled order. Creating a separate invoice with a product selected records another sale. After invoicing, an order stays fulfilled. This version does not process refunds or credit notes. Use Inventory history to review stock movements. Manual adjustments affect quantity only.

## Counter workflow

1. In Inventory, set an SKU, currency, selling price, stock, alert threshold and optional supplier.
2. In Point of Sale, search for a product or enter an exact SKU followed by Enter. A keyboard-mode scanner can enter the same input. A cart supports up to 20 distinct products in one currency.
3. Hold sale saves a named cart on this device. Resume uses current prices and checks available units. Close held cart leaves its last saved contents available. Unsaved carts are temporary.
4. Select Record cash only after receiving payment. Leave the cash field blank for exact cash or enter the tendered amount. Check the change before confirming. The Print receipt action opens the invoice-style print preview including cash and change.
5. Find sold quantities under Reports and review low stock under Notifications.

Quotes, orders, deals and purchase expenses currently support one linked product per record. Invoices and POS support multiple products. Stock, suppliers and held carts stay local. Eligible invoice summary sync follows the existing account and consent rules. Inventory changes require a current workspace revision.

## Research

- [Shopify cash payments](https://help.shopify.com/en/manual/sell-in-person/shopify-pos/payment-management/cash-payments) informed tender and change.
- [Square open tickets](https://squareup.com/help/us/en/article/5337-use-open-tickets-with-square) informed the saved-cart workflow.
- [Odoo barcode scanning](https://www.odoo.com/documentation/master/applications/sales/point_of_sale/shop/barcode.html) informed exact scan entry.
- [Odoo delivery and invoicing](https://www.odoo.com/documentation/19.0/applications/sales/sales/invoicing/invoicing_policy.html) informed the separate fulfillment and payment states.
