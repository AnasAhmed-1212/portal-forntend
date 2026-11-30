import { API_BASE_URL } from "../../lib/api";
import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../context/authContext.jsx";
import DashboardOverview from "./DashboardOverview.jsx";
import { Skeleton } from "@/components/ui/skeleton";

const SellerSummary = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalInvoices: 0,
    unpublishedInvoices: 0,
    publishedInvoices: 0,
    totalBuyers: 0,
    totalItems: 0,
    revenueSeries: [],
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };

        const [dashboardRes, buyerRes, itemRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/create/stats/dashboard`, { headers }),
          axios.get(`${API_BASE_URL}/api/buyer/`, { headers }),
          axios.get(`${API_BASE_URL}/api/items/add`, { headers }),
        ]);

        if (dashboardRes.data.success) {
          const data = dashboardRes.data.data;
          setStats({
            totalRevenue: data.totalRevenue || 0,
            totalInvoices: data.totalInvoices || 0,
            unpublishedInvoices: data.unpublishedInvoices || 0,
            publishedInvoices: data.publishedInvoices || 0,
            totalBuyers: buyerRes.data?.data?.length || buyerRes.data?.count || 0,
            totalItems: itemRes.data?.data?.length || 0,
            revenueSeries: data.revenueSeries || [],
          });
        }
      } catch (error) {
        console.error("Error fetching seller dashboard stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="page-shell" aria-live="polite" aria-busy="true">
        <div className="page-container space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-8 w-72 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-24 rounded-xl" />)}
          </div>
          <Skeleton className="h-80 rounded-xl" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return <DashboardOverview user={user} stats={stats} />;
};

export default SellerSummary;
