import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { API_BASE_URL } from "../../lib/api";
import { getFbrReference } from "../../lib/api";
import SellerAssignmentSelect from "../shared/SellerAssignmentSelect";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Combobox } from "@/components/ui/combobox";
import { FaSave, FaTimes } from "react-icons/fa";
import { useAuth } from "../../context/authContext";

const AddBuyer = () => {
  const { user } = useAuth();
  const [buyer, setBuyer] = useState({
    sellerId: "",
    buyerName: "",
    buyerBusinessName: "",
    ntnNumber: "",
    address: "",
    province: "",
    registrationType: "",
  });

  const [provinceOptions, setProvinceOptions] = useState([]);
  const [isLoadingProvinces, setIsLoadingProvinces] = useState(false);

  const navigate = useNavigate();

  // Determine navigation path based on user role
  const isAdmin = user?.role === "admin";
  const buyerListPath = isAdmin ? "/admin-dashboard/buyer/add/" : "/seller-dashboard/buyer/add/";

  // FBR token must come only from assigned seller
  const referenceSellerId = user?.role === "admin" ? buyer.sellerId : user?.sellerId?._id;

  useEffect(() => {
    const fetchProvinces = async () => {
      if (!referenceSellerId) {
        setProvinceOptions([]);
        return;
      }
      try {
        setIsLoadingProvinces(true);
        const response = await getFbrReference("v1/provinces", referenceSellerId);

        // FIXED: Added more robust data checking for FBR API response
        const apiData = response.data?.data || response.data || [];
        const formatted = Array.isArray(apiData)
          ? apiData.map((p) => ({
              value: p.stateProvinceDesc,
              label: p.stateProvinceDesc,
            }))
          : [];
        setProvinceOptions(formatted);
      } catch (error) {
        console.error("Error fetching provinces:", error);
      } finally {
        setIsLoadingProvinces(false);
      }
    };

    fetchProvinces();
  }, [referenceSellerId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setBuyer((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/buyer/`,
        buyer,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      // FIXED: Navigate to list or success page, or reset form
      if (response.data.success || response.status === 201 || response.status === 200) {
        toast.success("Buyer added Successfully");
        navigate(buyerListPath);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Something went wrong while saving.");
    }
  };



  return (
    <div className="portal-form page-shell flex items-start justify-center">
      <div className="surface-card w-full max-w-2xl p-6 lg:p-8">

        <div className="mb-6 border-b pb-5">
          <h3 className="page-heading mb-1">
            Add Buyer
          </h3>
          <p className="text-slate-600">Create a new buyer profile</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {user?.role === "admin" && <SellerAssignmentSelect value={buyer.sellerId} onChange={(sellerId) => setBuyer((prev) => ({ ...prev, sellerId }))} />}
          {/* Buyer Name */}
          <div>
            <Label className="block text-gray-700 font-medium mb-1">Buyer Name</Label>
            <Input
              name="buyerName"
              type="text"
              value={buyer.buyerName}
              onChange={handleChange}
              placeholder="Enter buyer name"
              required
              className="h-10"
            />
          </div>

          {/* FIXED: changed name="buyerName" to name="buyerBusinessName" */}
          <div>
            <Label className="block text-gray-700 font-medium mb-1">Buyer Business Name</Label>
            <Input
              name="buyerBusinessName"
              type="text"
              value={buyer.buyerBusinessName}
              onChange={handleChange}
              placeholder="Enter buyer business name"
              required
              className="h-10"
            />
          </div>

          <div>
            <Label className="block text-gray-700 font-medium mb-1">NTN/CNIC {buyer.registrationType === "Unregistered" ? "(Optional)" : "(Required for registered buyers)"}</Label>
            <Input
              name="ntnNumber"
              type="text"
              value={buyer.ntnNumber || ""}
              onChange={handleChange}
              placeholder="e.g. 1234567-8"
              required={buyer.registrationType === "Registered"}
              className="h-10"
            />
          </div>

          <div>
            <Label className="block text-gray-700 font-medium mb-1">Address</Label>
            <Textarea
              name="address"
              rows="2"
              value={buyer.address}
              onChange={handleChange}
              placeholder="Enter full address"
              required
              className="min-h-24 resize-y"
            />
          </div>

          <div>
            <Label className="block text-gray-700 font-medium mb-1">Province</Label>
            <Combobox
              options={provinceOptions}
              isLoading={isLoadingProvinces}
              placeholder="Search or select province..."
              onChange={(opt) => setBuyer({ ...buyer, province: opt ? opt.value : "" })}
              value={provinceOptions.find((o) => o.value === buyer.province) || null}
            />
          </div>

          <div>
            <Label className="block text-gray-700 font-medium mb-1">Registration Type</Label>
            <NativeSelect
              name="registrationType"
              value={buyer.registrationType}
              onChange={handleChange}
              required
              className="h-10"
            >
              <option value="">Select Type</option>
              <option value="Registered">Registered</option>
              <option value="Unregistered">Unregistered</option>
            </NativeSelect>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button
              type="submit"
              className="h-10 px-4 flex-1"
            >
              <FaSave /> Add Buyer
            </Button>
            <Button variant="outline"
              type="button"
              onClick={() => navigate(-1)}
              className="h-10 px-4 flex-1"
            >
              <FaTimes /> Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddBuyer;
