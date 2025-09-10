import { redirect } from "next/navigation";

interface PageProps {
  params: { locale: string };
  searchParams: { [key: string]: string | string[] | undefined };
}

export default function OrganizationsLoginPage({ params: { locale }, searchParams }: PageProps) {
  // Preserve query parameters when redirecting
  const queryString = new URLSearchParams();
  
  Object.entries(searchParams).forEach(([key, value]) => {
    if (value) {
      if (Array.isArray(value)) {
        value.forEach(v => queryString.append(key, v));
      } else {
        queryString.append(key, value);
      }
    }
  });

  const redirectUrl = `/${locale}/org/login${queryString.toString() ? `?${queryString.toString()}` : ''}`;
  
  redirect(redirectUrl);
}
