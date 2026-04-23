'use client';

import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Clock, Eye, Share2, ThumbsUp, BookOpen } from 'lucide-react';
import Link from 'next/link';

// Article database - In a real app, this would come from a CMS or database
const ARTICLES: Record<string, {
  id: string;
  title: string;
  category: string;
  readTime: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  views: number;
  content: string;
  relatedArticles?: string[];
}> = {
  '1': {
    id: '1',
    title: 'How to Create Your First Invoice',
    category: 'Invoicing',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 1250,
    content: `
# How to Create Your First Invoice

Creating your first invoice in BlizFlow is quick and easy. Follow these simple steps to get started.

## Step 1: Navigate to Invoices

1. Click on **Invoices** in the main navigation menu
2. Click the **New Invoice** button in the top right corner

## Step 2: Select a Client

1. In the client field, either:
   - Select an existing client from the dropdown
   - Click **Add New Client** to create a new client on the fly

## Step 3: Add Invoice Details

1. **Invoice Date**: Set the date the invoice is issued (defaults to today)
2. **Due Date**: Set when payment is due (defaults to 30 days from invoice date)
3. **Invoice Number**: Auto-generated, but you can customize it
4. **Currency**: Select the currency for this invoice

## Step 4: Add Line Items

1. Click **Add Item** to add products or services
2. For each item, enter:
   - **Description**: What you're billing for
   - **Quantity**: How many units
   - **Rate**: Price per unit
   - **Tax**: Select applicable tax rate (optional)
3. The total will calculate automatically

## Step 5: Add Additional Information

- **Notes**: Add any notes visible to the client
- **Terms & Conditions**: Payment terms and conditions
- **Discount**:**: Apply a percentage or fixed discount if needed

## Step 6: Review and Send

1. Review all information for accuracy
2. Click **Save Draft** to save for later, or
3. Click **Send Invoice** to email it directly to your client

## Tips for Success

- **Use Templates**: Save time by using invoice templates for recurring services
- **Set Reminders**: Enable automatic payment reminders for overdue invoices
- **Track Status**: Monitor invoice status (Sent, Viewed, Paid) from the invoices list
- **Customize Branding**: Add your logo and customize colors to match your brand

## Next Steps

- Learn about [Recurring Invoices](/help-center/article/6)
- Set up [Payment Methods](/help-center/article/2)
- Customize [Invoice Templates](/help-center/article/2)
    `,
    relatedArticles: ['2', '6', '2'],
  },
  '2': {
    id: '2',
    title: 'Setting Up Payment Methods',
    category: 'Billing',
    readTime: '12 min',
    difficulty: 'Intermediate',
    views: 980,
    content: `
# Setting Up Payment Methods

Accept payments online by configuring payment gateways in BlizFlow. We support multiple payment providers.

## Supported Payment Methods

- **Stripe**: Credit cards, debit cards, and digital wallets
- **PayPal**: PayPal accounts and credit cards
- **Bank Transfer**: Manual bank transfer option
- **Cash**: Cash payment tracking

## Setting Up Stripe

### Step 1: Get Your Stripe Keys

1. Sign up or log in to your [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Developers** > **API keys**
3. Copy your **Publishable key** and **Secret key**

### Step 2: Configure in BlizFlow

1. Go to **Settings** > **Payment Methods**
2. Click **Add Payment Method**
3. Select **Stripe**
4. Enter your Publishable and Secret keys
5. Click **Test Connection** to verify
6. Click **Save**

### Step 3: Enable for Invoices

1. Go to **Settings** > **Invoice Settings**
2. Enable **Accept Online Payments**
3. Select **Stripe** as the default payment method
4. Customize payment button text and styling

## Setting Up PayPal

### Step 1: Get PayPal Credentials

1. Log in to [PayPal Developer](https://developer.paypal.com)
2. Create a new app or use existing credentials
3. Copy your **Client ID** and **Secret**

### Step 2: Configure in BlizFlow

1. Go to **Settings** > **Payment Methods**
2. Click **Add Payment Method**
3. Select **PayPal**
4. Enter your Client ID and Secret
5. Choose environment (Sandbox for testing, Live for production)
6. Click **Save**

## Testing Payments

### Test Mode

- Use Stripe test cards: 4242 4242 4242 4242
- Use PayPal sandbox accounts for testing
- Test successful and failed payment scenarios

### Going Live

1. Switch from test/sandbox to live mode
2. Update API keys with production credentials
3. Test with a small real transaction first
4. Monitor payment activity in your dashboard

## Payment Settings

### Automatic Payment Reminders

1. Enable automatic reminders for overdue invoices
2. Set reminder frequency (e.g., 7 days, 14 days, 30 days)
3. Customize reminder email templates

### Payment Notifications

- Get notified when payments are received
- Set up email notifications for successful payments
- Configure webhooks for real-time payment updates

## Security Best Practices

- Never share your secret keys
- Use environment variables for API keys
- Enable two-factor authentication on payment accounts
- Regularly review payment activity
- Set up fraud detection rules

## Troubleshooting

**Payment not processing?**
- Verify API keys are correct
- Check account status in payment provider dashboard
- Ensure sufficient funds/limits
- Review error logs in BlizFlow

**Client can't see payment button?**
- Verify payment method is enabled
- Check invoice is in "Sent" status
- Ensure client has access to invoice link

## Next Steps

- Learn about [Payment Reminders](/help-center/article/5)
- Set up [Recurring Invoices](/help-center/article/6)
- Configure [Payment History](/help-center/article/7)
    `,
    relatedArticles: ['5', '6', '7'],
  },
  '3': {
    id: '3',
    title: 'Managing Clients and Contacts',
    category: 'Clients',
    readTime: '10 min',
    difficulty: 'Beginner',
    views: 850,
    content: `
# Managing Clients and Contacts

Effectively manage your client database to streamline invoicing and communication.

## Adding a New Client

### Basic Information

1. Go to **Clients** > **Add New Client**
2. Enter required information:
   - **Company Name** (or individual name)
   - **Email Address**
   - **Phone Number**
   - **Billing Address**

### Additional Details

- **Contact Person**: Primary contact name
- **Tax ID**: For tax reporting
- **Payment Terms**: Default payment terms (e.g., Net 30)
- **Currency**: Default currency for this client
- **Notes**: Internal notes about the client

### Client Groups and Tags

- **Groups**: Organize clients by category (e.g., "Enterprise", "Small Business")
- **Tags**: Add custom tags for easy filtering and organization

## Importing Clients

### CSV Import

1. Prepare your CSV file with columns:
   - Name, Email, Phone, Address, etc.
2. Go to **Clients** > **Import**
3. Upload your CSV file
4. Map columns to BlizFlow fields
5. Review and confirm import

### Supported Formats

- CSV (Comma-separated values)
- Excel (.xlsx)
- Google Sheets (via export)

## Organizing Clients

### Using Groups

1. Create client groups in **Settings** > **Client Groups**
2. Assign clients to groups
3. Filter invoices and reports by group

### Using Tags

1. Add tags when creating/editing clients
2. Use tags for:
   - Industry type
   - Project type
   - Priority level
   - Custom categories

### Search and Filters

- **Search**: Quick search by name, email, or company
- **Filters**: Filter by group, tag, status, or custom fields
- **Sort**: Sort by name, date added, total revenue, etc.

## Client Communication

### Sending Emails

1. Select a client from the list
2. Click **Send Email**
3. Choose template or write custom message
4. Attach invoices, documents, or files

### Client Portal

1. Enable client portal access in client settings
2. Clients can:
   - View their invoices
   - Make payments online
   - Download documents
   - View payment history

## Client Activity Tracking

### Activity Timeline

- View all interactions with each client
- See invoice history
- Track payment history
- View document exchanges

### Notes and Documents

- Add internal notes about client interactions
- Attach documents and files
- Set reminders for follow-ups
- Track important dates

## Bulk Operations

### Bulk Actions

- Send emails to multiple clients
- Export client data
- Apply tags to multiple clients
- Archive inactive clients

## Client Archiving

### When to Archive

- Client is no longer active
- Project is completed
- Client requests account closure

### How to Archive

1. Select client(s) to archive
2. Click **Archive**
3. Archived clients are hidden from main list
4. Can be restored if needed

## Best Practices

- **Keep Information Updated**: Regularly update client contact information
- **Use Groups**: Organize clients logically for easier management
- **Add Notes**: Document important client interactions
- **Set Reminders**: Use reminders for follow-ups and renewals
- **Regular Cleanup**: Archive inactive clients to keep database clean

## Next Steps

- Learn about [Client Portal Setup](/help-center/article/7)
- Set up [Client Import](/help-center/article/4)
- Configure [Client Custom Fields](/help-center/article/12)
    `,
    relatedArticles: ['7', '4', '12'],
  },
  '4': {
    id: '4',
    title: 'Understanding Reports',
    category: 'Reports',
    readTime: '10 min',
    difficulty: 'Beginner',
    views: 720,
    content: `
# Understanding Reports

BlizFlow provides comprehensive reporting tools to help you understand your business performance.

## Available Reports

### Financial Reports

- **Revenue Report**: Track income over time
- **Expense Report**: Monitor business expenses
- **Profit & Loss**: Comprehensive P&L statement
- **Tax Report**: Generate reports for tax filing

### Business Reports

- **Client Report**: Client activity and revenue
- **Invoice Report**: Invoice status and aging
- **Payment Report**: Payment history and trends
- **Product Report**: Product/service performance

## Generating Reports

### Step 1: Select Report Type

1. Go to **Reports** in the main menu
2. Choose the report type you need
3. Click **Generate Report**

### Step 2: Set Date Range

- **Preset Ranges**: This month, Last month, This year, etc.
- **Custom Range**: Select specific start and end dates
- **Compare Periods**: Compare with previous period

### Step 3: Apply Filters

- Filter by client, product, or category
- Include/exclude specific items
- Group by different criteria

### Step 4: View and Export

- View report on screen
- Export to PDF, Excel, or CSV
- Email report to stakeholders
- Schedule automatic delivery

## Understanding Report Metrics

### Revenue Metrics

- **Total Revenue**: Sum of all paid invoices
- **Outstanding**: Amount owed but not yet paid
- **Average Invoice Value**: Mean invoice amount
- **Revenue Growth**: Percentage change over time

### Expense Metrics

- **Total Expenses**: Sum of all expenses
- **By Category**: Expenses grouped by category
- **Expense Trends**: Changes over time
- **Expense Ratio**: Expenses as percentage of revenue

### Profitability

- **Gross Profit**: Revenue minus cost of goods
- **Net Profit**: Revenue minus all expenses
- **Profit Margin**: Profit as percentage of revenue
- **Break-even Analysis**: When revenue covers expenses

## Customizing Reports

### Report Builder

1. Go to **Reports** > **Custom Report Builder**
2. Select data fields to include
3. Choose grouping and sorting options
4. Add calculated fields
5. Save as template for reuse

### Report Templates

- Use pre-built templates
- Customize existing templates
- Create your own templates
- Share templates with team

## Scheduled Reports

### Setting Up Scheduled Reports

1. Create or select a report
2. Click **Schedule**
3. Set frequency (Daily, Weekly, Monthly)
4. Choose recipients
5. Select delivery method (Email, Dashboard)

### Automated Delivery

- Reports sent automatically
- No manual generation needed
- Always up-to-date information
- Saves time and ensures consistency

## Exporting Reports

### Export Formats

- **PDF**: Best for printing and sharing
- **Excel**: For further analysis and manipulation
- **CSV**: For importing into other systems
- **JSON**: For API integration

### Export Options

- Include charts and graphs
- Add company branding
- Include detailed breakdowns
- Export summary only

## Report Sharing

### Sharing with Team

- Share reports with team members
- Set viewing permissions
- Allow comments and annotations
- Track who viewed reports

### Client Reports

- Generate client-specific reports
- Share via client portal
- Customize for client needs
- Maintain data privacy

## Best Practices

- **Regular Review**: Review reports regularly (weekly/monthly)
- **Compare Periods**: Compare with previous periods to spot trends
- **Set Goals**: Use reports to set and track business goals
- **Action Items**: Use insights to make business decisions
- **Documentation**: Keep reports for record-keeping

## Next Steps

- Learn about [Custom Report Builder](/help-center/article/8)
- Set up [Scheduled Reports](/help-center/article/10)
- Explore [Advanced Analytics](/help-center/article/12)
    `,
    relatedArticles: ['8', '10', '12'],
  },
  '5': {
    id: '5',
    title: 'Integrating with Stripe',
    category: 'Integrations',
    readTime: '15 min',
    difficulty: 'Advanced',
    views: 650,
    content: `
# Integrating with Stripe

Connect BlizFlow with Stripe to accept online payments seamlessly.

## Prerequisites

- Active Stripe account
- Stripe API keys (Publishable and Secret)
- Admin access to BlizFlow

## Getting Your Stripe Keys

### Step 1: Access Stripe Dashboard

1. Log in to [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Developers** > **API keys**

### Step 2: Get API Keys

**For Testing (Recommended First):**
- Use **Test mode** keys
- Test with test card numbers
- No real charges processed

**For Production:**
- Switch to **Live mode**
- Copy **Publishable key** and **Secret key**
- Keep keys secure and private

## Configuring Stripe in BlizFlow

### Step 1: Navigate to Settings

1. Go to **Settings** > **Payment Methods**
2. Click **Add Payment Method**
3. Select **Stripe**

### Step 2: Enter Credentials

1. **Publishable Key**: Enter your Stripe publishable key
2. **Secret Key**: Enter your Stripe secret key
3. **Webhook Secret**: (Optional) For webhook verification

### Step 3: Test Connection

1. Click **Test Connection**
2. Verify connection is successful
3. Test with a small transaction if needed

### Step 4: Configure Settings

- **Default Currency**: Set default currency
- **Payment Methods**: Enable card types (Visa, Mastercard, etc.)
- **Auto-capture**: Automatically capture payments
- **Payment Button**: Customize payment button text

## Webhook Configuration

### Why Webhooks?

Webhooks notify BlizFlow in real-time when:
- Payment is successful
- Payment fails
- Refund is processed
- Subscription changes

### Setting Up Webhooks

1. In Stripe Dashboard, go to **Developers** > **Webhooks**
2. Click **Add endpoint**
3. Enter webhook URL: \`https://your-domain.com/api/webhooks/stripe\`
4. Select events to listen for:
   - \`payment_intent.succeeded\`
   - \`payment_intent.payment_failed\`
   - \`charge.refunded\`
5. Copy webhook signing secret
6. Enter in BlizFlow webhook settings

## Testing the Integration

### Test Mode

1. Use Stripe test mode keys
2. Test with Stripe test cards:
   - Success: 4242 4242 4242 4242
   - Decline: 4000 0000 0000 0002
   - 3D Secure: 4000 0027 6000 3184
3. Verify payments appear in BlizFlow
4. Check webhook events are received

### Going Live

1. Switch to live mode keys
2. Update webhook URL to production
3. Test with small real transaction
4. Monitor for any issues
5. Gradually increase usage

## Payment Flow

### How It Works

1. Client receives invoice with payment link
2. Client clicks "Pay Now" button
3. Redirected to Stripe Checkout
4. Client enters payment details
5. Stripe processes payment
6. Webhook notifies BlizFlow
7. Invoice marked as paid automatically
8. Client receives confirmation

## Advanced Features

### Subscription Payments

- Set up recurring payments
- Handle subscription lifecycle
- Manage subscription changes
- Process subscription cancellations

### Payment Methods

- Save payment methods for future use
- Enable one-click payments
- Support multiple payment methods
- Handle payment method updates

### Refunds

- Process full or partial refunds
- Automatic refund processing
- Refund notifications
- Refund tracking

## Security

### PCI Compliance

- Stripe handles PCI compliance
- No card data stored in BlizFlow
- Secure tokenization
- Industry-standard encryption

### Best Practices

- Never share API keys
- Use environment variables
- Enable two-factor authentication
- Regularly review transactions
- Set up fraud detection

## Troubleshooting

### Common Issues

**Payment not processing:**
- Verify API keys are correct
- Check Stripe account status
- Review error logs
- Test with different card

**Webhook not working:**
- Verify webhook URL is correct
- Check webhook secret matches
- Review webhook events in Stripe
- Check server logs

**Payment not updating in BlizFlow:**
- Verify webhook is configured
- Check webhook events are received
- Review webhook processing logs
- Manually sync if needed

## Next Steps

- Learn about [PayPal Integration](/help-center/article/3)
- Set up [Payment Reminders](/help-center/article/5)
- Configure [Webhooks](/help-center/article/10)
    `,
    relatedArticles: ['3', '5', '10'],
  },
  // Getting Started Articles
  '6': {
    id: '6',
    title: 'Recurring Invoices',
    category: 'Invoicing',
    readTime: '9 min',
    difficulty: 'Intermediate',
    views: 580,
    content: `
# Recurring Invoices

Set up automatic recurring invoices for subscription services or regular billing.

## Creating a Recurring Invoice

1. Go to **Invoices** > **New Invoice**
2. Fill in invoice details as normal
3. Enable **Recurring** toggle
4. Set recurrence frequency:
   - Daily
   - Weekly
   - Monthly
   - Quarterly
   - Yearly
   - Custom interval

## Recurrence Settings

- **Start Date**: When to begin recurring
- **End Date**: When to stop (optional)
- **Number of Occurrences**: Total number of invoices (optional)
- **Auto-send**: Automatically email invoices when due

## Managing Recurring Invoices

- View all recurring invoices in one place
- Pause or resume recurring schedules
- Edit recurring invoice details
- Cancel recurring invoices
- View invoice history

## Best Practices

- Test with a small amount first
- Set clear end dates for time-limited services
- Monitor payment status regularly
- Update recurring invoices when rates change
    `,
    relatedArticles: ['1', '7', '8'],
  },
  '7': {
    id: '7',
    title: 'Invoice Status Tracking',
    category: 'Invoicing',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 720,
    content: `
# Invoice Status Tracking

Track the status of your invoices from creation to payment.

## Invoice Statuses

- **Draft**: Invoice not yet sent
- **Sent**: Invoice emailed to client
- **Viewed**: Client has opened the invoice
- **Partially Paid**: Some payment received
- **Paid**: Fully paid
- **Overdue**: Past due date and unpaid
- **Cancelled**: Invoice cancelled

## Tracking Features

- Real-time status updates
- Email notifications when status changes
- View tracking history
- See when client last viewed invoice
- Track payment progress

## Status Notifications

- Get notified when invoice is viewed
- Receive payment confirmations
- Get alerts for overdue invoices
- Track partial payments
    `,
    relatedArticles: ['1', '8', '9'],
  },
  '8': {
    id: '8',
    title: 'Payment Reminders',
    category: 'Invoicing',
    readTime: '8 min',
    difficulty: 'Intermediate',
    views: 650,
    content: `
# Payment Reminders

Automate payment reminder emails to improve collection rates.

## Setting Up Reminders

1. Go to **Settings** > **Invoice Settings**
2. Enable **Automatic Payment Reminders**
3. Configure reminder schedule:
   - Days before due date
   - Days after due date
   - Frequency of reminders

## Reminder Templates

- Customize reminder email content
- Add personalization variables
- Include payment link
- Set professional tone

## Reminder Schedule

- **Before Due**: Remind clients before invoice is due
- **After Due**: Remind clients after invoice is overdue
- **Escalation**: Increase urgency with each reminder

## Best Practices

- Start with friendly reminders
- Escalate tone for overdue invoices
- Include clear payment instructions
- Make payment link prominent
    `,
    relatedArticles: ['1', '7', '2'],
  },
  '9': {
    id: '9',
    title: 'Partial Payments',
    category: 'Invoicing',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 520,
    content: `
# Partial Payments

Handle partial payments and payment installments for large invoices.

## Recording Partial Payments

1. Open the invoice
2. Click **Record Payment**
3. Enter payment amount (less than total)
4. Select payment method
5. Add payment notes if needed
6. Save payment

## Payment Tracking

- See remaining balance
- Track payment history
- View payment dates and amounts
- Generate payment receipts

## Installment Plans

- Set up payment plans
- Schedule multiple payments
- Automate installment reminders
- Track installment progress

## Best Practices

- Document payment agreements
- Set clear payment schedules
- Send payment confirmations
- Track all partial payments
    `,
    relatedArticles: ['1', '7', '8'],
  },
  '10': {
    id: '10',
    title: 'Invoice Discounts',
    category: 'Invoicing',
    readTime: '7 min',
    difficulty: 'Beginner',
    views: 480,
    content: `
# Invoice Discounts

Apply discounts and coupons to invoices to reward clients or promote sales.

## Adding Discounts

1. When creating/editing invoice
2. Click **Add Discount**
3. Choose discount type:
   - Percentage discount
   - Fixed amount discount
4. Enter discount value
5. Discount applies to subtotal

## Discount Types

- **Percentage**: e.g., 10% off
- **Fixed Amount**: e.g., $50 off
- **Coupon Codes**: Apply coupon codes
- **Early Payment**: Discount for early payment

## Best Practices

- Clearly show discount on invoice
- Explain discount reason
- Set discount expiration dates
- Track discount usage
    `,
    relatedArticles: ['1', '11'],
  },
  '11': {
    id: '11',
    title: 'Tax Calculations',
    category: 'Invoicing',
    readTime: '11 min',
    difficulty: 'Intermediate',
    views: 450,
    content: `
# Tax Calculations

Configure and apply taxes correctly to your invoices.

## Setting Up Taxes

1. Go to **Settings** > **Taxes**
2. Click **Add Tax Rate**
3. Enter tax details:
   - Tax name (e.g., "Sales Tax", "VAT")
   - Tax rate (percentage)
   - Tax type
   - Applicable regions

## Tax Types

- **Sales Tax**: Applied to sales
- **VAT**: Value Added Tax
- **GST**: Goods and Services Tax
- **Custom Tax**: Your own tax type

## Applying Taxes

- Apply to entire invoice
- Apply to specific line items
- Multiple taxes per invoice
- Tax-exempt items

## Tax Reports

- Generate tax reports
- Export for tax filing
- Track tax by period
- Calculate tax liability
    `,
    relatedArticles: ['1', '10', '4'],
  },
  '12': {
    id: '12',
    title: 'Multi-Currency Invoices',
    category: 'Invoicing',
    readTime: '9 min',
    difficulty: 'Advanced',
    views: 420,
    content: `
# Multi-Currency Invoices

Create invoices in different currencies for international clients.

## Setting Up Currencies

1. Go to **Settings** > **Currencies**
2. Add currencies you need
3. Set exchange rates (manual or automatic)
4. Configure currency display

## Creating Multi-Currency Invoice

1. Select client
2. Choose currency from dropdown
3. Enter amounts in selected currency
4. Exchange rate applied automatically
5. Client sees invoice in their currency

## Exchange Rates

- Manual entry
- Automatic updates from API
- Historical rate tracking
- Rate update frequency

## Best Practices

- Lock exchange rate at invoice date
- Clearly show currency on invoice
- Include exchange rate information
- Handle currency conversion fees
    `,
    relatedArticles: ['1', '11'],
  },
  // Reports Articles
  '13': {
    id: '13',
    title: 'Report Filters and Date Ranges',
    category: 'Reports',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 600,
    content: `
# Report Filters and Date Ranges

Use filters and date ranges to get precise report data.

## Date Range Options

- **Preset Ranges**: This month, Last month, This year, Last year
- **Custom Range**: Select any start and end date
- **Compare Periods**: Compare with previous period
- **Year to Date**: From start of year to now

## Filtering Options

- **By Client**: Filter to specific clients
- **By Product**: Filter to specific products/services
- **By Status**: Filter by invoice/payment status
- **By Category**: Filter by expense category
- **By Tag**: Filter using custom tags

## Advanced Filters

- Multiple filter combinations
- Exclude specific items
- Include/exclude archived items
- Filter by custom fields

## Saving Filter Presets

- Save frequently used filters
- Quick access to saved filters
- Share filters with team
    `,
    relatedArticles: ['4', '1'],
  },
  '14': {
    id: '14',
    title: 'Sharing Reports',
    category: 'Reports',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 550,
    content: `
# Sharing Reports

Share reports with team members and clients.

## Sharing with Team

1. Generate or open report
2. Click **Share** button
3. Enter email addresses
4. Set permissions (view, edit, download)
5. Add message (optional)
6. Send

## Sharing Methods

- **Email**: Send report via email
- **Link**: Generate shareable link
- **Client Portal**: Make available in client portal
- **Export**: Download and share file

## Permissions

- **View Only**: Can view but not edit
- **Can Download**: Can export report
- **Can Edit**: Can modify report settings
- **Full Access**: Complete control

## Client Reports

- Generate client-specific reports
- Share via client portal
- Maintain data privacy
- Customize for client needs
    `,
    relatedArticles: ['4', '13'],
  },
  '15': {
    id: '15',
    title: 'Report Templates',
    category: 'Reports',
    readTime: '9 min',
    difficulty: 'Intermediate',
    views: 500,
    content: `
# Report Templates

Use and customize report templates for consistent reporting.

## Using Templates

1. Go to **Reports** > **Templates**
2. Browse available templates
3. Select template
4. Customize as needed
5. Generate report

## Template Types

- **Financial Templates**: P&L, Balance Sheet, Cash Flow
- **Business Templates**: Sales, Client, Product reports
- **Custom Templates**: Your own saved templates

## Customizing Templates

- Add/remove fields
- Change grouping
- Modify calculations
- Update formatting
- Save as new template

## Creating Templates

1. Build report with desired settings
2. Click **Save as Template**
3. Name the template
4. Add description
5. Choose category
6. Save

## Best Practices

- Create templates for common reports
- Organize templates by category
- Document template purpose
- Share useful templates with team
    `,
    relatedArticles: ['4', '8', '13'],
  },
  // Client Articles (using different IDs to avoid conflicts)
  '16': {
    id: '16',
    title: 'Adding Your First Client',
    category: 'Clients',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 800,
    content: `
# Adding Your First Client

Get started by adding your first client to BlizFlow.

## Basic Information

1. Go to **Clients** > **Add New Client**
2. Enter required fields:
   - Company/Individual Name
   - Email Address
   - Phone Number
   - Billing Address

## Additional Information

- Contact person name
- Website URL
- Tax ID number
- Payment terms
- Default currency
- Notes

## Quick Add

- Add client from invoice creation
- Import from CSV
- Add from contact form
- Bulk import

## Next Steps

After adding client:
- Create first invoice
- Set up payment methods
- Configure client portal access
- Add to client groups
    `,
    relatedArticles: ['1', '3', '17'],
  },
  '17': {
    id: '17',
    title: 'Client Groups and Tags',
    category: 'Clients',
    readTime: '7 min',
    difficulty: 'Beginner',
    views: 650,
    content: `
# Client Groups and Tags

Organize your clients using groups and tags for better management.

## Creating Groups

1. Go to **Settings** > **Client Groups**
2. Click **New Group**
3. Enter group name
4. Add description
5. Save

## Common Group Types

- By industry (Retail, Services, etc.)
- By size (Enterprise, SMB, etc.)
- By location (Region, Country)
- By status (Active, Inactive, Prospect)

## Using Tags

- Add multiple tags per client
- Use tags for flexible categorization
- Filter by tags
- Search by tags

## Tag Examples

- Industry tags
- Project type tags
- Priority tags
- Custom categories

## Benefits

- Quick filtering
- Targeted communications
- Better organization
- Easier reporting
    `,
    relatedArticles: ['16', '3', '13'],
  },
  '18': {
    id: '18',
    title: 'Client Import',
    category: 'Clients',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 580,
    content: `
# Client Import

Import clients from CSV or Excel files to save time.

## Preparing Your File

1. Create CSV or Excel file
2. Include columns:
   - Name (required)
   - Email (required)
   - Phone
   - Address
   - Company
   - Notes

## Import Process

1. Go to **Clients** > **Import**
2. Click **Choose File**
3. Select your file
4. Map columns to BlizFlow fields
5. Preview import
6. Confirm import

## Column Mapping

- Match CSV columns to BlizFlow fields
- Skip columns you don't need
- Handle missing data
- Validate email formats

## Import Options

- **Update Existing**: Update if client exists
- **Skip Duplicates**: Skip if email matches
- **Create New Only**: Only create new clients
- **Validate Before Import**: Check data first

## Troubleshooting

- Check file format (CSV or Excel)
- Verify column headers
- Ensure email addresses are valid
- Check for duplicate emails
    `,
    relatedArticles: ['16', '17'],
  },
  // Billing Articles
  '19': {
    id: '19',
    title: 'Payment Methods Overview',
    category: 'Billing',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 900,
    content: `
# Payment Methods Overview

Learn about the payment methods available in BlizFlow.

## Supported Methods

- **Stripe**: Credit cards, debit cards, digital wallets
- **PayPal**: PayPal accounts and credit cards
- **Bank Transfer**: Manual bank transfer tracking
- **Cash**: Cash payment recording
- **Check**: Check payment tracking

## Online Payments

- Secure payment processing
- Automatic invoice updates
- Payment confirmations
- Receipt generation

## Manual Payments

- Record bank transfers
- Track cash payments
- Process check payments
- Handle other payment types

## Payment Settings

- Set default payment method
- Configure payment gateways
- Set up payment reminders
- Enable auto-capture
    `,
    relatedArticles: ['2', '20'],
  },
  '20': {
    id: '20',
    title: 'Setting Up Stripe',
    category: 'Billing',
    readTime: '12 min',
    difficulty: 'Intermediate',
    views: 850,
    content: `
# Setting Up Stripe

Configure Stripe payment gateway for online payments.

## Prerequisites

- Stripe account (sign up at stripe.com)
- Stripe API keys
- Admin access to BlizFlow

## Getting API Keys

1. Log in to Stripe Dashboard
2. Go to **Developers** > **API keys**
3. Copy **Publishable key**
4. Copy **Secret key**
5. Keep keys secure

## Configuration Steps

1. Go to **Settings** > **Payment Methods**
2. Click **Add Payment Method**
3. Select **Stripe**
4. Enter Publishable Key
5. Enter Secret Key
6. Click **Test Connection**
7. Save

## Testing

- Use test mode first
- Test with Stripe test cards
- Verify payment processing
- Check webhook delivery

## Going Live

- Switch to live mode keys
- Update webhook URL
- Test with small transaction
- Monitor for issues
    `,
    relatedArticles: ['2', '19', '5'],
  },
  '21': {
    id: '21',
    title: 'Setting Up PayPal',
    category: 'Billing',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 750,
    content: `
# Setting Up PayPal

Configure PayPal payment gateway for online payments.

## Prerequisites

- PayPal Business account
- PayPal API credentials
- Admin access to BlizFlow

## Getting Credentials

1. Log in to PayPal Developer
2. Create new app
3. Get **Client ID**
4. Get **Secret**
5. Note credentials securely

## Configuration

1. Go to **Settings** > **Payment Methods**
2. Click **Add Payment Method**
3. Select **PayPal**
4. Enter Client ID
5. Enter Secret
6. Choose environment (Sandbox/Live)
7. Save

## Testing

- Use PayPal sandbox
- Test with sandbox accounts
- Verify payment flow
- Check notifications

## Production

- Switch to live credentials
- Update webhook settings
- Test with real transaction
- Monitor payments
    `,
    relatedArticles: ['2', '19', '20'],
  },
  '22': {
    id: '22',
    title: 'Payment Processing',
    category: 'Billing',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 700,
    content: `
# Payment Processing

Understand how payments are processed in BlizFlow.

## Payment Flow

1. Client receives invoice
2. Client clicks "Pay Now"
3. Redirected to payment gateway
4. Client enters payment details
5. Payment processed
6. Invoice updated automatically
7. Confirmation sent

## Processing Time

- **Credit Cards**: Instant
- **PayPal**: Instant
- **Bank Transfer**: 1-3 business days
- **Check**: Varies by mail time

## Payment Status

- **Pending**: Payment initiated
- **Processing**: Being processed
- **Completed**: Successfully paid
- **Failed**: Payment declined
- **Refunded**: Payment refunded

## Notifications

- Email confirmation to client
- Notification to you
- Invoice status update
- Receipt generation
    `,
    relatedArticles: ['19', '2', '7'],
  },
  '23': {
    id: '23',
    title: 'Payment Reminders',
    category: 'Billing',
    readTime: '9 min',
    difficulty: 'Intermediate',
    views: 680,
    content: `
# Payment Reminders

Set up automated payment reminders to improve collections.

## Enabling Reminders

1. Go to **Settings** > **Invoice Settings**
2. Enable **Payment Reminders**
3. Configure schedule
4. Customize email template

## Reminder Schedule

- **Before Due**: Remind before invoice due date
- **After Due**: Remind after invoice is overdue
- **Frequency**: How often to remind

## Reminder Types

- Friendly reminder (before due)
- Payment due notice (on due date)
- Overdue notice (after due)
- Final notice (urgent)

## Customization

- Customize email content
- Add personalization
- Include payment link
- Set professional tone
    `,
    relatedArticles: ['8', '22', '2'],
  },
  '24': {
    id: '24',
    title: 'Subscription Management',
    category: 'Billing',
    readTime: '11 min',
    difficulty: 'Intermediate',
    views: 620,
    content: `
# Subscription Management

Manage subscription plans and recurring billing.

## Subscription Plans

- **Free**: Basic features
- **Basic**: Core features
- **Standard**: Advanced features
- **Premium**: All features

## Managing Subscriptions

- View current plan
- Upgrade or downgrade
- Cancel subscription
- View billing history

## Billing Cycle

- Monthly billing
- Yearly billing
- Prorated changes
- Renewal dates

## Payment Methods

- Update payment method
- Set default payment method
- Manage saved cards
- Handle failed payments
    `,
    relatedArticles: ['19', '22'],
  },
  '25': {
    id: '25',
    title: 'Payment History',
    category: 'Billing',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 600,
    content: `
# Payment History

View and track all payment transactions.

## Viewing History

1. Go to **Payments** > **History**
2. See all payments
3. Filter by date, client, or status
4. Search for specific payments

## Payment Details

- Payment date and time
- Amount paid
- Payment method
- Invoice reference
- Transaction ID
- Status

## Exporting History

- Export to CSV
- Export to Excel
- Export to PDF
- Custom date ranges

## Filtering

- By date range
- By client
- By payment method
- By status
- By amount range
    `,
    relatedArticles: ['22', '7'],
  },
  '26': {
    id: '26',
    title: 'Refund Processing',
    category: 'Billing',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 550,
    content: `
# Refund Processing

Process refunds for payments made through BlizFlow.

## Processing Refunds

1. Go to **Payments** > **History**
2. Find the payment
3. Click **Refund**
4. Enter refund amount
5. Select reason
6. Process refund

## Refund Types

- **Full Refund**: Refund entire payment
- **Partial Refund**: Refund portion of payment
- **Automatic**: Processed automatically
- **Manual**: Requires approval

## Refund Methods

- Refund to original payment method
- Store credit option
- Bank transfer
- Check refund

## Refund Tracking

- Track refund status
- View refund history
- Generate refund receipts
- Update invoice status
    `,
    relatedArticles: ['25', '22'],
  },
  // Getting Started Articles
  '27': {
    id: '27',
    title: 'Welcome to BlizFlow',
    category: 'Getting Started',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 2000,
    content: `
# Welcome to BlizFlow

Welcome to BlizFlow, your all-in-one business management solution.

## What is BlizFlow?

BlizFlow is a comprehensive platform for managing:
- Invoices and billing
- Client relationships
- Expenses and finances
- Projects and tasks
- Reports and analytics

## Key Features

- **Easy Invoicing**: Create and send invoices in minutes
- **Client Management**: Organize and manage your clients
- **Payment Processing**: Accept online payments
- **Financial Reports**: Track your business performance
- **Automation**: Automate repetitive tasks

## Getting Started

1. Complete your profile
2. Add your first client
3. Create your first invoice
4. Set up payment methods
5. Explore features

## Next Steps

- [Setting Up Your Account](/help-center/article/28)
- [Creating Your First Invoice](/help-center/article/1)
- [Adding Your First Client](/help-center/article/16)
    `,
    relatedArticles: ['28', '1', '16'],
  },
  '28': {
    id: '28',
    title: 'Setting Up Your Account',
    category: 'Getting Started',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 1500,
    content: `
# Setting Up Your Account

Complete your account setup to get the most out of BlizFlow.

## Profile Information

1. Go to **Settings** > **Profile**
2. Enter your information:
   - Full name
   - Email address
   - Phone number
   - Company name
   - Address

## Business Information

- Business name
- Tax ID
- Business type
- Industry
- Website

## Account Settings

- Email preferences
- Notification settings
- Language and timezone
- Date format
- Currency

## Security

- Set strong password
- Enable two-factor authentication
- Review login history
- Manage devices

## Branding

- Upload company logo
- Set brand colors
- Customize email templates
- Configure invoice design
    `,
    relatedArticles: ['27', '1'],
  },
  '29': {
    id: '29',
    title: 'Navigating the Dashboard',
    category: 'Getting Started',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 1200,
    content: `
# Navigating the Dashboard

Learn how to navigate and use the BlizFlow dashboard.

## Dashboard Overview

The dashboard shows:
- Revenue summary
- Recent invoices
- Upcoming payments
- Expense overview
- Quick actions

## Main Navigation

- **Dashboard**: Overview and metrics
- **Invoices**: Create and manage invoices
- **Clients**: Manage client database
- **Expenses**: Track business expenses
- **Reports**: View analytics and reports

## Quick Actions

- Create new invoice
- Add new client
- Record expense
- Generate report
- View notifications

## Customization

- Customize dashboard widgets
- Rearrange sections
- Show/hide metrics
- Set default views
    `,
    relatedArticles: ['27', '28'],
  },
  '30': {
    id: '30',
    title: 'Adding Your First Client',
    category: 'Getting Started',
    readTime: '7 min',
    difficulty: 'Beginner',
    views: 1100,
    content: `
# Adding Your First Client

Add your first client to start invoicing.

## Quick Add

1. Click **Clients** in navigation
2. Click **Add New Client**
3. Enter client information
4. Save

## Required Information

- Client name or company
- Email address
- Phone number (optional)
- Billing address

## Optional Information

- Contact person
- Website
- Tax ID
- Payment terms
- Notes

## Next Steps

After adding client:
- Create first invoice
- Set up client portal
- Add to groups/tags
    `,
    relatedArticles: ['16', '1', '27'],
  },
  '31': {
    id: '31',
    title: 'Setting Up Payment Methods',
    category: 'Getting Started',
    readTime: '12 min',
    difficulty: 'Intermediate',
    views: 1000,
    content: `
# Setting Up Payment Methods

Configure payment methods to accept online payments.

## Available Methods

- Stripe (credit cards)
- PayPal
- Bank transfer
- Cash

## Quick Setup

1. Go to **Settings** > **Payment Methods**
2. Choose payment gateway
3. Enter credentials
4. Test connection
5. Save

## Testing

- Always test in sandbox/test mode first
- Use test card numbers
- Verify payment flow
- Check notifications

## Going Live

- Switch to production mode
- Update API keys
- Test with small transaction
- Monitor for issues

See detailed guides:
- [Setting Up Stripe](/help-center/article/20)
- [Setting Up PayPal](/help-center/article/21)
    `,
    relatedArticles: ['2', '20', '21'],
  },
  '32': {
    id: '32',
    title: 'Understanding Your Subscription',
    category: 'Getting Started',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 950,
    content: `
# Understanding Your Subscription

Learn about BlizFlow subscription plans and features.

## Available Plans

- **Free**: Basic features, limited usage
- **Basic**: Core features, standard usage
- **Standard**: Advanced features, higher limits
- **Premium**: All features, unlimited usage

## Plan Features

Each plan includes:
- Invoice creation
- Client management
- Basic reports
- Email support

Higher plans add:
- Advanced reports
- API access
- Priority support
- More features

## Managing Subscription

- View current plan
- Upgrade anytime
- Downgrade (end of billing period)
- Cancel subscription
- View billing history

## Billing

- Monthly or yearly billing
- Automatic renewal
- Payment method management
- Invoice for subscription
    `,
    relatedArticles: ['24', '27'],
  },
  '33': {
    id: '33',
    title: 'Customizing Your Branding',
    category: 'Getting Started',
    readTime: '9 min',
    difficulty: 'Intermediate',
    views: 850,
    content: `
# Customizing Your Branding

Add your logo and customize branding throughout BlizFlow.

## Logo Upload

1. Go to **Settings** > **Branding**
2. Click **Upload Logo**
3. Select image file
4. Adjust if needed
5. Save

## Logo Requirements

- Format: PNG, JPG, or SVG
- Size: Recommended 200x200px minimum
- Background: Transparent preferred
- File size: Under 2MB

## Brand Colors

- Set primary color
- Set secondary color
- Set accent color
- Preview changes

## Invoice Branding

- Logo on invoices
- Brand colors
- Custom footer
- Custom header

## Email Branding

- Logo in emails
- Brand colors
- Custom email templates
- Signature
    `,
    relatedArticles: ['1', '28'],
  },
  '34': {
    id: '34',
    title: 'Mobile App Setup',
    category: 'Getting Started',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 800,
    content: `
# Mobile App Setup

Download and set up the BlizFlow mobile app.

## Downloading

- **iOS**: App Store
- **Android**: Google Play Store
- Search for "BlizFlow"

## Installation

1. Download app
2. Open app
3. Sign in with your account
4. Grant permissions
5. Start using

## Features

- View dashboard
- Create invoices
- Manage clients
- Track expenses
- View reports
- Receive notifications

## Permissions

- Camera (for receipts)
- Notifications
- Location (optional)
- Storage

## Syncing

- Automatic sync
- Manual refresh
- Offline mode
- Data backup
    `,
    relatedArticles: ['27', '28'],
  },
  '35': {
    id: '35',
    title: 'Security Best Practices',
    category: 'Getting Started',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 750,
    content: `
# Security Best Practices

Keep your BlizFlow account secure with these tips.

## Password Security

- Use strong, unique password
- Minimum 12 characters
- Mix of letters, numbers, symbols
- Don't reuse passwords
- Change regularly

## Two-Factor Authentication

1. Go to **Settings** > **Security**
2. Enable **Two-Factor Authentication**
3. Choose method (SMS or app)
4. Follow setup instructions
5. Save backup codes

## Account Security

- Review login history regularly
- Monitor active sessions
- Log out from shared devices
- Use secure networks
- Be cautious with links

## Data Protection

- Regular backups
- Secure file storage
- Limit access permissions
- Review sharing settings
- Keep software updated
    `,
    relatedArticles: ['28', '27'],
  },
  '36': {
    id: '36',
    title: 'Keyboard Shortcuts',
    category: 'Getting Started',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 700,
    content: `
# Keyboard Shortcuts

Speed up your workflow with keyboard shortcuts.

## Navigation Shortcuts

- **Ctrl/Cmd + K**: Quick search
- **Ctrl/Cmd + N**: New invoice
- **Ctrl/Cmd + /**: Show shortcuts
- **Esc**: Close dialogs

## Invoice Shortcuts

- **Ctrl/Cmd + I**: New invoice
- **Ctrl/Cmd + S**: Save
- **Ctrl/Cmd + P**: Print
- **Ctrl/Cmd + E**: Export

## General Shortcuts

- **Ctrl/Cmd + ,**: Settings
- **Ctrl/Cmd + H**: Help
- **Ctrl/Cmd + ?**: Show help
- **Tab**: Next field
- **Shift + Tab**: Previous field

## Custom Shortcuts

- Customize shortcuts in settings
- Create your own shortcuts
- Export shortcut configuration
    `,
    relatedArticles: ['27', '29'],
  },
  '37': {
    id: '37',
    title: 'Getting Help and Support',
    category: 'Getting Started',
    readTime: '4 min',
    difficulty: 'Beginner',
    views: 650,
    content: `
# Getting Help and Support

Learn how to get help when you need it.

## Help Resources

- **Help Center**: Browse articles and guides
- **Video Tutorials**: Watch step-by-step videos
- **Documentation**: Comprehensive documentation
- **FAQs**: Frequently asked questions

## Contact Support

- **Email**: support@blizflow.online
- **Contact Form**: Use contact form
- **Live Chat**: Available in app
- **Support Hours**: Mon-Fri, 9 AM - 6 PM EST

## Community

- User forums
- Community discussions
- Feature requests
- Bug reports

## Self-Service

- Search help center
- Browse by category
- Watch video tutorials
- Read documentation
    `,
    relatedArticles: ['27'],
  },
  // Integration Articles
  '38': {
    id: '38',
    title: 'Introduction to Integrations',
    category: 'Integrations',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 800,
    content: `
# Introduction to Integrations

Connect BlizFlow with your favorite tools and services.

## Available Integrations

- **Payment Gateways**: Stripe, PayPal
- **Accounting**: QuickBooks, Xero
- **Automation**: Zapier
- **Calendar**: Google Calendar
- **Email**: Gmail, Outlook
- **API**: Custom integrations

## Benefits

- Streamline workflows
- Reduce manual work
- Sync data automatically
- Improve efficiency
- Connect with existing tools

## Getting Started

1. Go to **Settings** > **Integrations**
2. Browse available integrations
3. Click **Connect** on desired integration
4. Follow setup instructions
5. Test connection

## Security

- Secure API connections
- Encrypted data transfer
- OAuth authentication
- Regular security updates
    `,
    relatedArticles: ['5', '39'],
  },
  '39': {
    id: '39',
    title: 'Zapier Integration',
    category: 'Integrations',
    readTime: '15 min',
    difficulty: 'Advanced',
    views: 600,
    content: `
# Zapier Integration

Automate workflows between BlizFlow and 5000+ apps using Zapier.

## What is Zapier?

Zapier connects apps to automate workflows without coding.

## Setting Up

1. Sign up for Zapier account
2. Search for "BlizFlow" in Zapier
3. Connect your BlizFlow account
4. Create your first Zap

## Common Zaps

- **New Invoice Created** → Send to Slack
- **Payment Received** → Update Google Sheets
- **Client Added** → Add to Mailchimp
- **Invoice Overdue** → Send SMS

## Triggers

- New invoice
- Invoice paid
- Invoice overdue
- New client
- Payment received

## Actions

- Create invoice
- Update client
- Send email
- Create task
- Update record

## Best Practices

- Test Zaps before enabling
- Use filters to avoid duplicates
- Monitor Zap performance
- Set up error notifications
    `,
    relatedArticles: ['38', '5'],
  },
  '40': {
    id: '40',
    title: 'QuickBooks Integration',
    category: 'Integrations',
    readTime: '18 min',
    difficulty: 'Advanced',
    views: 550,
    content: `
# QuickBooks Integration

Sync your BlizFlow data with QuickBooks accounting software.

## Prerequisites

- QuickBooks Online account
- Admin access to both systems
- Internet connection

## Setting Up

1. Go to **Settings** > **Integrations**
2. Select **QuickBooks**
3. Click **Connect**
4. Authorize in QuickBooks
5. Configure sync settings

## Sync Options

- **Invoices**: Sync invoices to QuickBooks
- **Payments**: Sync payment records
- **Clients**: Sync client information
- **Expenses**: Sync expense records

## Sync Direction

- **One-way**: BlizFlow → QuickBooks
- **Two-way**: Bidirectional sync
- **Manual**: Sync on demand

## Mapping

- Map BlizFlow fields to QuickBooks
- Configure account mapping
- Set tax mapping
- Customize sync rules

## Best Practices

- Sync during off-hours
- Review sync logs regularly
- Test with small data first
- Keep backups
    `,
    relatedArticles: ['38', '41'],
  },
  '41': {
    id: '41',
    title: 'Xero Integration',
    category: 'Integrations',
    readTime: '16 min',
    difficulty: 'Advanced',
    views: 520,
    content: `
# Xero Integration

Connect BlizFlow with Xero accounting software.

## Setup Process

1. Go to **Settings** > **Integrations**
2. Select **Xero**
3. Authorize connection
4. Configure sync settings
5. Test sync

## Sync Features

- Invoice synchronization
- Payment tracking
- Client data sync
- Expense management

## Configuration

- Set sync frequency
- Choose sync direction
- Map accounts
- Configure tax settings

## Troubleshooting

- Check connection status
- Review sync logs
- Verify credentials
- Contact support if needed
    `,
    relatedArticles: ['38', '40'],
  },
  '42': {
    id: '42',
    title: 'Google Calendar Integration',
    category: 'Integrations',
    readTime: '8 min',
    difficulty: 'Intermediate',
    views: 480,
    content: `
# Google Calendar Integration

Sync events and appointments with Google Calendar.

## Connecting

1. Go to **Settings** > **Integrations**
2. Select **Google Calendar**
3. Authorize access
4. Choose calendar
5. Save

## Sync Options

- Sync invoice due dates
- Sync project deadlines
- Sync client meetings
- Sync reminders

## Two-Way Sync

- Create events in BlizFlow → Appear in Google Calendar
- Create events in Google Calendar → Sync to BlizFlow
- Update events in either system

## Notifications

- Calendar notifications
- Event reminders
- Meeting alerts
- Deadline warnings
    `,
    relatedArticles: ['38'],
  },
  '43': {
    id: '43',
    title: 'Email Integration',
    category: 'Integrations',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 450,
    content: `
# Email Integration

Connect email accounts for automation and communication.

## Supported Providers

- Gmail
- Outlook
- Yahoo Mail
- IMAP/SMTP

## Setup

1. Go to **Settings** > **Integrations** > **Email**
2. Select email provider
3. Authorize access
4. Configure settings
5. Test connection

## Features

- Send invoices via email
- Receive payment notifications
- Email automation
- Email templates

## Automation

- Auto-send invoices
- Auto-reply to emails
- Email forwarding
- Email parsing
    `,
    relatedArticles: ['38', '1'],
  },
  '44': {
    id: '44',
    title: 'API Access',
    category: 'Integrations',
    readTime: '20 min',
    difficulty: 'Advanced',
    views: 400,
    content: `
# API Access

Use BlizFlow API for custom integrations and automation.

## Getting API Keys

1. Go to **Settings** > **API Keys**
2. Click **Generate New Key**
3. Name your key
4. Set permissions
5. Copy and save key

## API Documentation

- Full API documentation available
- Endpoint reference
- Authentication guide
- Code examples

## Use Cases

- Custom integrations
- Automated workflows
- Data synchronization
- Third-party apps

## Security

- Keep API keys secure
- Use environment variables
- Set appropriate permissions
- Rotate keys regularly
    `,
    relatedArticles: ['38', '45'],
  },
  '45': {
    id: '45',
    title: 'Webhook Configuration',
    category: 'Integrations',
    readTime: '14 min',
    difficulty: 'Advanced',
    views: 380,
    content: `
# Webhook Configuration

Set up webhooks for real-time updates and automation.

## What are Webhooks?

Webhooks send real-time notifications when events occur in BlizFlow.

## Setting Up

1. Go to **Settings** > **Webhooks**
2. Click **Add Webhook**
3. Enter webhook URL
4. Select events to listen for
5. Save

## Available Events

- Invoice created
- Invoice paid
- Invoice overdue
- Payment received
- Client added
- Subscription changed

## Webhook Security

- Use HTTPS URLs
- Verify webhook signatures
- Validate payloads
- Handle errors gracefully

## Testing

- Test webhook delivery
- Verify payload format
- Check response handling
- Monitor webhook logs
    `,
    relatedArticles: ['44', '38'],
  },
  // Additional Invoicing Articles
  '46': {
    id: '46',
    title: 'Invoice Templates',
    category: 'Invoicing',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 1100,
    content: `
# Invoice Templates

Use and customize invoice templates to save time and maintain consistency.

## Using Templates

1. Go to **Invoices** > **New Invoice**
2. Click **Use Template**
3. Select a template
4. Fill in details
5. Customize as needed

## Template Types

- **Standard Template**: Basic invoice layout
- **Professional Template**: Enhanced design
- **Minimal Template**: Simple, clean design
- **Custom Templates**: Your own saved templates

## Customizing Templates

- Add/remove fields
- Change layout
- Update colors
- Add logo
- Modify fonts
- Customize footer

## Creating Templates

1. Create invoice with desired design
2. Click **Save as Template**
3. Name the template
4. Add description
5. Save

## Best Practices

- Create templates for common invoice types
- Use consistent branding
- Include all necessary information
- Test templates before using
    `,
    relatedArticles: ['1', '4', '33'],
  },
  '47': {
    id: '47',
    title: 'Adding Line Items',
    category: 'Invoicing',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 1000,
    content: `
# Adding Line Items

Add products and services to your invoices as line items.

## Adding Items

1. Click **Add Item** or **Add Line Item**
2. Enter item details:
   - Description
   - Quantity
   - Rate (price per unit)
   - Tax (if applicable)
3. Total calculates automatically
4. Add more items as needed

## Item Details

- **Description**: What you're billing for
- **Quantity**: Number of units
- **Rate**: Price per unit
- **Tax**: Tax rate for this item
- **Discount**: Item-level discount

## Product Library

- Save items to product library
- Reuse items across invoices
- Quick add from library
- Manage product catalog

## Tips

- Use clear descriptions
- Set accurate quantities
- Apply correct tax rates
- Group related items
    `,
    relatedArticles: ['1', '46'],
  },
  '48': {
    id: '48',
    title: 'Invoice Customization',
    category: 'Invoicing',
    readTime: '12 min',
    difficulty: 'Intermediate',
    views: 950,
    content: `
# Invoice Customization

Customize invoice design and branding to match your business.

## Design Options

- **Layout**: Choose layout style
- **Colors**: Set brand colors
- **Fonts**: Select font family
- **Logo**: Add company logo
- **Header/Footer**: Customize headers and footers

## Customization Areas

- Invoice header
- Company information
- Client information
- Line items table
- Totals section
- Footer content
- Terms and conditions

## Branding

- Upload logo
- Set primary color
- Set secondary color
- Choose font style
- Add tagline

## Advanced Customization

- Custom CSS (Premium)
- HTML templates
- Custom fields
- Conditional formatting
    `,
    relatedArticles: ['1', '46', '33'],
  },
  '49': {
    id: '49',
    title: 'Sending Invoices',
    category: 'Invoicing',
    readTime: '7 min',
    difficulty: 'Beginner',
    views: 900,
    content: `
# Sending Invoices

Send invoices to clients via email and other methods.

## Email Sending

1. Create or open invoice
2. Click **Send Invoice**
3. Review email preview
4. Add message (optional)
5. Click **Send**

## Sending Methods

- **Email**: Send via email
- **Link**: Share payment link
- **PDF**: Attach PDF version
- **Print**: Print and mail
- **Client Portal**: Make available in portal

## Email Customization

- Customize email subject
- Add personal message
- Include payment link
- Attach PDF invoice
- Set sender information

## Delivery Options

- Send immediately
- Schedule for later
- Send reminders
- Track delivery status
    `,
    relatedArticles: ['1', '7', '8'],
  },
  '50': {
    id: '50',
    title: 'Invoice Numbering',
    category: 'Invoicing',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 850,
    content: `
# Invoice Numbering

Customize how invoice numbers are generated and formatted.

## Numbering Format

- **Sequential**: INV-001, INV-002, etc.
- **Date-based**: INV-2024-001
- **Custom**: Your own format
- **Prefix/Suffix**: Add prefixes or suffixes

## Configuration

1. Go to **Settings** > **Invoice Settings**
2. Find **Invoice Numbering**
3. Set format
4. Set starting number
5. Save

## Format Options

- Sequential numbers
- Date prefixes
- Client codes
- Custom prefixes
- Year/month inclusion

## Best Practices

- Use consistent format
- Include year for organization
- Make numbers unique
- Keep sequential
    `,
    relatedArticles: ['1', '13'],
  },
  '51': {
    id: '51',
    title: 'Invoice Attachments',
    category: 'Invoicing',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 800,
    content: `
# Invoice Attachments

Add files and documents to your invoices.

## Adding Attachments

1. Open invoice
2. Click **Attachments**
3. Click **Add File**
4. Select file(s)
5. Save

## Supported Files

- PDF documents
- Images (JPG, PNG)
- Word documents
- Excel spreadsheets
- Other documents

## File Size Limits

- Maximum 10MB per file
- Multiple files allowed
- Total size limit applies

## Use Cases

- Supporting documents
- Contracts
- Receipts
- Product images
- Terms and conditions
    `,
    relatedArticles: ['1', '49'],
  },
  '52': {
    id: '52',
    title: 'Bulk Invoice Operations',
    category: 'Invoicing',
    readTime: '12 min',
    difficulty: 'Advanced',
    views: 700,
    content: `
# Bulk Invoice Operations

Create and manage multiple invoices at once to save time.

## Bulk Creation

1. Go to **Invoices** > **Bulk Create**
2. Select clients
3. Choose template
4. Set common details
5. Generate invoices

## Bulk Actions

- **Create**: Create multiple invoices
- **Send**: Send multiple invoices
- **Update**: Update multiple invoices
- **Delete**: Delete multiple invoices
- **Export**: Export multiple invoices

## Use Cases

- Monthly recurring invoices
- Same service for multiple clients
- Batch processing
- Mass updates

## Best Practices

- Review before sending
- Test with small batch first
- Verify client information
- Check amounts carefully
    `,
    relatedArticles: ['1', '6', '18'],
  },
  '53': {
    id: '53',
    title: 'Invoice Estimates',
    category: 'Invoicing',
    readTime: '7 min',
    difficulty: 'Beginner',
    views: 750,
    content: `
# Invoice Estimates

Create estimates and convert them to invoices.

## Creating Estimates

1. Go to **Invoices** > **New Estimate**
2. Fill in estimate details
3. Add line items
4. Save estimate
5. Send to client

## Estimate Features

- Similar to invoices
- Marked as "Estimate"
- Can be converted to invoice
- Track estimate status

## Converting to Invoice

1. Open estimate
2. Click **Convert to Invoice**
3. Review details
4. Make adjustments if needed
5. Save as invoice

## Estimate Status

- **Draft**: Not yet sent
- **Sent**: Sent to client
- **Accepted**: Client accepted
- **Rejected**: Client rejected
- **Converted**: Converted to invoice
    `,
    relatedArticles: ['1', '7'],
  },
  '54': {
    id: '54',
    title: 'Invoice History',
    category: 'Invoicing',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 720,
    content: `
# Invoice History

View and manage your invoice history.

## Viewing History

1. Go to **Invoices**
2. See all invoices in list
3. Filter by status, date, client
4. Search for specific invoices

## History Information

- Invoice number
- Client name
- Amount
- Date created
- Due date
- Status
- Payment status

## Filtering

- By status
- By date range
- By client
- By amount
- By payment status

## Actions

- View invoice
- Edit invoice
- Send invoice
- Download PDF
- Delete invoice
    `,
    relatedArticles: ['1', '7', '18'],
  },
  '55': {
    id: '55',
    title: 'Invoice Export',
    category: 'Invoicing',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 680,
    content: `
# Invoice Export

Export invoices to PDF and other formats.

## Export Formats

- **PDF**: Best for printing and sharing
- **Excel**: For data analysis
- **CSV**: For importing elsewhere
- **JSON**: For API integration

## Exporting Single Invoice

1. Open invoice
2. Click **Export**
3. Choose format
4. Download file

## Bulk Export

1. Select multiple invoices
2. Click **Bulk Export**
3. Choose format
4. Download ZIP file

## Export Options

- Include logo
- Include attachments
- Custom date range
- Filter by status
- Include payment information
    `,
    relatedArticles: ['1', '18', '54'],
  },
  '56': {
    id: '56',
    title: 'Client Portal Invoices',
    category: 'Invoicing',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 650,
    content: `
# Client Portal Invoices

Allow clients to view and pay invoices online through the client portal.

## Enabling Portal

1. Go to **Settings** > **Client Portal**
2. Enable portal access
3. Configure settings
4. Set permissions

## Client Access

- View their invoices
- Download invoices
- Make payments online
- View payment history
- Download receipts

## Portal Features

- Secure login
- Invoice list
- Invoice details
- Payment processing
- Document downloads

## Customization

- Customize portal design
- Add your branding
- Set portal URL
- Configure access permissions
    `,
    relatedArticles: ['1', '7', '19'],
  },
  '57': {
    id: '57',
    title: 'Invoice Automation',
    category: 'Invoicing',
    readTime: '11 min',
    difficulty: 'Advanced',
    views: 600,
    content: `
# Invoice Automation

Automate invoice creation and sending to save time.

## Automation Options

- **Recurring Invoices**: Automatic recurring invoices
- **Auto-send**: Automatically send invoices
- **Auto-reminders**: Automatic payment reminders
- **Workflow Triggers**: Trigger from events

## Setting Up Automation

1. Go to **Settings** > **Automation**
2. Enable automation features
3. Configure rules
4. Set schedules
5. Test automation

## Automation Rules

- Create invoice when event occurs
- Send invoice automatically
- Send reminders on schedule
- Update status automatically

## Best Practices

- Test automation first
- Monitor automation logs
- Set up error notifications
- Review regularly
    `,
    relatedArticles: ['1', '6', '8'],
  },
  '58': {
    id: '58',
    title: 'Invoice Terms and Conditions',
    category: 'Invoicing',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 580,
    content: `
# Invoice Terms and Conditions

Add terms and conditions to your invoices.

## Adding Terms

1. Go to **Settings** > **Invoice Settings**
2. Find **Terms and Conditions**
3. Enter your terms
4. Save

## Default Terms

- Set default terms for all invoices
- Can be customized per invoice
- Include payment terms
- Include return policy
- Include warranty information

## Common Terms

- Payment due date
- Late payment fees
- Payment methods accepted
- Return policy
- Warranty information

## Customization

- Add per invoice
- Use templates
- Include legal language
- Format with HTML
    `,
    relatedArticles: ['1', '48'],
  },
  '59': {
    id: '59',
    title: 'Invoice Notes',
    category: 'Invoicing',
    readTime: '4 min',
    difficulty: 'Beginner',
    views: 550,
    content: `
# Invoice Notes

Add internal and external notes to invoices.

## Note Types

- **Internal Notes**: Only visible to you
- **External Notes**: Visible to client
- **Payment Notes**: Payment-related notes

## Adding Notes

1. Open invoice
2. Click **Notes**
3. Select note type
4. Enter note
5. Save

## Use Cases

- Internal reminders
- Client instructions
- Payment notes
- Special instructions
- Follow-up reminders
    `,
    relatedArticles: ['1', '7'],
  },
  '60': {
    id: '60',
    title: 'Invoice Approval Workflow',
    category: 'Invoicing',
    readTime: '13 min',
    difficulty: 'Advanced',
    views: 500,
    content: `
# Invoice Approval Workflow

Set up approval workflows for invoices before sending.

## Setting Up Workflow

1. Go to **Settings** > **Workflows**
2. Create invoice approval workflow
3. Set approvers
4. Configure rules
5. Enable workflow

## Workflow Steps

- Invoice created
- Sent for approval
- Approved or rejected
- Auto-sent if approved
- Notification sent

## Approval Rules

- Amount thresholds
- Client-based rules
- Category-based rules
- Custom conditions

## Approvers

- Single approver
- Multiple approvers
- Sequential approval
- Parallel approval
    `,
    relatedArticles: ['1', '57'],
  },
  '61': {
    id: '61',
    title: 'Invoice Duplication',
    category: 'Invoicing',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 480,
    content: `
# Invoice Duplication

Duplicate and modify existing invoices to save time.

## Duplicating Invoice

1. Open invoice
2. Click **Duplicate**
3. New invoice created
4. Modify as needed
5. Save

## What Gets Copied

- Client information
- Line items
- Terms and conditions
- Notes
- Settings

## What Doesn't Get Copied

- Invoice number (new number generated)
- Dates (updated to current)
- Payment status (reset)
- Invoice ID

## Use Cases

- Similar invoices
- Recurring services
- Monthly invoices
- Template invoices
    `,
    relatedArticles: ['1', '46'],
  },
  '62': {
    id: '62',
    title: 'Invoice Archiving',
    category: 'Invoicing',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 450,
    content: `
# Invoice Archiving

Archive and restore invoices to keep your active list clean.

## Archiving Invoices

1. Select invoice(s)
2. Click **Archive**
3. Confirm archiving
4. Invoice moved to archive

## When to Archive

- Invoice is old and paid
- Project is completed
- Client is inactive
- For record-keeping

## Viewing Archived

1. Go to **Invoices**
2. Click **Archived**
3. View archived invoices
4. Filter and search

## Restoring

1. Open archived invoice
2. Click **Restore**
3. Invoice moved back to active
4. Available in main list

## Benefits

- Cleaner invoice list
- Better organization
- Faster loading
- Easier navigation
    `,
    relatedArticles: ['1', '54'],
  },
  // Reports Articles
  '63': {
    id: '63',
    title: 'Reports Overview',
    category: 'Reports',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 800,
    content: `
# Reports Overview

Introduction to the reports section and available report types.

## Report Categories

- **Financial Reports**: Revenue, expenses, P&L
- **Business Reports**: Clients, invoices, products
- **Analytics**: Trends, comparisons, insights

## Accessing Reports

1. Go to **Reports** in main menu
2. Browse report categories
3. Select report type
4. Generate report

## Report Features

- Custom date ranges
- Multiple filters
- Export options
- Scheduled delivery
- Sharing capabilities

## Getting Started

- Start with basic reports
- Explore different report types
- Customize as needed
- Save favorite reports
    `,
    relatedArticles: ['4', '64'],
  },
  '64': {
    id: '64',
    title: 'Revenue Reports',
    category: 'Reports',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 750,
    content: `
# Revenue Reports

Generate and interpret revenue reports to track your income.

## Generating Report

1. Go to **Reports** > **Revenue**
2. Select date range
3. Apply filters
4. Generate report

## Report Metrics

- Total revenue
- Revenue by period
- Revenue by client
- Revenue by product
- Revenue trends

## Analysis

- Compare periods
- Identify trends
- Spot patterns
- Forecast future revenue

## Exporting

- Export to PDF
- Export to Excel
- Email report
- Schedule delivery
    `,
    relatedArticles: ['4', '63'],
  },
  '65': {
    id: '65',
    title: 'Expense Reports',
    category: 'Reports',
    readTime: '7 min',
    difficulty: 'Beginner',
    views: 700,
    content: `
# Expense Reports

Track and analyze your business expenses.

## Creating Report

1. Go to **Reports** > **Expenses**
2. Set date range
3. Choose expense categories
4. Generate report

## Expense Categories

- Office supplies
- Travel
- Marketing
- Utilities
- Software
- Other

## Report Details

- Total expenses
- Expenses by category
- Expenses by period
- Expense trends
- Budget comparison

## Analysis

- Identify spending patterns
- Compare to budget
- Find cost savings
- Track expense growth
    `,
    relatedArticles: ['4', '66'],
  },
  '66': {
    id: '66',
    title: 'Profit & Loss Statements',
    category: 'Reports',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 650,
    content: `
# Profit & Loss Statements

Generate comprehensive Profit & Loss (P&L) statements.

## What is a P&L?

A P&L statement shows:
- Revenue (income)
- Expenses (costs)
- Profit (revenue minus expenses)

## Generating P&L

1. Go to **Reports** > **Profit & Loss**
2. Select date range
3. Choose report format
4. Generate report

## Report Sections

- **Revenue**: All income
- **Cost of Goods Sold**: Direct costs
- **Gross Profit**: Revenue minus COGS
- **Operating Expenses**: Business expenses
- **Net Profit**: Final profit

## Analysis

- Gross profit margin
- Operating margin
- Net profit margin
- Period comparisons
- Trend analysis
    `,
    relatedArticles: ['4', '64', '65'],
  },
  '67': {
    id: '67',
    title: 'Client Reports',
    category: 'Reports',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 600,
    content: `
# Client Reports

Analyze client activity and revenue.

## Report Types

- Client revenue report
- Client activity report
- Client payment report
- Client summary report

## Generating

1. Go to **Reports** > **Clients**
2. Select report type
3. Choose clients
4. Set date range
5. Generate

## Metrics

- Revenue per client
- Invoice count
- Payment history
- Average invoice value
- Payment trends

## Insights

- Top clients
- Client growth
- Payment patterns
- Client lifetime value
    `,
    relatedArticles: ['4', '3', '64'],
  },
  '68': {
    id: '68',
    title: 'Invoice Reports',
    category: 'Reports',
    readTime: '9 min',
    difficulty: 'Beginner',
    views: 580,
    content: `
# Invoice Reports

Track invoice status, aging, and collections.

## Report Types

- Invoice status report
- Aging report
- Collections report
- Invoice summary

## Aging Report

Shows invoices by age:
- Current (not due)
- 1-30 days overdue
- 31-60 days overdue
- 61-90 days overdue
- 90+ days overdue

## Status Report

- Draft invoices
- Sent invoices
- Paid invoices
- Overdue invoices
- Cancelled invoices

## Collections

- Outstanding amounts
- Payment trends
- Collection rates
- Average days to pay
    `,
    relatedArticles: ['4', '7', '8'],
  },
  '69': {
    id: '69',
    title: 'Tax Reports',
    category: 'Reports',
    readTime: '12 min',
    difficulty: 'Intermediate',
    views: 550,
    content: `
# Tax Reports

Generate reports for tax filing purposes.

## Tax Report Types

- Sales tax report
- VAT report
- GST report
- Income tax report

## Generating

1. Go to **Reports** > **Tax**
2. Select tax type
3. Set date range
4. Choose format
5. Generate

## Information Included

- Taxable revenue
- Tax collected
- Tax paid
- Net tax liability
- Tax by period

## Exporting

- Export to PDF
- Export to Excel
- Format for tax software
- Include supporting documents
    `,
    relatedArticles: ['4', '11', '66'],
  },
  '70': {
    id: '70',
    title: 'Custom Report Builder',
    category: 'Reports',
    readTime: '15 min',
    difficulty: 'Advanced',
    views: 500,
    content: `
# Custom Report Builder

Create custom reports with specific criteria.

## Building Custom Report

1. Go to **Reports** > **Custom Builder**
2. Select data source
3. Choose fields
4. Set filters
5. Configure grouping
6. Add calculations
7. Save report

## Data Sources

- Invoices
- Clients
- Payments
- Expenses
- Products

## Fields

- Select which fields to include
- Add calculated fields
- Format field display
- Set field order

## Grouping

- Group by date
- Group by client
- Group by category
- Multiple grouping levels

## Calculations

- Sum totals
- Averages
- Counts
- Percentages
- Custom formulas
    `,
    relatedArticles: ['4', '15', '13'],
  },
  '71': {
    id: '71',
    title: 'Exporting Reports',
    category: 'Reports',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 480,
    content: `
# Exporting Reports

Export reports to PDF, Excel, and CSV formats.

## Export Formats

- **PDF**: Best for printing and sharing
- **Excel**: For analysis and manipulation
- **CSV**: For importing to other systems
- **JSON**: For API integration

## Exporting

1. Generate report
2. Click **Export**
3. Choose format
4. Configure options
5. Download

## Export Options

- Include charts
- Include branding
- Page orientation
- Date range
- Filters applied

## Bulk Export

- Export multiple reports
- Schedule exports
- Email exports
- Save to cloud storage
    `,
    relatedArticles: ['4', '14', '55'],
  },
  '72': {
    id: '72',
    title: 'Scheduled Reports',
    category: 'Reports',
    readTime: '8 min',
    difficulty: 'Intermediate',
    views: 450,
    content: `
# Scheduled Reports

Set up automatic report generation and delivery.

## Creating Schedule

1. Generate report
2. Click **Schedule**
3. Set frequency
4. Choose recipients
5. Configure delivery
6. Save schedule

## Frequency Options

- Daily
- Weekly
- Monthly
- Quarterly
- Custom interval

## Delivery Methods

- Email
- Dashboard notification
- Cloud storage
- API webhook

## Recipients

- Your email
- Team members
- Clients
- External emails

## Benefits

- Always up-to-date
- Saves time
- Consistent reporting
- Automated delivery
    `,
    relatedArticles: ['4', '14', '71'],
  },
  '73': {
    id: '73',
    title: 'Dashboard Analytics',
    category: 'Reports',
    readTime: '7 min',
    difficulty: 'Beginner',
    views: 420,
    content: `
# Dashboard Analytics

Understanding the analytics dashboard.

## Dashboard Widgets

- Revenue chart
- Expense chart
- Profit chart
- Invoice status
- Payment trends

## Customization

- Add/remove widgets
- Rearrange layout
- Change chart types
- Set date ranges
- Save layouts

## Real-Time Updates

- Live data
- Automatic refresh
- Real-time metrics
- Current status

## Insights

- Key metrics at a glance
- Quick trends
- Performance indicators
- Action items
    `,
    relatedArticles: ['4', '29', '63'],
  },
  '74': {
    id: '74',
    title: 'Advanced Analytics',
    category: 'Reports',
    readTime: '12 min',
    difficulty: 'Advanced',
    views: 400,
    content: `
# Advanced Analytics

Deep dive into advanced analytics features.

## Advanced Features

- Predictive analytics
- Trend analysis
- Forecasting
- Comparative analysis
- Cohort analysis

## Predictive Analytics

- Revenue forecasting
- Expense prediction
- Cash flow projection
- Growth trends

## Trend Analysis

- Identify patterns
- Spot anomalies
- Compare periods
- Long-term trends

## Forecasting

- Revenue forecasts
- Expense forecasts
- Cash flow forecasts
- Growth projections

## Best Practices

- Use historical data
- Consider seasonality
- Update regularly
- Validate predictions
    `,
    relatedArticles: ['4', '70', '66'],
  },
  // Client Management Articles
  '75': {
    id: '75',
    title: 'Client Information Management',
    category: 'Clients',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 700,
    content: `
# Client Information Management

Organize and manage client details effectively.

## Client Profile

Complete client profile includes:
- Basic information
- Contact details
- Billing address
- Shipping address
- Tax information

## Organizing Information

- Use custom fields
- Add tags
- Assign to groups
- Add notes
- Attach documents

## Keeping Updated

- Regular updates
- Verify contact information
- Update addresses
- Refresh tax IDs
- Maintain notes

## Best Practices

- Keep information current
- Use consistent format
- Add relevant details
- Organize with tags
- Document interactions
    `,
    relatedArticles: ['16', '17', '76'],
  },
  '76': {
    id: '76',
    title: 'Client Export',
    category: 'Clients',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 650,
    content: `
# Client Export

Export client data to various formats.

## Export Formats

- CSV
- Excel
- PDF
- JSON

## Exporting

1. Go to **Clients**
2. Select clients (or all)
3. Click **Export**
4. Choose format
5. Download

## Export Options

- Select fields to export
- Filter before export
- Include custom fields
- Format options

## Use Cases

- Backup client data
- Import to other systems
- Create mailing lists
- Generate reports
    `,
    relatedArticles: ['16', '18', '75'],
  },
  '77': {
    id: '77',
    title: 'Client Communication',
    category: 'Clients',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 600,
    content: `
# Client Communication

Send emails and messages to clients.

## Sending Emails

1. Select client
2. Click **Send Email**
3. Choose template or write custom
4. Add attachments
5. Send

## Email Templates

- Invoice emails
- Payment reminders
- Welcome emails
- Follow-up emails
- Custom templates

## Communication History

- View all communications
- Email thread
- Message history
- Document exchanges

## Best Practices

- Use professional tone
- Personalize messages
- Include clear calls to action
- Track responses
    `,
    relatedArticles: ['16', '49', '3'],
  },
  '78': {
    id: '78',
    title: 'Client Payment History',
    category: 'Clients',
    readTime: '7 min',
    difficulty: 'Beginner',
    views: 580,
    content: `
# Client Payment History

View and track client payment history.

## Viewing History

1. Open client profile
2. Go to **Payment History** tab
3. See all payments
4. Filter by date or amount

## Payment Information

- Payment date
- Amount paid
- Invoice reference
- Payment method
- Status

## Analysis

- Total paid
- Average payment time
- Payment trends
- Outstanding balance

## Exporting

- Export payment history
- Generate statements
- Create reports
    `,
    relatedArticles: ['16', '25', '7'],
  },
  '79': {
    id: '79',
    title: 'Client Notes and Documents',
    category: 'Clients',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 550,
    content: `
# Client Notes and Documents

Add notes and attach documents to clients.

## Adding Notes

1. Open client profile
2. Go to **Notes** tab
3. Click **Add Note**
4. Enter note
5. Save

## Note Types

- General notes
- Meeting notes
- Call notes
- Follow-up reminders
- Internal notes

## Attaching Documents

1. Go to **Documents** tab
2. Click **Upload**
3. Select file
4. Add description
5. Save

## Document Types

- Contracts
- Agreements
- Invoices
- Receipts
- Other files

## Organization

- Categorize notes
- Tag documents
- Search notes
- Filter documents
    `,
    relatedArticles: ['16', '75'],
  },
  '80': {
    id: '80',
    title: 'Client Activity Timeline',
    category: 'Clients',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 520,
    content: `
# Client Activity Timeline

Track all client interactions and activities.

## Timeline View

- Chronological activity list
- All interactions
- Invoice history
- Payment history
- Communication history

## Activity Types

- Invoice created
- Invoice sent
- Invoice paid
- Payment received
- Email sent
- Note added
- Document uploaded

## Filtering

- Filter by activity type
- Filter by date range
- Search timeline
- Export timeline

## Benefits

- Complete client history
- Easy reference
- Track interactions
- Identify patterns
    `,
    relatedArticles: ['16', '77', '78'],
  },
  '81': {
    id: '81',
    title: 'Bulk Client Operations',
    category: 'Clients',
    readTime: '9 min',
    difficulty: 'Intermediate',
    views: 500,
    content: `
# Bulk Client Operations

Perform actions on multiple clients at once.

## Bulk Actions

- Send emails
- Apply tags
- Assign to groups
- Export data
- Archive clients
- Update fields

## Performing Bulk Actions

1. Select multiple clients
2. Click **Bulk Actions**
3. Choose action
4. Configure options
5. Execute

## Use Cases

- Send newsletter to all clients
- Tag clients by category
- Export client list
- Archive inactive clients
- Update payment terms

## Best Practices

- Review selection carefully
- Test with small group first
- Verify results
- Keep backups
    `,
    relatedArticles: ['16', '17', '76'],
  },
  '82': {
    id: '82',
    title: 'Client Custom Fields',
    category: 'Clients',
    readTime: '10 min',
    difficulty: 'Intermediate',
    views: 480,
    content: `
# Client Custom Fields

Add custom fields to client records.

## Creating Custom Fields

1. Go to **Settings** > **Client Fields**
2. Click **Add Field**
3. Configure field:
   - Field name
   - Field type
   - Required/Optional
   - Default value
4. Save

## Field Types

- Text
- Number
- Date
- Dropdown
- Checkbox
- File upload

## Using Custom Fields

- Add to client forms
- Display in client list
- Filter by custom fields
- Export custom fields

## Best Practices

- Use clear field names
- Choose appropriate types
- Set defaults when helpful
- Keep fields organized
    `,
    relatedArticles: ['16', '75'],
  },
  '83': {
    id: '83',
    title: 'Client Search and Filters',
    category: 'Clients',
    readTime: '6 min',
    difficulty: 'Beginner',
    views: 460,
    content: `
# Client Search and Filters

Search and filter your client database.

## Search

- Quick search by name
- Search by email
- Search by company
- Search by phone
- Full-text search

## Filters

- By group
- By tag
- By status
- By custom fields
- By date added

## Advanced Search

- Multiple criteria
- Combine filters
- Save search
- Export results

## Tips

- Use tags for quick filtering
- Save frequent searches
- Use groups for organization
- Combine search and filters
    `,
    relatedArticles: ['16', '17', '75'],
  },
  '84': {
    id: '84',
    title: 'Client Archiving',
    category: 'Clients',
    readTime: '5 min',
    difficulty: 'Beginner',
    views: 440,
    content: `
# Client Archiving

Archive inactive clients to keep database clean.

## When to Archive

- Client is no longer active
- Project completed
- Client requests removal
- Long-term inactive

## Archiving

1. Select client(s)
2. Click **Archive**
3. Confirm
4. Client moved to archive

## Viewing Archived

- Go to **Clients** > **Archived**
- View archived clients
- Search archived
- Restore if needed

## Restoring

1. Open archived client
2. Click **Restore**
3. Client back in active list

## Benefits

- Cleaner client list
- Better organization
- Faster loading
- Easier navigation
    `,
    relatedArticles: ['16', '62'],
  },
  '85': {
    id: '85',
    title: 'Client Merge',
    category: 'Clients',
    readTime: '7 min',
    difficulty: 'Intermediate',
    views: 420,
    content: `
# Client Merge

Merge duplicate client records.

## When to Merge

- Duplicate entries
- Same client, different info
- Data consolidation

## Merging Process

1. Select clients to merge
2. Click **Merge**
3. Choose primary client
4. Review merged data
5. Confirm merge

## What Gets Merged

- Client information
- Invoice history
- Payment history
- Notes and documents
- All related data

## Best Practices

- Review before merging
- Choose best data source
- Verify merged result
- Keep backup
    `,
    relatedArticles: ['16', '75'],
  },
  '86': {
    id: '86',
    title: 'Client Permissions',
    category: 'Clients',
    readTime: '9 min',
    difficulty: 'Intermediate',
    views: 400,
    content: `
# Client Permissions

Manage client access and permissions.

## Permission Types

- View invoices
- Make payments
- Download documents
- View reports
- Update profile

## Setting Permissions

1. Open client profile
2. Go to **Permissions**
3. Enable/disable permissions
4. Save

## Client Portal Access

- Enable portal access
- Set portal permissions
- Configure portal features
- Customize portal

## Team Permissions

- Who can view client
- Who can edit client
- Who can delete client
- Access restrictions
    `,
    relatedArticles: ['16', '56'],
  },
  '87': {
    id: '87',
    title: 'Client Reports',
    category: 'Clients',
    readTime: '8 min',
    difficulty: 'Beginner',
    views: 380,
    content: `
# Client Reports

Generate reports on client activity.

## Report Types

- Client list
- Client revenue
- Client activity
- Client summary

## Generating

1. Go to **Reports** > **Clients**
2. Select report type
3. Choose clients
4. Set date range
5. Generate

## Report Content

- Client information
- Revenue data
- Invoice count
- Payment history
- Activity summary

## Exporting

- Export to PDF
- Export to Excel
- Email report
- Schedule delivery
    `,
    relatedArticles: ['67', '4', '16'],
  },
  '88': {
    id: '88',
    title: 'Client API Integration',
    category: 'Clients',
    readTime: '15 min',
    difficulty: 'Advanced',
    views: 350,
    content: `
# Client API Integration

Integrate client data with external systems.

## API Endpoints

- Get clients
- Create client
- Update client
- Delete client
- Search clients

## Authentication

- API key required
- OAuth support
- Rate limiting
- Security best practices

## Use Cases

- Sync with CRM
- Import from other systems
- Custom integrations
- Automated workflows

## Documentation

- Full API documentation
- Code examples
- Authentication guide
- Rate limits
    `,
    relatedArticles: ['44', '18', '16'],
  },
};

