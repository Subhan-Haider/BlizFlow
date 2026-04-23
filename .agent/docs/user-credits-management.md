# User Credits Management System

## Overview
Complete system for managing user account credits with automatic prevention of incorrect credit creation and admin UI for manual management.

## Features Implemented

### 1. ✅ Admin UI for Credit Management
**Location:** `/admin/user-credits`

**Features:**
- View all users and their credit balances
- Search users by email or ID
- See platform-wide statistics:
  - Total credits across all users
  - Number of users with credits
  - Total user count
- Set specific credit amount for any user
- Reset user credits to $0
- Real-time updates

**Access:** Super Admin only

### 2. ✅ Automatic Credit Prevention
**Fixed in:** `subscriptionService.ts`

**What was fixed:**
- Automatic subscription price updates when admin changes pricing
- System now updates prices WITHOUT creating credits
- Credits only created for legitimate cases:
  - User downgrades (e.g., Premium → Basic)
  - User switches billing cycle (e.g., Monthly → Yearly)
  - Manual admin adjustment

**What won't create credits anymore:**
- ❌ Admin changing plan pricing
- ❌ System updating subscription prices

### 3. ✅ New Admin Functions

**`setUserCredit(userId, amount)`**
```typescript
// Set user credit to specific amount
await subscriptionService.setUserCredit('user123', 50.00);
```

**`resetUserCredit(userId)`**
```typescript
// Reset user credit to $0
await subscriptionService.resetUserCredit('user123');
```

**`updatePlanPricing(plan, monthlyPrice, yearlyPrice)`**
```typescript
// Update plan pricing and all active subscriptions
const result = await subscriptionService.updatePlanPricing('premium', 99, 990);
console.log(`Updated ${result.updatedSubscriptions} subscriptions`);
```

## How to Use

### Access Admin UI
1. Login as Super Admin
2. Navigate to `/admin/user-credits`
3. View all users and their credits
4. Click on any user to edit their credits
5. Enter new amount and click "Set Credit"
6. Or click "Reset to $0" for quick reset

### Fix Incorrect Credits
**For the $1280.01 issue:**
1. Go to `/admin/user-credits`
2. Search for the affected user
3. Click "Reset to $0" button
4. Confirm the action
5. Credit will be reset immediately

### Update Plan Pricing (Safe)
When you update plan pricing as admin:
1. System updates the plan in database
2. System finds all active subscriptions with that plan
3. System updates their prices automatically
4. **NO credits are created** (fixed!)
5. Users see new price on next page load

## Technical Details

### Credit Creation Logic
Credits are ONLY created when:
1. **Downgrade:** User moves to cheaper plan
   - Calculates unused time value
   - Adds as credit
   
2. **Billing Cycle Change:** User switches Monthly ↔ Yearly
   - Calculates unused time on current cycle
   - Adds as credit for new cycle

3. **Manual Admin Action:** Admin sets credit via UI
   - Direct database update
   - No automatic calculation

### Price Display Logic
**Billing page now shows:**
- Current plan price from database (not stored price)
- Updates immediately when admin changes pricing
- Calculates "Next Invoice" as: `Current Price - Available Credits`

### Database Structure
**User Document (`users/{userId}`):**
```json
{
  "credits": 0.00,
  "currentPlan": "premium",
  "email": "user@example.com"
}
```

**Subscription Document (`users/{userId}/subscriptions/{subId}`):**
```json
{
  "plan": "premium",
  "billing": "monthly",
  "price": 149,
  "status": "active"
}
```

## Testing

### Test Credit Management
1. Create test user
2. Go to `/admin/user-credits`
3. Set credit to $50
4. Verify shows in billing page
5. Reset to $0
6. Verify shows $0 in billing page

### Test Price Update
1. Go to admin pricing page
2. Change Premium Monthly: $149 → $99
3. Check user's billing page
4. Should show $99 (not $149)
5. Check user's credits
6. Should NOT have increased

## Troubleshooting

### User has incorrect credits
**Solution:** Use admin UI to reset or adjust

### Credits not applying at checkout
**Check:** 
- User has credits in database
- Checkout page is fetching credits
- Credits are being subtracted from final price

### Price not updating after admin change
**Check:**
- Plan pricing updated in database
- Billing page fetching current prices (not stored)
- Browser cache cleared

## Security

- ✅ Super Admin only access
- ✅ Confirmation dialogs for destructive actions
- ✅ Input validation (no negative credits)
- ✅ Audit trail via updatedAt timestamps
- ✅ Error handling and user feedback

## Future Enhancements

Possible additions:
- Credit transaction history
- Bulk credit operations
- Credit expiration dates
- Credit usage analytics
- Email notifications for credit changes
