// src/components/admin/PageForm.tsx
'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import 'react-quill/dist/quill.snow.css'; // Import styles

// Dynamically import ReactQuill to avoid SSR issues
import dynamic from 'next/dynamic';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

interface Page {
    id?: string;
    title: string;
    body: string;
    status: 'draft' | 'published';
}

interface PageFormProps {
    page?: Page;
    isEditing?: boolean;
}

export default function PageForm({ page: initialPage, isEditing = false }: PageFormProps) {
    const [page, setPage] = useState<Page>(initialPage || { title: '', body: '', status: 'draft' });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { user } = useAuth();
    const router = useRouter();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setPage(prev => ({ ...prev, [name]: value }));
    };

    const handleBodyChange = (content: string) => {
        setPage(prev => ({ ...prev, body: content }));
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!page.title) {
            setError('Title is required.');
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            const method = isEditing ? 'put' : 'post';
            const url = isEditing ? `/admin/pages/${page.id}` : '/admin/pages';
            
            await api[method](url, page, {
                headers: {
                    Authorization: `Bearer ${user?.token}`,
                },
            });

            router.push('/org/dashboard/pages');
        } catch (err) {
            setError('An error occurred. Please try again.');
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const modules = useMemo(() => ({
        toolbar: {
          container: [
            [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
            ['bold', 'italic', 'underline', 'strike', 'blockquote'],
            [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
            ['link', 'image', 'video'],
            ['clean']
          ],
        },
    }), [])


    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {error && <div className="bg-red-100 text-red-700 p-3 rounded">{error}</div>}
            
            <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                    Title
                </label>
                <input
                    type="text"
                    id="title"
                    name="title"
                    value={page.title}
                    onChange={handleChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                    required
                />
            </div>
            
            <div>
                <label className="block text-sm font-medium text-gray-700">
                    Body
                </label>
                <div className="bg-white">
                    <ReactQuill
                        theme="snow"
                        value={page.body}
                        onChange={handleBodyChange}
                        modules={modules}
                        className="h-96"
                    />
                </div>
            </div>

            <div className="pt-16">
                 <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                    Status
                </label>
                <select
                    id="status"
                    name="status"
                    value={page.status}
                    onChange={handleChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                </select>
            </div>
            
            <div className="flex justify-end space-x-4">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300"
                    disabled={isSubmitting}
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-blue-300"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? 'Saving...' : 'Save Page'}
                </button>
            </div>
        </form>
    );
}
