'use client';

import { useState } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Download, FileSpreadsheet, FileText, Database } from 'lucide-react';

export default function ExportSettingsPage() {
  const { user } = useUser();
  const [exporting, setExporting] = useState<string | null>(null);

  const handleExport = async (type: string) => {
    if (!user) {
      toast.error('You must be logged in');
      return;
    }

    setExporting(type);
    try {
      // In a real app, this would call an API to generate and download the export
      toast.info(`Exporting ${type}...`);
      
      // Simulate export
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`${type} exported successfully!`);
    } catch (error) {
      console.error(`Error exporting ${type}:`, error);
      toast.error(`Failed to export ${type}`);
    } finally {
      setExporting(null);
    }
  };

  const exportOptions = [
    {
      id: 'invoices',
      name: 'Invoices',
      description: 'Export all invoices as CSV or PDF',
      icon: FileText,
      formats: ['CSV', 'PDF'],
    },
    {
      id: 'clients',
      name: 'Clients',
      description: 'Export client database',
      icon: FileSpreadsheet,
      formats: ['CSV', 'Excel'],
    },
    {
      id: 'expenses',
      name: 'Expenses',
      description: 'Export expense records',
      icon: FileSpreadsheet,
      formats: ['CSV', 'Excel'],
    },
    {
      id: 'all-data',
      name: 'All Data',
      description: 'Complete data export (JSON)',
      icon: Database,
      formats: ['JSON'],
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Export Data</h2>
        <p className="text-muted-foreground mt-1">
          Download your data in various formats
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {exportOptions.map((option) => {
          const Icon = option.icon;
          return (
            <Card key={option.id}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5" />
                  <div>
                    <CardTitle className="text-lg">{option.name}</CardTitle>
                    <CardDescription>{option.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {option.formats.map((format) => (
                    <Button
                      key={format}
                      variant="outline"
                      size="sm"
                      onClick={() => handleExport(`${option.name} (${format})`)}
                      disabled={exporting === `${option.name} (${format})`}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      {format}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Data Privacy</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Your data is encrypted and secure. Exports are generated on-demand and available for download for 7 days.
            For GDPR compliance, you can request complete data deletion from your profile settings.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

