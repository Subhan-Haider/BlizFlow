'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Webcam from 'react-webcam';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Scan, Camera, X, RefreshCw, Upload } from 'lucide-react';
import {
  MultiFormatReader,
  BarcodeFormat,
  DecodeHintType,
  BinaryBitmap,
  HybridBinarizer,
  HTMLCanvasElementLuminanceSource
} from '@zxing/library';
import { toast } from 'sonner';

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
  onError?: (error: string) => void;
  placeholder?: string;
  buttonText?: string;
  buttonVariant?: 'default' | 'outline' | 'ghost';
  buttonSize?: 'sm' | 'lg' | 'default' | 'icon';
  className?: string;
  disabled?: boolean;
}

export default function BarcodeScanner({
  onScan,
  onError,
  placeholder = 'Scan barcode...',
  buttonText,
  buttonVariant = 'outline',
  buttonSize = 'sm',
  className = '',
  disabled = false,
}: BarcodeScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>('');

  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const readerRef = useRef<MultiFormatReader | null>(null);

  const handleDevices = useCallback(
    (mediaDevices: MediaDeviceInfo[]) => {
      const videoDevices = mediaDevices.filter(({ kind }) => kind === "videoinput");
      setDevices(videoDevices);
      if (videoDevices.length > 0 && !selectedDevice) {
        // Prefer environment camera if available
        const backCamera = videoDevices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('environment'));
        setSelectedDevice(backCamera ? backCamera.deviceId : videoDevices[0].deviceId);
      }
    },
    [selectedDevice]
  );

  useEffect(() => {
    if (isOpen) {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        navigator.mediaDevices.enumerateDevices().then(handleDevices);
      }
      // Automatically start scanning when dialog opens
      startScanning();
    } else {
      stopScanning();
    }
  }, [isOpen, handleDevices]);

  useEffect(() => {
    // Initialize standard ZXing multi-format reader
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.QR_CODE,
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
    ]);
    const reader = new MultiFormatReader();
    reader.setHints(hints);
    readerRef.current = reader;
  }, []);

  const scanFrame = useCallback(() => {
    if (!isScanning || !webcamRef.current || !readerRef.current) return;

    try {
      const canvas = webcamRef.current.getCanvas();
      if (canvas) {
        // ZXing decoding directly from canvas
        const luminanceSource = new HTMLCanvasElementLuminanceSource(canvas);
        const binaryBitmap = new BinaryBitmap(new HybridBinarizer(luminanceSource));

        try {
          const result = readerRef.current.decode(binaryBitmap);
          if (result && result.getText()) {
            handleScanSuccess(result.getText());
            return;
          }
        } catch (e) {
          // Decode fails on empty or badly lit frames, ignore and continue
        }
      }
    } catch (e) {
      console.warn("Scan frame error", e);
    }

    if (isScanning) {
      requestAnimationFrame(() => setTimeout(scanFrame, 300)); // ~3 fps
    }
  }, [isScanning]);

  useEffect(() => {
    if (isScanning) {
      scanFrame();
    }
  }, [isScanning, scanFrame]);

  const startScanning = () => {
    setCameraError(null);
    setIsScanning(true);
  };

  const stopScanning = () => {
    setIsScanning(false);
  };

  const handleScanSuccess = (barcode: string) => {
    stopScanning();
    setIsOpen(false);
    toast.success(`Scanned: ${barcode}`);
    onScan(barcode);
  };

  const handleClose = () => {
    stopScanning();
    setIsOpen(false);
  };

  const handleRefreshDevices = () => {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then(handleDevices);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const imgDataUrl = event.target?.result as string;

      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const luminanceSource = new HTMLCanvasElementLuminanceSource(canvas);
          const binaryBitmap = new BinaryBitmap(new HybridBinarizer(luminanceSource));
          try {
            const zxingReader = readerRef.current || new MultiFormatReader();
            const result = zxingReader.decode(binaryBitmap);
            if (result && result.getText()) {
              handleScanSuccess(result.getText());
            } else {
              toast.error("No barcode found in image.");
            }
          } catch (err) {
            toast.error("Could not read barcode from image. Ensure it is clear.");
          }
        }
      };
      img.src = imgDataUrl;
    };
    reader.readAsDataURL(file);

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant={buttonVariant}
          size={buttonSize}
          className={className}
          disabled={disabled}
          type="button"
          onClick={(e) => {
            e.preventDefault();
            setIsOpen(true);
          }}
        >
          <div className="flex items-center gap-2">
            <Scan className="h-4 w-4" />
            <span>{buttonText || 'Scan Barcode'}</span>
          </div>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Barcode Scanner
          </DialogTitle>
          <DialogDescription>
            Use your camera to scan barcodes, or upload an image file directly
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {cameraError && (
            <div className="bg-red-50 text-red-800 p-3 rounded-md text-sm">
              <p>⚠️ {cameraError}</p>
            </div>
          )}

          {devices.length > 0 && (
            <div className="flex flex-col space-y-2">
              <label className="text-sm font-medium">Select Camera</label>
              <div className="flex gap-2">
                <select
                  className="flex-1 px-3 py-2 border rounded-md text-sm bg-background border-input"
                  value={selectedDevice}
                  onChange={(e) => setSelectedDevice(e.target.value)}
                  disabled={isScanning}
                >
                  {devices.map((device, key) => (
                    <option key={device.deviceId} value={device.deviceId}>
                      {device.label || `Camera ${key + 1}`}
                    </option>
                  ))}
                </select>
                <Button variant="outline" size="icon" onClick={handleRefreshDevices} disabled={isScanning}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          <div className="relative w-full rounded-2xl overflow-hidden bg-slate-900 shadow-2xl min-h-[300px] flex items-center justify-center border border-white/10 group">
            {isScanning ? (
              <>
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  videoConstraints={selectedDevice ? { deviceId: selectedDevice } : { facingMode: "environment" }}
                  className="w-full h-full object-cover"
                  onUserMediaError={(err: string | DOMException) => {
                    let errMsg = typeof err === 'string' ? err : err.message;
                    let errName = typeof err === 'string' ? 'Error' : err.name;
                    if (errName === 'NotAllowedError' || errMsg.toLowerCase().includes('permission denied')) {
                      errMsg = "Camera Access Denied! Please check your browser permissions.";
                    }
                    setCameraError(errMsg);
                    setIsScanning(false);
                    if (onError) onError(errMsg);
                  }}
                />
                
                {/* Scanner guide lines - Improved Design */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute inset-0 border-[40px] border-black/40"></div>
                  <div className="absolute inset-[40px] border-2 border-blue-500/50 rounded-lg">
                    {/* Corner Markers */}
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-blue-500 -translate-x-1 -translate-y-1 rounded-tl-sm"></div>
                    <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-blue-500 translate-x-1 -translate-y-1 rounded-tr-sm"></div>
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-blue-500 -translate-x-1 translate-y-1 rounded-bl-sm"></div>
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-blue-500 translate-x-1 translate-y-1 rounded-br-sm"></div>
                    
                    {/* Animated Scanning Line */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_15px_rgba(59,130,246,0.8)] animate-[scan_2s_linear_infinite]"></div>
                  </div>
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-center">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-[10px] text-white font-medium uppercase tracking-wider animate-pulse">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.8)]"></div>
                    Live Scanner Active
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center p-12 transition-all duration-300">
                <div className="relative mb-6">
                  <div className="absolute inset-0 blur-2xl bg-blue-500/20 rounded-full scale-150"></div>
                  <div className="relative w-20 h-20 mx-auto rounded-3xl bg-slate-800 flex items-center justify-center border border-white/10 shadow-xl group-hover:scale-110 transition-transform">
                    <Camera className="h-10 w-10 text-blue-400 opacity-80" />
                  </div>
                </div>
                <h4 className="text-white font-bold text-lg mb-2">Camera Ready</h4>
                <p className="text-slate-400 text-sm max-w-[200px] mx-auto">Click "Start Camera" to begin scanning your items</p>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            {!isScanning ? (
              <Button
                onClick={startScanning}
                className="flex-1"
                type="button"
              >
                <div className="flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  <span>Start Camera</span>
                </div>
              </Button>
            ) : (
              <Button
                onClick={stopScanning}
                variant="destructive"
                className="flex-1"
                type="button"
              >
                <div className="flex items-center gap-2">
                  <X className="h-4 w-4" />
                  <span>Stop Camera</span>
                </div>
              </Button>
            )}

            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileUpload}
            />

            <Button
              variant="secondary"
              className="flex-1"
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4" />
                <span>Upload Image</span>
              </div>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
