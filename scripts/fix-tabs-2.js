const fs = require('fs');
const path = require('path');

const componentsDir = path.join(__dirname, '..', 'src', 'components', 'admin');
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('Tab.tsx'));

files.forEach(file => {
  const targetPath = path.join(componentsDir, file);
  let content = fs.readFileSync(targetPath, 'utf8');

  // Strip checkSuperAdmin entirely
  content = content.replace(/const checkSuperAdmin = async \(\) => \{[\s\S]*?^  \};\n/gm, '');
  content = content.replace(/checkSuperAdmin\(\);\n?/g, '');
  content = content.replace(/import superAdminService from '@\/services\/superAdminService';\n?/g, '');
  content = content.replace(/const \[isSuperAdmin, setIsSuperAdmin\] = useState\(false\);\n?/g, '');
  
  // Also if (!isSuperAdmin) { ... } return early
  content = content.replace(/if \(!isSuperAdmin\) \{[\s\S]*?^  \}\n/gm, '');
  content = content.replace(/if \(!isSuperAdmin\) return;\n?/g, '');
  
  // Router usage in any form
  content = content.replace(/import \{ useRouter \} from 'next\/navigation';\n?/g, '');
  content = content.replace(/const router = useRouter\(\);\n?/g, '');
  content = content.replace(/onClick=\{\(\) => router\.push\('\/admin'\)\}/g, '');

  fs.writeFileSync(targetPath, content);
  console.log(`Fixed ${file}`);
});
