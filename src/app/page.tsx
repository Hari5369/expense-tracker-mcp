import { DashboardApp } from "@/components/DashboardApp";
import { getDashboardSnapshot } from "@/lib/tracker";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await getDashboardSnapshot();
  return <DashboardApp initialData={initialData} />;
}
