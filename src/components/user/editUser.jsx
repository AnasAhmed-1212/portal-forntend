import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { SellerTokenStatus } from "@/components/shared/SellerTokenStatus";
import { API_BASE_URL } from "../../lib/api";
import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { FaArrowLeft, FaUser, FaEnvelope, FaLock, FaUserShield, FaBuilding } from "react-icons/fa";

const EditUser = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [sellers, setSellers] = useState([]);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "Employee",
    sellerId: "",
    isActive: true,
    canManagePetroleumInvoices: false,
  });

  // Fetch user data and sellers
  useEffect(() => {
    fetchSellers();
    fetchUser();
  }, [id]);

  const fetchSellers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_BASE_URL}/api/user/sellers-for-assignment`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.data.success) {
        setSellers(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching sellers:", error);
    }
  };

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem("token");

      // Get all users and find the one we need
      const response = await axios.get(`${API_BASE_URL}/api/user/all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        const user = response.data.data.find(u => u._id === id);
        if (user) {
          setFormData({
            name: user.name || "",
            email: user.email || "",
            password: "", // Don't show password
            role: user.role || "Employee",
            sellerId: user.sellerId?._id || "",
            isActive: user.isActive ?? true,
            canManagePetroleumInvoices: user.canManagePetroleumInvoices === true,
          });
        } else {
          toast.error("User not found");
          navigate("/admin-dashboard/users");
        }
      }
    } catch (error) {
      console.error("Error fetching user:", error);
      toast.error("Error fetching user");
    } finally {
      setFetching(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;
    setFormData({
      ...formData,
      [name]: nextValue,
      ...(name === "role" && nextValue === "admin" ? { sellerId: "" } : {}),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (formData.role === "Employee" && !formData.sellerId) {
      toast.error("Please assign a seller for employee user.");
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const userData = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
        sellerId: formData.role === "admin" ? null : formData.sellerId || null,
        isActive: formData.isActive,
        canManagePetroleumInvoices: formData.canManagePetroleumInvoices,
      };

      // Only include password if provided
      if (formData.password) {
        userData.password = formData.password;
      }

      const response = await axios.put(`${API_BASE_URL}/api/user/${id}`, userData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        toast.success("User updated successfully");
        navigate("/admin-dashboard/users");
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Error updating user");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-slate-500">Loading user data...</div>
      </div>
    );
  }

  return (
    <div className="portal-form page-shell"><div className="mx-auto max-w-2xl">
      {/* Header */}
      <div className="mb-6">
        <Button variant="ghost" type="button"
          onClick={() => navigate("/admin-dashboard/users")}
          className="mb-4 -ml-2 h-9 text-muted-foreground"
        >
          <FaArrowLeft />
          <span>Back to Users</span>
        </Button>
        <h1 className="text-2xl font-bold text-slate-900">Edit User</h1>
        <p className="text-sm text-slate-500 mt-1">
          Update user information and seller assignment
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="surface-card p-6">
        {/* Name */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Full Name <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaUser className="text-slate-400" />
            </div>
            <Input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="h-10 pl-10"
              placeholder="Enter full name"
            />
          </div>
        </div>

        {/* Email */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Email Address <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaEnvelope className="text-slate-400" />
            </div>
            <Input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="h-10 pl-10"
              placeholder="Enter email address"
            />
          </div>
        </div>

        {/* Password - Optional for update */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Password <span className="text-slate-400">(Leave empty to keep current)</span>
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaLock className="text-slate-400" />
            </div>
            <Input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              minLength={6}
              className="h-10 pl-10"
              placeholder="Enter new password (min 6 characters)"
            />
          </div>
        </div>

        {/* Role */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Role <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaUserShield className="text-slate-400" />
            </div>
            <NativeSelect
              name="role"
              value={formData.role}
              onChange={handleChange}
              required
              className="h-10 pl-10"
            >
              <option value="Employee">Employee</option>
              <option value="admin">Admin</option>
            </NativeSelect>
          </div>
        </div>

        {/* Assign Seller */}
        <div className="mb-4">
          <Label htmlFor="user-seller" className="block text-sm font-medium text-slate-700 mb-2">
            Assign Seller
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaBuilding className="text-slate-400" />
            </div>
            <NativeSelect
              id="user-seller" name="sellerId"
              value={formData.sellerId}
              onChange={handleChange}
              disabled={formData.role === "admin"}
              className="h-10 pl-10"
            >
              <option value="">Select seller</option>
              {sellers.map((seller) => (
                <option key={seller._id} value={seller._id}>
                  {seller.sellerBusinessName} ({seller.sellerNTNCNIC}){seller.isActive ? "" : " - Inactive"}
                </option>
              ))}
            </NativeSelect>
          </div>
          {formData.role !== "admin" && <SellerTokenStatus key={formData.sellerId} sellerId={formData.sellerId} />}
          <p className="text-xs text-slate-500 mt-1">
            Leave empty for admin users. Employees must be assigned to a seller.
          </p>
        </div>

        <div className="mb-6 rounded-lg border p-4">
          <Label className="flex items-center gap-3">
            <Checkbox id="canManagePetroleumInvoices" name="canManagePetroleumInvoices" checked={formData.canManagePetroleumInvoices} onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, canManagePetroleumInvoices: checked === true }))} disabled={formData.role === "admin"} />
            <span className="text-sm font-medium">Allow petroleum invoices</span>
          </Label>
          <p className="mt-2 text-xs text-muted-foreground">Enables the separate petroleum section for this user. Administrators always have access.</p>
        </div>
        {/* Active Status */}
        <div className="mb-6">
          <Label className="flex items-center gap-3 cursor-pointer">
            <Checkbox id="isActive" name="isActive" checked={formData.isActive} onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isActive: checked === true }))} />
            <span className="text-sm text-slate-700">Active</span>
          </Label>
        </div>

        {/* Buttons */}
        <div className="flex gap-4">
          <Button
            type="submit"
            disabled={loading}
            className="h-10 px-4 flex-1"
          >
            {loading ? "Updating..." : "Update User"}
          </Button>
          <Button variant="outline"
            type="button"
            onClick={() => navigate("/admin-dashboard/users")}
            className="h-10 px-4 flex-1"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div></div>
  );
};

export default EditUser;

