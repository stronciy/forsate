'use client';

import { useState } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { adminApi, apiRequest } from '@/lib/api';

interface TestDataStats {
  companies: number;
  competitions: number;
  users: number;
}

function TestDataContent() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [lastGenerated, setLastGenerated] = useState<TestDataStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleGenerateTestData = async () => {
    setIsGenerating(true);
    setError(null);
    
    try {
      const response = await apiRequest('/admin/test-data/generate', {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate test data');
      }
      
      const data = await response.json();
      setLastGenerated(data.data);
      setSuccess('Test data generated successfully!');
      setError(null);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to generate test data';
      setError(errorMessage);
      setSuccess(null);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClearTestData = async () => {
    if (!confirm('Are you sure you want to delete all test data? This action cannot be undone.')) {
      return;
    }

    setIsClearing(true);
    setError(null);
    
    try {
      const response = await apiRequest('/admin/test-data/clear', {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error('Failed to clear test data');
      }
      
      setLastGenerated(null);
      setSuccess('Test data cleared successfully!');
      setError(null);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to clear test data';
      setError(errorMessage);
      setSuccess(null);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Test Data Management</h1>
            <p className="text-muted-foreground mt-2">
              Generate or clear test data for development and testing purposes.
            </p>
          </div>
        </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">Test Data Management</h3>
          <p className="mt-1 text-sm text-gray-500">
            Generate or clear test data for development and testing purposes.
          </p>
          
          <div className="mt-6 space-y-4">
             {error && (
               <div className="rounded-md bg-red-50 p-4">
                 <div className="text-sm text-red-700">{error}</div>
               </div>
             )}
             
             {success && (
               <div className="rounded-md bg-green-50 p-4">
                 <div className="text-sm text-green-700">{success}</div>
               </div>
             )}
            
            <div className="flex space-x-4">
              <button 
                onClick={handleGenerateTestData} 
                disabled={isGenerating || isClearing}
                className="flex-1 inline-flex justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGenerating ? 'Generating...' : 'Generate Test Data'}
              </button>
              
              <button 
                onClick={handleClearTestData} 
                disabled={isGenerating || isClearing}
                className="flex-1 inline-flex justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isClearing ? 'Clearing...' : 'Clear Test Data'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {lastGenerated && (
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Last Generated Data</h3>
            
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{lastGenerated.companies}</div>
                <div className="text-sm text-gray-500">Companies Created</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{lastGenerated.competitions}</div>
                <div className="text-sm text-gray-500">Competitions Created</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{lastGenerated.users}</div>
                <div className="text-sm text-gray-500">Users Created</div>
              </div>
            </div>
          </div>
        </div>
       )}
     </div>
   );
 }

export default function TestDataPage() {
  return (
    <AdminLayout>
      <TestDataContent />
    </AdminLayout>
  );
}