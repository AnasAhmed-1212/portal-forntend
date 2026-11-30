import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { API_BASE_URL } from "../../lib/api";
import axios from "axios";
import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaSave, FaTimes } from "react-icons/fa";
import { useAuth } from "../../context/authContext.jsx";

const BuyerEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const buyerListPath = user?.role === "admin" ? "/admin-dashboard/buyer/add/" : "/seller-dashboard/buyer/add/";

  const [buyer, setBuyer] = useState({
    buyerName: "",
    ntnNumber: "",
    address: "",
    province: "",
    registrationType: "",
  });

  const [loading, setLoading] = useState(false);

  /* =========================
     FETCH BUYER BY ID
  ========================== */
  useEffect(() => {
    const fetchBuyer = async () => {
      setLoading(true);
      try {
        const response = await axios.get(
          `${API_BASE_URL}/api/buyer/${id}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        if (response.data.success) {
          setBuyer(response.data.data);
        }
      } catch (error) {
        toast.error(error.response?.data?.error || "Error fetching buyer");
      } finally {
        setLoading(false);
      }
    };

    fetchBuyer();
  }, [id]);

  /* =========================
     HANDLE INPUT CHANGE
  ========================== */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setBuyer({ ...buyer, [name]: value });
  };

  /* =========================
     UPDATE BUYER
  ========================== */
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/buyer/${id}`,
        buyer,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (response.data.success) {
        navigate(buyerListPath);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Update failed");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="portal-form page-shell flex items-start justify-center">
      <div className="surface-card w-full max-w-2xl p-6 lg:p-8">

        <div className="mb-6">
          <h3 className="page-heading mb-1 text-center">Edit Buyer</h3>
          <p className="text-slate-600 text-center">Update buyer information</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Buyer Name */}
          <div>
            <Label className="block text-gray-700 font-medium mb-1">
              Buyer Name
            </Label>
            <Input
              name="buyerName"
              value={buyer.buyerName}
              onChange={handleChange}
              type="text"
              className="h-10"
              required
            />
          </div>

          {/* NTN */}
          <div>
            <Label className="block text-gray-700 font-medium mb-1">
              NTN/CNIC {buyer.registrationType === "Unregistered" ? "(Optional)" : "(Required for registered buyers)"}
            </Label>
            <Input
              name="ntnNumber"
              value={buyer.ntnNumber || ""}
              onChange={handleChange}
              type="text"
              className="h-10"
              required={buyer.registrationType === "Registered"}
            />
          </div>

          {/* Address */}
          <div>
            <Label className="block text-gray-700 font-medium mb-1">
              Address
            </Label>
            <Textarea
              name="address"
              value={buyer.address}
              onChange={handleChange}
              rows="3"
              className="min-h-24 resize-y"
              required
            />
          </div>

          {/* Province */}
          <div>
            <Label className="block text-gray-700 font-medium mb-1">
              Province
            </Label>
            <NativeSelect
              name="province"
              value={buyer.province}
              onChange={handleChange}
              required
              className="h-10"
            >
              <option value="">Select Province</option>
              <option value="Sindh">Sindh</option>
              <option value="Punjab">Punjab</option>
              <option value="KPK">KPK</option>
              <option value="Balochistan">Balochistan</option>
              <option value="Islamabad">Islamabad</option>
            </NativeSelect>
          </div>

          {/* Registration Type */}
          <div>
            <Label className="block text-gray-700 font-medium mb-1">
              Registration Type
            </Label>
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
              <FaSave /> Update Buyer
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

export default BuyerEdit;
