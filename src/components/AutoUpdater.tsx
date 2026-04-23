'use client';

import { useEffect, useState } from 'react';
import { setupAutoUpdater, installUpdate, isElectron } from '@/lib/desktop';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';

export function AutoUpdater() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateDownloaded, setUpdateDownloaded] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [updateInfo, setUpdateInfo] = useState<any>(null);

  useEffect(() => {
    if (!isElectron()) return;

    setupAutoUpdater({
      onUpdateAvailable: (info) => {
        setUpdateAvailable(true);
        setUpdateInfo(info);
      },
      onDownloadProgress: (progress) => {
        setDownloadProgress(progress.percent || 0);
      },
      onUpdateDownloaded: (info) => {
        setUpdateDownloaded(true);
        setUpdateInfo(info);
      },
    });
  }, []);

  const handleInstallUpdate = async () => {
    await installUpdate();
  };

  if (!isElectron()) return null;

  return (
    <>
      {updateAvailable && !updateDownloaded && (
        <Dialog open={updateAvailable} onOpenChange={setUpdateAvailable}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Available</DialogTitle>
              <DialogDescription>
                A new version of BlizFlow Desktop is available. Downloading...
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Progress value={downloadProgress} />
              <p className="text-sm text-muted-foreground">
                {Math.round(downloadProgress)}% downloaded
              </p>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {updateDownloaded && (
        <Dialog open={updateDownloaded} onOpenChange={setUpdateDownloaded}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Ready</DialogTitle>
              <DialogDescription>
                Update downloaded successfully. Restart the application to install the update.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button onClick={handleInstallUpdate}>
                Restart & Install
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

