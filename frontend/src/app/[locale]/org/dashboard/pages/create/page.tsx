// src/app/[locale]/org/dashboard/pages/create/page.tsx
import PageForm from '@/components/admin/PageForm';

export default function CreatePage() {
    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold mb-6">Create New Page</h1>
            <PageForm />
        </div>
    );
}
