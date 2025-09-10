'use client';

import { getApiUrl } from '@/lib/api';
import { useEffect, useState } from 'react';

export default function DebugApiPage() {
  const [apiUrl, setApiUrl] = useState<string>('');
  const [hostname, setHostname] = useState<string>('');
  const [envVar, setEnvVar] = useState<string>('');

  useEffect(() => {
    setApiUrl(getApiUrl());
    setHostname(window.location.hostname);
    setEnvVar(process.env.NEXT_PUBLIC_API_URL || 'undefined');
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">API Debug Information</h1>
      <div className="space-y-2">
        <p><strong>Current Hostname:</strong> {hostname}</p>
        <p><strong>NEXT_PUBLIC_API_URL:</strong> {envVar}</p>
        <p><strong>getApiUrl() returns:</strong> {apiUrl}</p>
      </div>
    </div>
  );
}