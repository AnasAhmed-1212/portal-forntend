import React from "react";
import { Boxes, FileText, Fuel, LayoutDashboard, UsersRound } from "lucide-react";
import DashboardSidebar from "./DashboardSidebar";
import { useAuth } from "../../context/authContext";

const navigation = [
  { to: "/seller-dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/seller-dashboard/invoice", label: "Invoices", icon: FileText },
  { to: "/seller-dashboard/buyer/add/", match: "/seller-dashboard/buyer", label: "Buyers", icon: UsersRound },
  { to: "/seller-dashboard/items", label: "Items", icon: Boxes },
];

const SellerSideBar = (props) => {
  const { user } = useAuth();
  const items = user?.canManagePetroleumInvoices
    ? [...navigation, { to: "/seller-dashboard/petroleum", label: "Petroleum invoices", icon: Fuel }]
    : navigation;
  return <DashboardSidebar {...props} panelLabel="Digital invoicing portal" navigation={items} />;
};

export default SellerSideBar;