export default function ArticlePage() {
  const params = useParams();
  const router = useRouter();
  const articleId = params.articleId as string;
  const article = ARTICLES[articleId];

  if (!article) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold mb-4">Article Not Found</h1>
          <p className="text-muted-foreground mb-6">The article you're looking for doesn't exist.</p>
          <Button asChild>
            <Link href="/help-center">Back to Help Center</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Parse markdown-like content (simplified - in production, use a markdown parser)
  const renderContent = (content: string) => {
    const lines = content.split('\n');
    const elements: JSX.Element[] = [];
    let currentList: string[] = [];
    let listType: 'ul' | 'ol' | null = null;

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      if (trimmed.startsWith('# ')) {
        elements.push(<h1 key={index} className="text-3xl font-bold mt-8 mb-4">{trimmed.substring(2)}</h1>);
      } else if (trimmed.startsWith('## ')) {
        elements.push(<h2 key={index} className="text-2xl font-semibold mt-6 mb-3">{trimmed.substring(3)}</h2>);
      } else if (trimmed.startsWith('### ')) {
        elements.push(<h3 key={index} className="text-xl font-semibold mt-4 mb-2">{trimmed.substring(4)}</h3>);
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        currentList.push(trimmed.substring(2));
        listType = 'ul';
      } else if (trimmed.match(/^\d+\. /)) {
        currentList.push(trimmed.replace(/^\d+\. /, ''));
        listType = 'ol';
      } else {
        if (currentList.length > 0) {
          const ListTag = listType === 'ol' ? 'ol' : 'ul';
          elements.push(
            <ListTag key={`list-${index}`} className="list-disc list-inside space-y-1 mb-4 ml-4">
              {currentList.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ListTag>
          );
          currentList = [];
          listType = null;
        }
        if (trimmed) {
          // Handle links
          const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
          let processedText = trimmed;
          const links: Array<{ text: string; href: string; index: number; length: number }> = [];
          let match;
          let linkIndex = 0;

          while ((match = linkRegex.exec(trimmed)) !== null) {
            links.push({
              text: match[1],
              href: match[2],
              index: match.index,
              length: match[0].length
            });
          }

          if (links.length > 0) {
            let lastIndex = 0;
            const parts: (string | JSX.Element)[] = [];
            links.forEach((link, i) => {
              if (link.index > lastIndex) {
                parts.push(trimmed.substring(lastIndex, link.index));
              }
              parts.push(
                <Link key={`link-${i}`} href={link.href} className="text-blue-600 hover:underline">
                  {link.text}
                </Link>
              );
              lastIndex = link.index + link.length;
            });
            if (lastIndex < trimmed.length) {
              parts.push(trimmed.substring(lastIndex));
            }
            elements.push(<p key={index} className="mb-4">{parts}</p>);
          } else {
            elements.push(<p key={index} className="mb-4">{trimmed}</p>);
          }
        }
      }
    });

    if (currentList.length > 0) {
      const ListTag = listType === 'ol' ? 'ol' : 'ul';
      elements.push(
        <ListTag key="list-final" className="list-disc list-inside space-y-1 mb-4 ml-4">
          {currentList.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ListTag>
      );
    }

    return elements;
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div className="flex items-center gap-2 mb-4">
          <Badge variant="outline">{article.category}</Badge>
          <Badge variant="outline">{article.difficulty}</Badge>
          <div className="flex items-center gap-1 text-sm text-muted-foreground ml-auto">
            <Clock className="h-4 w-4" />
            {article.readTime}
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Eye className="h-4 w-4" />
            {article.views.toLocaleString()} views
          </div>
        </div>
        <h1 className="text-4xl font-bold mb-4">{article.title}</h1>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="prose prose-slate max-w-none">
            {renderContent(article.content)}
          </div>
        </CardContent>
      </Card>

      {article.relatedArticles && article.relatedArticles.length > 0 && (
        <Card className="mt-8">
          <CardContent className="pt-6">
            <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
              <BookOpen className="h-6 w-6" />
              Related Articles
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {article.relatedArticles
                .filter((relatedId, index, self) => self.indexOf(relatedId) === index) // Remove duplicates
                .map((relatedId, index) => {
                  const related = ARTICLES[relatedId];
                  if (!related) return null;
                  return (
                    <Link key={`${relatedId}-${index}`} href={`/help-center/article/${relatedId}`}>
                      <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                        <h3 className="font-semibold mb-1">{related.title}</h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Badge variant="outline" className="text-xs">{related.category}</Badge>
                          <span>{related.readTime}</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-between mt-8 pt-8 border-t">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Help Center
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <ThumbsUp className="h-4 w-4 mr-2" />
            Helpful
          </Button>
          <Button variant="outline" size="sm">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        </div>
      </div>
    </div>
  );
}

