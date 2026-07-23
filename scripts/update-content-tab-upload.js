const fs = require('fs');
const path = require('path');

const contentTabPath = path.join(__dirname, '..', 'src', 'components', 'admin', 'ContentTab.tsx');
let content = fs.readFileSync(contentTabPath, 'utf8');

// 1. Add imports for LootopsStorageService and lucide Upload icon
if (!content.includes('import { Upload }')) {
  content = content.replace("import { FileText, ArrowLeft, Save, Image, Globe, Mail } from 'lucide-react';", "import { FileText, ArrowLeft, Save, Image, Globe, Mail, Upload } from 'lucide-react';");
}
if (!content.includes('LootopsStorageService')) {
  const importsToInject = `import { LootopsStorageService } from '@/services/lootopsStorageService';\n`;
  content = content.replace("import { db } from '@/firebase';", "import { db } from '@/firebase';\n" + importsToInject);
}

// 2. Add handleFileUpload function inside ContentTab
if (!content.includes('handleFileUpload')) {
  const handleFileUploadFn = `
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingImage(field);
    try {
      const storageService = new LootopsStorageService();
      const result = await storageService.uploadFile(file);
      
      if (result.success && result.url) {
        setContent(prev => ({ ...prev, [field]: result.url }));
        toast.success('Image uploaded successfully!');
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload image');
    } finally {
      setUploadingImage(null);
    }
  };
`;
  content = content.replace("const loadContent = async () => {", handleFileUploadFn + "\n  const loadContent = async () => {");
}

// 3. Replace the basic inputs with upload-capable inputs
const logoInputOld = `<Input
                  value={content.appLogo}
                  onChange={(e) => setContent(prev => ({ ...prev, appLogo: e.target.value }))}
                  placeholder="https://example.com/logo.svg"
                />`;
const logoInputNew = `<div className="flex gap-2">
                  <Input
                    value={content.appLogo}
                    onChange={(e) => setContent(prev => ({ ...prev, appLogo: e.target.value }))}
                    placeholder="https://example.com/logo.svg"
                  />
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="image/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={(e) => handleFileUpload(e, 'appLogo')}
                      disabled={uploadingImage === 'appLogo'}
                    />
                    <Button type="button" variant="outline" disabled={uploadingImage === 'appLogo'}>
                      <Upload className="h-4 w-4 mr-2" />
                      {uploadingImage === 'appLogo' ? 'Uploading...' : 'Upload'}
                    </Button>
                  </div>
                </div>`;

const faviconInputOld = `<Input
                  value={content.appFavicon}
                  onChange={(e) => setContent(prev => ({ ...prev, appFavicon: e.target.value }))}
                  placeholder="https://example.com/favicon.ico"
                />`;
const faviconInputNew = `<div className="flex gap-2">
                  <Input
                    value={content.appFavicon}
                    onChange={(e) => setContent(prev => ({ ...prev, appFavicon: e.target.value }))}
                    placeholder="https://example.com/favicon.ico"
                  />
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="image/*"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={(e) => handleFileUpload(e, 'appFavicon')}
                      disabled={uploadingImage === 'appFavicon'}
                    />
                    <Button type="button" variant="outline" disabled={uploadingImage === 'appFavicon'}>
                      <Upload className="h-4 w-4 mr-2" />
                      {uploadingImage === 'appFavicon' ? 'Uploading...' : 'Upload'}
                    </Button>
                  </div>
                </div>`;

const heroInputOld = `<Input
                value={content.homepageHeroImage}
                onChange={(e) => setContent(prev => ({ ...prev, homepageHeroImage: e.target.value }))}
                placeholder="https://example.com/hero.jpg"
              />`;
const heroInputNew = `<div className="flex gap-2">
                <Input
                  value={content.homepageHeroImage}
                  onChange={(e) => setContent(prev => ({ ...prev, homepageHeroImage: e.target.value }))}
                  placeholder="https://example.com/hero.jpg"
                />
                <div className="relative">
                  <input 
                    type="file" 
                    accept="image/*"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={(e) => handleFileUpload(e, 'homepageHeroImage')}
                    disabled={uploadingImage === 'homepageHeroImage'}
                  />
                  <Button type="button" variant="outline" disabled={uploadingImage === 'homepageHeroImage'}>
                    <Upload className="h-4 w-4 mr-2" />
                    {uploadingImage === 'homepageHeroImage' ? 'Uploading...' : 'Upload'}
                  </Button>
                </div>
              </div>`;

content = content.replace(logoInputOld, logoInputNew);
content = content.replace(faviconInputOld, faviconInputNew);
content = content.replace(heroInputOld, heroInputNew);

fs.writeFileSync(contentTabPath, content);
console.log('Updated ContentTab.tsx');
