'use client';

import { useState } from 'react';
import { getBaseUrl } from '@/lib/api';

export default function DebugUploadPage() {
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string>('');

  const testUpload = async () => {
    try {
      // Create a simple test file
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(0, 0, 100, 100);
      }
      
      // Convert to blob
      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((blob) => resolve(blob!), 'image/png');
      });
      
      const file = new File([blob], 'test-image.png', { type: 'image/png' });
      
      const formData = new FormData();
      formData.append('images', file);

      const token = localStorage.getItem('orgToken');
      const response = await fetch(getBaseUrl() + '/api/v1/admin/upload/competition-images', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload error');
      }

      const data = await response.json();
      setResponse(data);
      setError('');
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setResponse(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h1 className="text-2xl font-bold mb-6">Debug Upload API</h1>
          
          <button
            onClick={testUpload}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Test Upload API
          </button>
          
          {error && (
            <div className="mt-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
              <h3 className="font-bold">Error:</h3>
              <p>{error}</p>
            </div>
          )}
          
          {response && (
            <div className="mt-4">
              <h3 className="font-bold mb-2">API Response:</h3>
              <pre className="bg-gray-100 p-4 rounded-lg overflow-auto text-sm">
                {JSON.stringify(response, null, 2)}
              </pre>
              
              {response.data?.images && (
                <div className="mt-4">
                  <h3 className="font-bold mb-2">Test Image Display:</h3>
                  {response.data.images.map((image: any, index: number) => (
                    <div key={index} className="mb-4 p-4 border rounded">
                      <p><strong>ID:</strong> {image.id}</p>
                      <p><strong>Filename:</strong> {image.filename}</p>
                      <p><strong>Original Name:</strong> {image.originalName}</p>
                      <p><strong>Size:</strong> {image.size} bytes</p>
                      
                      <div className="mt-2">
                        <p><strong>Thumbnail URL:</strong> {image.urls?.thumb}</p>
                        <div className="mt-2 space-y-2">
                          <div>
                            <p className="text-sm font-medium">Via Proxy:</p>
                            <img
                              src={'/api/proxy-image?url=' + encodeURIComponent(image.urls?.thumb)}
                              alt="Test thumbnail via proxy"
                              className="w-32 h-32 object-cover border"
                              onError={(e) => {
                                console.error('Proxy image failed to load:', e.currentTarget.src);
                                e.currentTarget.style.border = '2px solid red';
                              }}
                              onLoad={(e) => {
                                console.log('Proxy image loaded successfully');
                                e.currentTarget.style.border = '2px solid green';
                              }}
                            />
                          </div>

                          <div>
                            <p className="text-sm font-medium">Direct URL:</p>
                            <img
                              src={`${getBaseUrl()}${image.urls?.thumb}`}
                              alt="Test thumbnail direct"
                              className="w-32 h-32 object-cover border"
                              onError={(e) => {
                                console.error('Direct image failed to load:', e.currentTarget.src);
                                e.currentTarget.style.border = '2px solid red';
                              }}
                              onLoad={(e) => {
                                console.log('Direct image loaded successfully');
                                e.currentTarget.style.border = '2px solid green';
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
