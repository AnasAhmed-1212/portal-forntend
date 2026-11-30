import { API_BASE_URL } from "../../lib/api";
import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../../context/authContext.jsx";
import DashboardOverview from "./DashboardOverview.jsx";
import { Skeleton } from "@/components/ui/skeleton";

const AdminSummary = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    unpublishedInvoices: 0,
    publishedInvoices: 0,
    totalInvoices: 0,
    totalSellers: 0,
    totalUsers: 0,
    activeUsers: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };

        const [dashboardRes, usersRes, sellersRes] = await Promise.allSettled([
          axios.get(`${API_BASE_URL}/api/create/stats/dashboard`, { headers }),
          axios.get(`${API_BASE_URL}/api/user/all`, { headers }),
          axios.get(`${API_BASE_URL}/api/seller/`, { headers }),
        ]);

        const nextStats = {
          unpublishedInvoices: 0,
          publishedInvoices: 0,
          totalInvoices: 0,
          totalSellers: 0,
          totalUsers: 0,
          activeUsers: 0,
      totalRevenue: 0,
      revenueSeries: [],
        };

        if (dashboardRes.status === "fulfilled" && dashboardRes.value.data?.success) {
          const data = dashboardRes.value.data.data;
          nextStats.unpublishedInvoices = data.unpublishedInvoices || 0;
          nextStats.publishedInvoices = data.publishedInvoices || 0;
          nextStats.totalInvoices = data.totalInvoices || 0;
          nextStats.totalRevenue = data.totalRevenue || 0;
          nextStats.revenueSeries = data.revenueSeries || [];
        }

        if (usersRes.status === "fulfilled" && usersRes.value.data?.success) {
          const users = usersRes.value.data.data || [];
          nextStats.totalUsers = users.length;
          nextStats.activeUsers = users.filter((user) => user?.isActive).length;
        }

        if (sellersRes.status === "fulfilled" && sellersRes.value.data?.success) {
          const sellers = sellersRes.value.data.data || [];
          nextStats.totalSellers = sellers.length;
        }

        setStats(nextStats);
      } catch (error) {
        console.error("Error loading admin dashboard stats:", error);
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
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-24 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return <DashboardOverview user={user} stats={stats} />;
};

export default AdminSummary;
