# Desktop interaction research

Keep the website’s emerald actions, slate surfaces, Inter typography, Lucide icons and familiar module names. The following recommendations draw on vendor documentation. They are design targets, not a certification that these features or third-party applications have been tested.

| Official reference | Desktop pattern | Application to BlizFlow |
| --- | --- | --- |
| [Microsoft Excel and Office](https://support.microsoft.com/en-us/office/foundations-experiences/customize-the-ribbon-in-office) | Users can rearrange command groups and customize quick access. | Keep New, Find and Print within reach. Offer a reset option for toolbar changes. |
| [Microsoft Word](https://support.microsoft.com/en-gb/word/use-the-navigation-pane-in-word) | A navigation pane jumps to headings and pages. | Group modules under familiar headings and let search jump directly to an invoice or client. |
| [Microsoft Outlook](https://support.microsoft.com/en-us/outlook/use-and-configure-the-reading-pane-to-preview-messages-in-outlook) | The reading pane can sit to the right or below the list. | Preview selected invoices beside wide lists. Move the preview below the list at narrow widths. Preserve the selection and scroll position. |
| [Visual Studio Code](https://code.visualstudio.com/docs/configure/custom-layout) | The editor layout and surrounding panels can change independently. | Offer a single reset layout command and keep keyboard access when toolbars are hidden. |
| [Adobe Photoshop](https://helpx.adobe.com/photoshop/desktop/get-started/learn-the-basics/workspace-overview.html) | Document, tools and panels have distinct roles. | Reserve the center for an invoice preview with contextual controls for fonts, branding and line items. |
| [Figma Desktop](https://help.figma.com/hc/en-us/articles/5601429983767-Guide-to-the-Figma-desktop-app) | A file browser and tab overflow controls help organize open work. | Keep the dashboard reachable and offer a searchable list of open tabs when space runs out. |
| [Notion Desktop](https://www.notion.com/help/notion-for-desktop) | Tabs share one running workspace and a persistent sidebar. | Keep local navigation lightweight. Open independent windows when a user compares workspaces across monitors. |
| [Discord Desktop](https://support.discord.com/hc/en-us/articles/207260127-How-to-Change-Discord-Color-Themes-and-Customize-Appearance-Settings) | Theme, density and text size can be adjusted independently. | Let the cashier increase text size without forcing the same density as report tables. |

## Verification priorities

1. At 900 × 620 and at 150% Windows scaling, confirm toolbar controls and dialog actions stay reachable. Verify title-bar controls, resizing, long business names and tab overflow.
2. Complete a sale by keyboard. Confirm the scanner field retains input focus, confirmation shows the amount and currency, and switching windows cannot submit twice.
3. Test large text, high contrast, dark mode and reduced motion. Check focus after closing a dialog and verify error text remains readable without relying on color.
4. Verify print preview with long invoices, page breaks and mixed currencies. Confirm the PDF excludes the navigation shell and never clips totals.

The references document interaction patterns across different product versions. This review did not involve installing those eight applications or benchmarking them. BlizFlow should use its own assets and labels.
