import { redirect } from 'next/navigation';

export default function RootPage() {
  // Redirect to Arabic version by default
  redirect('/ar');
}
