// src/app/[locale]/[slug]/page.tsx
import { api } from '@/lib/api';
import { notFound } from 'next/navigation';
import 'react-quill/dist/quill.snow.css'; // We need the styles for the content to render correctly

interface PageProps {
    params: {
        slug: string;
    };
}

interface PageData {
    title: string;
    body: string;
}

// This function fetches the data for the page
async function getPageData(slug: string): Promise<PageData | null> {
    try {
        const response = await api.get(`/public/pages/${slug}`);
        return response.data;
    } catch (error: any) {
        if (error.response?.status === 404) {
            return null; // Page not found is not an error, just means we show 404
        }
        console.error('Failed to fetch page:', error);
        // Return null for server errors to prevent runtime crashes
        return null;
    }
}

export default async function PublicPage({ params }: PageProps) {
    const { slug } = await params;
    const page = await getPageData(slug);

    // If the page is not found (or not published), show a 404 page
    if (!page) {
        notFound();
    }

    return (
        <main className="container mx-auto px-4 py-8">
            <article className="prose lg:prose-xl mx-auto">
                <h1 className="text-4xl font-bold mb-4">{String(page.title || '')}</h1>
                <div 
                    className="ql-snow" // Use classes from react-quill to style the content
                >
                    <div 
                        className="ql-editor" // This ensures the content is styled as it was in the editor
                        dangerouslySetInnerHTML={{ __html: page.body }} 
                    />
                </div>
            </article>
        </main>
    );
}

// Optional: Generate static pages at build time
// This improves performance but requires a rebuild to show new pages
// export async function generateStaticParams() {
//   try {
//     const response = await api.get('/public/pages/slugs'); // You would need to create this endpoint
//     const slugs = response.data as string[];
//     return slugs.map(slug => ({ slug }));
//   } catch (error) {
//     console.error("Could not fetch slugs for static generation:", error);
//     return [];
//   }
// }
