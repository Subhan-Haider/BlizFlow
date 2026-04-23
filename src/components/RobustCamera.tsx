'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, AlertCircle, CheckCircle, VideoOff } from 'lucide-react';

/**
 * Robust Camera Component for React/Next.js
 * 
 * Features:
 * - Secure context (HTTPS) validation
 * - Proper Permission request via getUserMedia
 * - Comprehensive Error Handling (Blocked, Missing, Busy)
 * - Automatic Cleanup on Unmount
 * - Device Enumeration (Camera Switching)
 */
export const RobustCamera = () => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [status, setStatus] = useState<'idle' | 'loading' | 'active' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);
    const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

    // 1. Function to start the camera
    const startCamera = useCallback(async (deviceId?: string) => {
        setStatus('loading');
        setError(null);

        // Stop any existing stream before starting a new one
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }

        // A. Check for Secure Context (HTTPS)
        // Chrome silently blocks camera on http:// (except localhost)
        if (!window.isSecureContext && window.location.hostname !== 'localhost') {
            setStatus('error');
            setError("HTTPS REQUIRED: Your browser blocks camera access on insecure connections. Please use HTTPS.");
            return;
        }

        // B. Check if browser supports mediaDevices
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setStatus('error');
            setError("UNSUPPORTED: Your browser does not support camera access.");
            return;
        }

        try {
            // C. Request Permission and Stream
            const constraints = {
                video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }
            };

            console.log('[Camera] Requesting stream with constraints:', constraints);
            const stream = await navigator.mediaDevices.getUserMedia(constraints);

            // D. Success - Attach to video element
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }

            setStatus('active');

            // E. Enumerate devices now that we have permission (to get names/labels)
            const allDevices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = allDevices.filter(d => d.kind === 'videoinput');
            setDevices(videoDevices);

            if (!selectedDeviceId && videoDevices.length > 0) {
                setSelectedDeviceId(videoDevices[0].deviceId);
            }

        } catch (err: any) {
            console.error('[Camera] Error starting camera:', err);
            setStatus('error');

            // F. Specific Error Handling
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                setError("PERMISSION BLOCKED: You denied camera access. Please click the lock icon in the URL bar to reset permissions.");
            } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
                setError("NOT FOUND: No camera hardware detected on this device.");
            } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
                setError("CAMERA BUSY: Another app (like Zoom or Teams) is already using the camera.");
            } else {
                setError(`ERROR: ${err.message || "Unknown error occurred"}`);
            }
        }
    }, [selectedDeviceId]);

    // 2. Stop camera and cleanup tracks
    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setStatus('idle');
    }, []);

    // 3. Cleanup on Unmount (Crucial for avoiding leaks)
    useEffect(() => {
        startCamera();
        return () => stopCamera();
    }, []); // Run on mount, cleanup on unmount

    return (
        <div className="max-w-xl mx-auto p-6 bg-white rounded-3xl shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Camera Test</h2>
                    <p className="text-sm text-gray-500">Hardware verification tool</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${status === 'active' ? 'bg-green-100 text-green-700' :
                        status === 'error' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                    {status}
                </div>
            </div>

            {/* Video Container */}
            <div className="relative aspect-video bg-gray-900 rounded-2xl overflow-hidden mb-6 border-4 border-gray-50 flex items-center justify-center">
                {status === 'loading' && (
                    <div className="flex flex-col items-center gap-3 text-white">
                        <RefreshCw className="h-10 w-10 animate-spin text-blue-500" />
                        <p className="text-sm font-medium">Initializing camera...</p>
                    </div>
                )}

                {status === 'idle' && (
                    <div className="text-gray-500 flex flex-col items-center gap-2">
                        <Camera className="h-12 w-12 opacity-20" />
                        <p className="text-sm">Camera is off</p>
                    </div>
                )}

                {status === 'error' && (
                    <div className="p-8 text-center flex flex-col items-center gap-4">
                        <VideoOff className="h-16 w-16 text-red-500/20" />
                        <div className="space-y-2">
                            <p className="text-red-400 text-sm font-bold uppercase tracking-tight">Access Violation</p>
                            <p className="text-white text-sm max-w-[280px] leading-relaxed">{error}</p>
                        </div>
                        <button
                            onClick={() => startCamera()}
                            className="mt-2 px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm font-bold transition-all shadow-lg shadow-red-900/40"
                        >
                            Retry Access
                        </button>
                    </div>
                )}

                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${status === 'active' ? 'block' : 'hidden'}`}
                />

                {status === 'active' && (
                    <div className="absolute top-4 right-4 animate-pulse">
                        <div className="h-3 w-3 bg-red-500 rounded-full shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                    </div>
                )}
            </div>

            {/* Controls */}
            <div className="space-y-4">
                {devices.length > 1 && status === 'active' && (
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Select Device</label>
                        <select
                            className="w-full bg-transparent text-sm font-medium focus:outline-none"
                            value={selectedDeviceId}
                            onChange={(e) => {
                                setSelectedDeviceId(e.target.value);
                                startCamera(e.target.value);
                            }}
                        >
                            {devices.map(device => (
                                <option key={device.deviceId} value={device.deviceId}>
                                    {device.label || `Camera ${device.deviceId.slice(0, 5)}`}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div className="flex gap-3">
                    {status !== 'active' ? (
                        <button
                            onClick={() => startCamera()}
                            className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-blue-100"
                        >
                            <Camera className="h-5 w-5" />
                            Turn On Camera
                        </button>
                    ) : (
                        <button
                            onClick={stopCamera}
                            className="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all"
                        >
                            <VideoOff className="h-5 w-5" />
                            Stop Camera
                        </button>
                    )}
                </div>

                {/* Troubleshooting Hints */}
                <div className="pt-4 border-t border-gray-100">
                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mb-3">Troubleshooting Guide</p>
                    <div className="grid grid-cols-1 gap-2">
                        <div className="flex items-start gap-2 text-xs text-gray-500">
                            <CheckCircle className="h-3.5 w-3.5 text-blue-500 mt-0.5" />
                            <span>Check the URL: Browsers block camera on <strong>http://</strong>. Ensure you use <strong>https://</strong>.</span>
                        </div>
                        <div className="flex items-start gap-2 text-xs text-gray-500">
                            <CheckCircle className="h-3.5 w-3.5 text-blue-500 mt-0.5" />
                            <span>Reset Permissions: Click the lock icon next to the URL, set Camera to "Allow".</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
