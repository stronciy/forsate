import { redirect } from "next/navigation";

export default function OrgDashboardPage() {
  // Redirect to localized version
  redirect("/ar/org/dashboard");
}
