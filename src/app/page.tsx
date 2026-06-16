"use client";

import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import DashboardContent from "@/components/dashboard/dashboard-content";

export default function HomePage() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 ml-[250px]">
        <Header />
        <main className="p-6">
          <DashboardContent />
        </main>
      </div>
    </div>
  );
}
