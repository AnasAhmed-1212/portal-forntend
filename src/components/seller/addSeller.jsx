import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { API_BASE_URL } from "../../lib/api";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaArrowLeft, FaBuilding, FaMapMarkerAlt, FaPhone, FaEnvelope, FaKey } from "react-icons/fa";

const AddSeller = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    sellerBusinessName: "",
    sellerNTNCNIC: "",
    sellerProvince: "",
    sellerAddress: "",
    sellerEmail: "",
    sellerPhone: "",
    fbrToken: "",
    isActive: true,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API_BASE_URL}/api/seller/add`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        toast.success("Seller created successfully");
        navigate("/admin-dashboard/seller");
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Error creating seller");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="portal-form page-shell"><div className="mx-auto max-w-2xl">
      {/* Header */}
      <div className="mb-6">
        <Button variant="ghost" type="button"
          onClick={() => navigate("/admin-dashboard/seller")}
          className="mb-4 -ml-2 h-9 text-muted-foreground"
        >
          <FaArrowLeft />
          <span>Back to Sellers</span>
        </Button>
        <h1 className="text-2xl font-bold text-slate-900">Add New Seller</h1>
        <p className="text-sm text-slate-500 mt-1">
          Create a new seller/business account
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="surface-card p-6">
        {/* Business Name */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Business Name <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaBuilding className="text-slate-400" />
            </div>
            <Input
              type="text"
              name="sellerBusinessName"
              value={formData.sellerBusinessName}
              onChange={handleChange}
              required
              className="h-10 pl-10"
              placeholder="Enter business name"
            />
          </div>
        </div>

        {/* NTN/CNIC */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            NTN/CNIC <span className="text-red-500">*</span>
          </Label>
          <Input
            type="text"
            name="sellerNTNCNIC"
            value={formData.sellerNTNCNIC}
            onChange={handleChange}
            required
            className="h-10"
            placeholder="Enter NTN or CNIC"
          />
        </div>

        {/* Province */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Province <span className="text-red-500">*</span>
          </Label>
          <NativeSelect
            name="sellerProvince"
            value={formData.sellerProvince}
            onChange={handleChange}
            required
            className="h-10"
          >
            <option value="">Select Province</option>
            <option value="Punjab">Punjab</option>
            <option value="Sindh">Sindh</option>
            <option value="Khyber Pakhtunkhwa">Khyber Pakhtunkhwa</option>
            <option value="Balochistan">Balochistan</option>
            <option value="Gilgit-Baltistan">Gilgit-Baltistan</option>
            <option value="Azad Jammu Kashmir">Azad Jammu Kashmir</option>
          </NativeSelect>
        </div>

        {/* Address */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Address <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaMapMarkerAlt className="text-slate-400" />
            </div>
            <Input
              type="text"
              name="sellerAddress"
              value={formData.sellerAddress}
              onChange={handleChange}
              required
              className="h-10 pl-10"
              placeholder="Enter address"
            />
          </div>
        </div>

        {/* Email */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Email
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaEnvelope className="text-slate-400" />
            </div>
            <Input
              type="email"
              name="sellerEmail"
              value={formData.sellerEmail}
              onChange={handleChange}
              className="h-10 pl-10"
              placeholder="Enter email (optional)"
            />
          </div>
        </div>

        {/* Phone */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            Phone
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaPhone className="text-slate-400" />
            </div>
            <Input
              type="text"
              name="sellerPhone"
              value={formData.sellerPhone}
              onChange={handleChange}
              className="h-10 pl-10"
              placeholder="Enter phone (optional)"
            />
          </div>
        </div>

        {/* FBR Token */}
        <div className="mb-4">
          <Label className="block text-sm font-medium text-slate-700 mb-2">
            FBR API Token <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaKey className="text-slate-400" />
            </div>
            <Input
              type="password"
              autoComplete="new-password"
              name="fbrToken"
              value={formData.fbrToken}
              onChange={handleChange}
              required
              className="h-10 pl-10"
              placeholder="Enter FBR API token"
            />
          </div>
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
            {loading ? "Creating..." : "Create Seller"}
          </Button>
          <Button variant="outline"
            type="button"
            onClick={() => navigate("/admin-dashboard/seller")}
            className="h-10 px-4 flex-1"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div></div>
  );
};

export default AddSeller;

