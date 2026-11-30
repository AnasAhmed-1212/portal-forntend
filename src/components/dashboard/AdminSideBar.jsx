import React from "react";
import { Boxes, Building2, FileText, FlaskConical, Fuel, LayoutDashboard, Users, UsersRound } from "lucide-react";
import DashboardSidebar from "./DashboardSidebar";

const navigation = [
  { to: "/admin-dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin-dashboard/invoice", label: "Invoices", icon: FileText },
  { to: "/admin-dashboard/buyer/add/", match: "/admin-dashboard/buyer", label: "Buyers", icon: UsersRound },
  { to: "/admin-dashboard/items", label: "Items", icon: Boxes },
  { to: "/admin-dashboard/petroleum", label: "Petroleum invoices", icon: Fuel },
  { to: "/admin-dashboard/seller", label: "Sellers", icon: Building2, group: "Administration" },
  { to: "/admin-dashboard/users", label: "Users", icon: Users, group: "Administration" },
  { to: "/admin-dashboard/sandbox", label: "FBR Sandbox", icon: FlaskConical, group: "Administration" },
];

const AdminSideBar = (props) => (
  <DashboardSidebar {...props} panelLabel="Administration portal" navigation={navigation} />
);

export default AdminSideBar;
