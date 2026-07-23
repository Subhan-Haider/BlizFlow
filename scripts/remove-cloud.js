const fs = require('fs');
const path = require('path');

const filesToClean = [
  'src/app/(app)/admin/backup/page.tsx',
  'src/app/(app)/admin/cloud-storage/page.tsx',
  'src/app/(app)/admin/integrations/page.tsx',
  'src/app/(app)/backup/page.tsx',
  'src/app/(app)/settings/backup-restore/page.tsx',
  'src/app/(app)/settings/integrations/page.tsx'
];

filesToClean.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Remove imports
    content = content.replace(/import\s+googleDriveService\s+from\s+['"][^'"]+['"];?\n?/g, '');
    content = content.replace(/import\s+dropboxService\s+from\s+['"][^'"]+['"];?\n?/g, '');
    content = content.replace(/import\s+oneDriveService\s+from\s+['"][^'"]+['"];?\n?/g, '');

    // Replace googleDriveService.isConnected() with false
    content = content.replace(/await\s+googleDriveService\.isConnected\([^)]*\)/g, 'false');
    content = content.replace(/await\s+dropboxService\.isConnected\([^)]*\)/g, 'false');
    content = content.replace(/await\s+oneDriveService\.isConnected\([^)]*\)/g, 'false');
    
    // Replace authUrls
    content = content.replace(/googleDriveService\.getAuthUrl\(\)/g, '""');
    content = content.replace(/dropboxService\.getAuthUrl\(\)/g, '""');
    content = content.replace(/oneDriveService\.getAuthUrl\(\)/g, '""');

    // Replace disconnects
    content = content.replace(/await\s+googleDriveService\.disconnect\([^)]*\)/g, 'true');
    content = content.replace(/await\s+dropboxService\.disconnect\([^)]*\)/g, 'true');
    content = content.replace(/await\s+oneDriveService\.disconnect\([^)]*\)/g, 'true');

    // Replace getStorageInfo
    content = content.replace(/await\s+googleDriveService\.getStorageInfo\([^)]*\)/g, '{ totalSpace: 0, usedSpace: 0, availableSpace: 0 }');
    
    // Replace listBackups
    content = content.replace(/await\s+googleDriveService\.listBackups\([^)]*\)/g, '[]');
    
    // Replace createBackup
    content = content.replace(/await\s+googleDriveService\.createBackup\([^)]*\)/g, 'null');
    
    // Replace downloadBackup
    content = content.replace(/await\s+googleDriveService\.downloadBackup\([^)]*\)/g, 'null');
    
    // Replace deleteBackup
    content = content.replace(/await\s+googleDriveService\.deleteBackup\([^)]*\)/g, 'false');

    // Remove from array definitions
    content = content.replace(/\{\s*id:\s*['"]google-drive['"][^}]+\},?\n?/g, '');
    content = content.replace(/\{\s*id:\s*['"]dropbox['"][^}]+\},?\n?/g, '');
    content = content.replace(/\{\s*id:\s*['"]onedrive['"][^}]+\},?\n?/g, '');
    
    // Fix type literal in cloud-storage
    content = content.replace(/'google-drive' \| 'aws-s3' \| 'dropbox' \| 'onedrive'/g, "'aws-s3'");
    
    fs.writeFileSync(filePath, content);
    console.log(`Cleaned ${file}`);
  }
});
