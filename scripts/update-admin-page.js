const fs = require('fs');
const path = require('path');

const adminPagePath = path.join(__dirname, '..', 'src', 'app', '(app)', 'admin', 'page.tsx');
let content = fs.readFileSync(adminPagePath, 'utf8');

// Inject imports
const importsToInject = `
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FeaturesTab } from "@/components/admin/FeaturesTab";
import { ContentTab } from "@/components/admin/ContentTab";
import { PromoCodesTab } from "@/components/admin/PromoCodesTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { RevenueTab } from "@/components/admin/RevenueTab";
import { InvoiceThemesTab } from "@/components/admin/InvoiceThemesTab";
import { SubscriptionsTab } from "@/components/admin/SubscriptionsTab";
import { FreeSubscriptionTab } from "@/components/admin/FreeSubscriptionTab";
import { SubscriptionLimitsTab } from "@/components/admin/SubscriptionLimitsTab";
import { SubscriptionVisibilityTab } from "@/components/admin/SubscriptionVisibilityTab";
`;

if (!content.includes('import { Tabs')) {
  const lastImportIndex = content.lastIndexOf('import ');
  const insertIndex = content.indexOf('\n', lastImportIndex) + 1;
  content = content.slice(0, insertIndex) + importsToInject + content.slice(insertIndex);
}

// Wrap with Tabs
// We will replace the `{/* Quick Actions */}` block with the TabsContent, and wrap the Stats and Users with `TabsContent value="users"`
const statsStartIndex = content.indexOf('{/* Stats */}');
const usersEndIndex = content.lastIndexOf('</div>\n    </div>\n  );\n}');

const quickActionsIndex = content.indexOf('{/* Quick Actions */}');
if (quickActionsIndex !== -1) {
  // Find where the Quick Actions grid ends by finding the next section, which is the Users Table section
  const usersTableIndex = content.indexOf('          <Card className="col-span-full shadow-md">');
  if (usersTableIndex !== -1) {
    // Delete the Quick actions grid entirely
    content = content.slice(0, quickActionsIndex) + content.slice(usersTableIndex);
  }
}

// Now wrap stats and users with tabs
const newStatsStartIndex = content.indexOf('{/* Stats */}');
const endOfContainerIndex = content.lastIndexOf('</div>\n    </div>\n  );\n}');

if (newStatsStartIndex !== -1) {
  const beforeStats = content.slice(0, newStatsStartIndex);
  const afterStats = content.slice(newStatsStartIndex, endOfContainerIndex);
  const endOfFile = content.slice(endOfContainerIndex);

  const tabsWrapperStart = `
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="mb-6 flex flex-wrap gap-2 h-auto p-1 bg-muted rounded-xl">
            <TabsTrigger value="users" className="rounded-lg">Users & Roles</TabsTrigger>
            <TabsTrigger value="features" className="rounded-lg">Features</TabsTrigger>
            <TabsTrigger value="content" className="rounded-lg">Content</TabsTrigger>
            <TabsTrigger value="promo-codes" className="rounded-lg">Promo Codes</TabsTrigger>
            <TabsTrigger value="subscriptions" className="rounded-lg">Subscriptions</TabsTrigger>
            <TabsTrigger value="free-subscription" className="rounded-lg">Free Tier</TabsTrigger>
            <TabsTrigger value="plan-visibility" className="rounded-lg">Plan Visibility</TabsTrigger>
            <TabsTrigger value="subscription-limits" className="rounded-lg">Limits</TabsTrigger>
            <TabsTrigger value="themes" className="rounded-lg">Invoice Themes</TabsTrigger>
            <TabsTrigger value="revenue" className="rounded-lg">Revenue</TabsTrigger>
            <TabsTrigger value="settings" className="rounded-lg">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-6 m-0">
  `;

  const tabsWrapperEnd = `
          </TabsContent>

          <TabsContent value="features" className="m-0">
            <FeaturesTab user={user} />
          </TabsContent>
          <TabsContent value="content" className="m-0">
            <ContentTab user={user} />
          </TabsContent>
          <TabsContent value="promo-codes" className="m-0">
            <PromoCodesTab user={user} />
          </TabsContent>
          <TabsContent value="subscriptions" className="m-0">
            <SubscriptionsTab user={user} />
          </TabsContent>
          <TabsContent value="free-subscription" className="m-0">
            <FreeSubscriptionTab user={user} />
          </TabsContent>
          <TabsContent value="plan-visibility" className="m-0">
            <SubscriptionVisibilityTab user={user} />
          </TabsContent>
          <TabsContent value="subscription-limits" className="m-0">
            <SubscriptionLimitsTab user={user} />
          </TabsContent>
          <TabsContent value="themes" className="m-0">
            <InvoiceThemesTab user={user} />
          </TabsContent>
          <TabsContent value="revenue" className="m-0">
            <RevenueTab user={user} />
          </TabsContent>
          <TabsContent value="settings" className="m-0">
            <SettingsTab user={user} />
          </TabsContent>
        </Tabs>
  `;

  // We only want to wrap this once!
  if (!content.includes('<Tabs defaultValue="users"')) {
    content = beforeStats + tabsWrapperStart + afterStats + tabsWrapperEnd + endOfFile;
  }
}

fs.writeFileSync(adminPagePath, content);
console.log('Updated admin page');
