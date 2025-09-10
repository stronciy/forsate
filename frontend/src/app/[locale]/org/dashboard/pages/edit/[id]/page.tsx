// src/app/[locale]/org/dashboard/pages/edit/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import PageForm from '@/components/admin/PageForm';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';

interface Page {
    id: string;
    title: string;
    body: string;
    status: 'draft' | 'published';
}

export default function EditPage() {
    const [page, setPage] = useState<Page | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { user, token } = useAuth();
    const params = useParams();
    const id = params.id as string;

    useEffect(() => {
        if (!id || !token) return;

        const fetchPage = async () => {
            try {
                setLoading(true);
                const response = await api.get(`/admin/pages/${id}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                setPage(response.data);
                setError(null);
            } catch (err) {
                setError('Failed to fetch page data.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchPage();
    }, [id, user]);

    if (loading) {
        return <div>Loading...</div>;
    }

    if (error) {
        return <div className="text-red-500">{error}</div>;
    }

    if (!page) {
        return <div>Page not found.</div>;
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold mb-6">Edit Page</h1>
            <PageForm page={page} isEditing />
        </div>
    );
}
