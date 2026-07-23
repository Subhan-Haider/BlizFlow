const fs = require('fs');
const path = require('path');

const componentsDir = path.join(__dirname, '..', 'src', 'components', 'admin');
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('Tab.tsx'));

files.forEach(file => {
  const targetPath = path.join(componentsDir, file);
  let content = fs.readFileSync(targetPath, 'utf8');

  // Strip checkSuperAdmin
  content = content.replace(/const checkSuperAdmin = async \(\) => \{[^]*?^\s*\};\n?/gm, '');
  
  // Strip useEffect that calls it or loadPromoCodes with isSuperAdmin dependency
  content = content.replace(/useEffect\(\(\) => \{\n\s*if \(isSuperAdmin\) \{\n\s*loadPromoCodes\(\);\n\s*\}\n\s*\}, \[isSuperAdmin\]\);\n?/g, '');
  content = content.replace(/useEffect\(\(\) => \{\n\s*if \(isSuperAdmin\) \{\n\s*loadSubscriptions\(\);\n\s*\}\n\s*\}, \[isSuperAdmin\]\);\n?/g, '');
  
  // PromoCodes specific: it might have `if (!isSuperAdmin) { return <Card>...</Card> }`
  content = content.replace(/if \(!isSuperAdmin\) \{[^]*?^\s*\}[ \t]*\n?/gm, '');
  
  content = content.replace(/import superAdminService from '@\/services\/superAdminService';\n?/g, '');
  content = content.replace(/const \[isSuperAdmin, setIsSuperAdmin\] = useState\(false\);\n?/g, '');
  content = content.replace(/import \{ useRouter \} from 'next\/navigation';\n?/g, '');
  content = content.replace(/const router = useRouter\(\);\n?/g, '');
  content = content.replace(/checkSuperAdmin\(\);\n?/g, '');

  fs.writeFileSync(targetPath, content);
  console.log(`Fixed ${file}`);
});
