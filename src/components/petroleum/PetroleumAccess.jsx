import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/authContext";

export default function PetroleumAccess({ children }) {
  const { user } = useAuth();
  if (user?.role === "admin" || user?.canManagePetroleumInvoices) return children;
  return <Navigate to="/seller-dashboard" replace />;
}
