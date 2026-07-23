const fs = require('fs');
const path = require('path');

const componentsDir = path.join(__dirname, '..', 'src', 'components', 'admin');
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('Tab.tsx'));

files.forEach(file => {
  const targetPath = path.join(componentsDir, file);
  let content = fs.readFileSync(targetPath, 'utf8');

  // Remove checkSuperAdmin
  content = content.replace(/const checkSuperAdmin = async \(\) => \{[\s\S]*?\}\n\s*};\n?/g, '');
  content = content.replace(/checkSuperAdmin\(\);\n?/g, '');
  content = content.replace(/import superAdminService from '@\/services\/superAdminService';\n?/g, '');
  content = content.replace(/const \[isSuperAdmin, setIsSuperAdmin\] = useState\(false\);\n?/g, '');

  // Remove `if (!isSuperAdmin) { ... }` block
  content = content.replace(/if \(!isSuperAdmin\) \{[\s\S]*?return \([\s\S]*?\);\n  \}\n/g, '');

  // Remove router imports and usages
  content = content.replace(/import \{ useRouter \} from 'next\/navigation';\n?/g, '');
  content = content.replace(/const router = useRouter\(\);\n?/g, '');

  // Remove Link back button area fully
  content = content.replace(/<Link href="\/admin">[\s\S]*?<\/Link>\n?/g, '');
  content = content.replace(/import Link from 'next\/link';\n?/g, '');
  
  // Remove unused isSuperAdmin if it's somewhere else
  content = content.replace(/if \(!isSuperAdmin\) return;\n/g, '');

  fs.writeFileSync(targetPath, content);
  console.log(`Fixed ${file}`);
});
