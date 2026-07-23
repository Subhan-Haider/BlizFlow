const fs = require('fs');
const path = require('path');

function replaceInFile(filePath, regexStr, replacement) {
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    const newContent = content.replace(regexStr, replacement);
    if (content !== newContent) {
      fs.writeFileSync(filePath, newContent);
      console.log(`Replaced in ${filePath}`);
    }
  }
}

// Global Search
replaceInFile(
  path.join(__dirname, '..', 'src/components/GlobalSearch.tsx'),
  /\{\s*label:\s*'AI Tools'[^}]+\},?\s*/g,
  ''
);

// HeroSection
replaceInFile(
  path.join(__dirname, '..', 'src/components/professional/HeroSection.tsx'),
  /AI-Powered/g,
  'Advanced'
);
replaceInFile(
  path.join(__dirname, '..', 'src/components/professional/HeroSection.tsx'),
  /AI-enhanced/g,
  'feature-rich'
);

// Footer
replaceInFile(
  path.join(__dirname, '..', 'src/components/Footer.tsx'),
  /AI-powered/g,
  'Advanced'
);

// Landing page (page.tsx)
replaceInFile(
  path.join(__dirname, '..', 'src/app/page.tsx'),
  /AI-powered/gi,
  'Automated'
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/page.tsx'),
  /AI-Powered/g,
  'Advanced'
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/page.tsx'),
  /AI Assistant/g,
  'Smart Assistant'
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/page.tsx'),
  /Let AI automate/g,
  'Let our tools automate'
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/page.tsx'),
  /AI:\s*✓/g,
  'System: ✓'
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/page.tsx'),
  /Advanced AI features/g,
  'Advanced automation features'
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/page.tsx'),
  /\{ icon: Bot, title: 'Smart Assistant', description: 'Automate workflows with intelligent automation', color: 'from-indigo-500 to-indigo-600' \},/g,
  ''
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/page.tsx'),
  /\{ title: 'Intelligent AI Automation', description: 'Get business insights, automate tasks, and make data-driven decisions', icon: Bot, color: 'text-pink-600' \},/g,
  ''
);

// Pricing
replaceInFile(
  path.join(__dirname, '..', 'src/app/pricing/page.tsx'),
  /AI Assistant/g,
  'Smart Assistant'
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/pricing/page.tsx'),
  /Advanced AI features/g,
  'Advanced automation features'
);

// Features
replaceInFile(
  path.join(__dirname, '..', 'src/app/features/page.tsx'),
  /Attendance AI/g,
  'Smart Attendance'
);
replaceInFile(
  path.join(__dirname, '..', 'src/app/features/page.tsx'),
  /real-time AI processing/g,
  'real-time processing'
);

// Store Description
const storePath = path.join(__dirname, '..', 'src/app/store/[ownerId]/[slug]/page.tsx');
replaceInFile(storePath, /✨ AI Optimized Description/g, '✨ Optimized Description');
replaceInFile(storePath, /Generating AI Summary\.\.\./g, 'Generating Summary...');
replaceInFile(storePath, /Local AI Description Component/g, 'Description Component');

// Subscriptions & Features
replaceInFile(
  path.join(__dirname, '..', 'src/services/subscriptionVisibilityService.ts'),
  /AI Assistant/g,
  'Smart Assistant'
);
replaceInFile(
  path.join(__dirname, '..', 'src/services/subscriptionVisibilityService.ts'),
  /Advanced AI/g,
  'Advanced Automation'
);

replaceInFile(
  path.join(__dirname, '..', 'src/services/subscriptionService.ts'),
  /AI Assistant/g,
  'Smart Assistant'
);
replaceInFile(
  path.join(__dirname, '..', 'src/services/subscriptionService.ts'),
  /Advanced AI features/g,
  'Advanced Automation features'
);

replaceInFile(
  path.join(__dirname, '..', 'src/services/featureManagementService.ts'),
  /Advanced AI Features/g,
  'Advanced Automation Features'
);
replaceInFile(
  path.join(__dirname, '..', 'src/services/featureManagementService.ts'),
  /AI-powered/gi,
  'Automated'
);
replaceInFile(
  path.join(__dirname, '..', 'src/services/featureManagementService.ts'),
  /category:\s*'AI'/g,
  "category: 'Automation'"
);

// Route Permissions
replaceInFile(
  path.join(__dirname, '..', 'src/lib/routePermissions.ts'),
  /\/\/\s*AI & Automation/g,
  '// Automation'
);
