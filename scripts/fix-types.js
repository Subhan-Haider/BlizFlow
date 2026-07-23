const fs = require('fs');
const path = require('path');

const filesToClean = [
  'src/app/(app)/admin/backup/page.tsx',
  'src/app/(app)/backup/page.tsx',
  'src/app/(app)/settings/backup-restore/page.tsx'
];

filesToClean.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Fix storage info types
    content = content.replace(/\{\s*totalSpace:\s*0,\s*usedSpace:\s*0,\s*availableSpace:\s*0\s*\}/g, '{ used: 0, total: 0, percentage: 0 }');
    
    // Fix backupList implicitly any[]
    content = content.replace(/const\s+backupList\s*=\s*\[\];/g, 'const backupList: any[] = [];');
    
    fs.writeFileSync(filePath, content);
    console.log(`Fixed types in ${file}`);
  }
});
