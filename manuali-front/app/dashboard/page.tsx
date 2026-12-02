import { AppSidebar } from "@/components/app-sidebar"
import { DashboardPageLayout } from "@/components/layout/dashboard-page-layout"
import data from "./data.json"

export default function Page() {
  return (
    <DashboardPageLayout sidebar={<AppSidebar variant="inset" />} data={data} />
  )
}
