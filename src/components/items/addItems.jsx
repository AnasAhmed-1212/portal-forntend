import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { API_BASE_URL, getFbrDate, getFbrReference } from "../../lib/api";
import SellerAssignmentSelect from "../shared/SellerAssignmentSelect";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Combobox } from "@/components/ui/combobox";
import { FaSave, FaTimes } from "react-icons/fa";
import { useAuth } from "../../context/authContext";

const AddItems = () => {
  const { user } = useAuth();
  const [item, setItem] = useState({
    sellerId: "",
    itemName: "",
    sellingPrice: "",
    hsCode: "",
    unitOfMeasurement: "",
    itemSaleType: "",
    taxRate: "",
    sroSchedule: "",
    sroItem: "",
  });

  const [internalSaleTypeId, setInternalSaleTypeId] = useState(null);
  const [selectedRateId, setSelectedRateId] = useState(null);
  const [selectedSroId, setSelectedSroId] = useState(null);

  const [hsCodes, setHsCodes] = useState([]);
  const [uomOptions, setUomOptions] = useState([]);
  const [saleTypeOptions, setSaleTypeOptions] = useState([]);
  const [taxRateOptions, setTaxRateOptions] = useState([]);
  const [sroScheduleOptions, setSroScheduleOptions] = useState([]);
  const [sroItemOptions, setSroItemOptions] = useState([]);

  const [loadingHs, setLoadingHs] = useState(false);
  const [loadingUom, setLoadingUom] = useState(false);
  const [loadingSaleType, setLoadingSaleType] = useState(false);
  const [loadingTax, setLoadingTax] = useState(false);
  const [loadingSro, setLoadingSro] = useState(false);
  const [loadingSroItem, setLoadingSroItem] = useState(false);

  const navigate = useNavigate();

  // Determine navigation path based on user role
  const isAdmin = user?.role === "admin";
  const itemsListPath = isAdmin ? "/admin-dashboard/items" : "/seller-dashboard/items";

  // FBR token must come only from assigned seller
  const referenceSellerId = user?.role === "admin" ? item.sellerId : user?.sellerId?._id;

  // 1. Fetch HS Codes
  useEffect(() => {
    const fetchHsCodes = async () => {
      if (!referenceSellerId) {
        setHsCodes([]);
        return;
      }
      try {
        setLoadingHs(true);
        const response = await getFbrReference("v1/itemdesccode", referenceSellerId);
        const apiData = response.data?.data || response.data || [];
        setHsCodes(apiData.map(code => ({ value: (code.hS_CODE ?? code.HS_CODE), label: `${(code.hS_CODE ?? code.HS_CODE)} - ${code.description}` })));
      } catch (error) { console.error("HS Code Error:", error); }
      finally { setLoadingHs(false); }
    };
    fetchHsCodes();
  }, [referenceSellerId]);

  // 2. Fetch Sale Types
  useEffect(() => {
    const fetchSaleTypes = async () => {
      if (!referenceSellerId) {
        setSaleTypeOptions([]);
        return;
      }
      try {
        setLoadingSaleType(true);
        const response = await getFbrReference("v1/transtypecode", referenceSellerId);
        const apiData = response.data?.data || response.data || [];
        setSaleTypeOptions(apiData.map(type => ({
          value: type.transactioN_DESC ?? type.transaction_DESC,
          label: type.transactioN_DESC ?? type.transaction_DESC,
          transId: type.transactioN_TYPE_ID ?? type.transaction_TYPE_ID
        })));
      } catch (error) { console.error("Sale Type Error:", error); }
      finally { setLoadingSaleType(false); }
    };
    fetchSaleTypes();
  }, [referenceSellerId]);

  // 3. UOM Fetch
  useEffect(() => {
    const fetchUOM = async () => {
      if (!item.hsCode) return;
      try {
        setLoadingUom(true);
        const response = await getFbrReference(`v2/HS_UOM?hs_code=${item.hsCode}&annexure_id=3`, referenceSellerId);
        const uomData = response.data?.data || response.data || [];
        const formatted = uomData.map(u => ({ value: u.description, label: u.description }));
        setUomOptions(formatted);
        if (formatted.length > 0) setItem(prev => ({ ...prev, unitOfMeasurement: formatted[0].value }));
      } catch (error) { console.error("UOM Error:", error); }
      finally { setLoadingUom(false); }
    };
    fetchUOM();
  }, [item.hsCode, referenceSellerId]);

  // 4. Tax Rate Fetch
  useEffect(() => {
    const fetchTaxRates = async () => {
      if (!internalSaleTypeId) return;
      try {
        setLoadingTax(true);
        const response = await getFbrReference(`v2/SaleTypeToRate?date=${getFbrDate()}&transTypeId=${internalSaleTypeId}`, referenceSellerId);
        const apiData = response.data?.data || response.data || [];
        setTaxRateOptions(apiData.map(rate => ({ value: rate.ratE_DESC, label: rate.ratE_DESC, rateId: rate.ratE_ID })));
      } catch (error) { console.error("Tax Rate Error:", error); }
      finally { setLoadingTax(false); }
    };
    fetchTaxRates();
  }, [internalSaleTypeId, referenceSellerId]);

  // 5. SRO Schedule Fetch
  useEffect(() => {
    const fetchSroSchedules = async () => {
      if (!selectedRateId) { setSroScheduleOptions([]); return; }
      try {
        setLoadingSro(true);
        const response = await getFbrReference(`v1/SroSchedule?rate_id=${selectedRateId}&date=${getFbrDate()}`, referenceSellerId);
        const apiData = response.data?.data || response.data || [];
        setSroScheduleOptions(apiData.map(sro => ({ value: sro.srO_DESC ?? sro.sro_DESC, label: sro.srO_DESC ?? sro.sro_DESC, sroId: sro.srO_ID ?? sro.sro_ID })));
      } catch (error) { console.error("SRO Schedule Error:", error); }
      finally { setLoadingSro(false); }
    };
    fetchSroSchedules();
  }, [selectedRateId, referenceSellerId]);

  // 6. SRO Item Fetch
  useEffect(() => {
    const fetchSroItems = async () => {
      if (!selectedSroId) { setSroItemOptions([]); return; }
      try {
        setLoadingSroItem(true);
        const isoDate = new Date().toISOString().split('T')[0];
        const response = await getFbrReference(`v2/SROItem?date=${isoDate}&sro_id=${selectedSroId}`, referenceSellerId);
        const apiData = response.data?.data || response.data || [];
        setSroItemOptions(apiData.map(si => ({ value: si.srO_ITEM_DESC ?? si.sro_ITEM_DESC, label: si.srO_ITEM_DESC ?? si.sro_ITEM_DESC })));
      } catch (error) { console.error("SRO Item Error:", error); }
      finally { setLoadingSroItem(false); }
    };
    fetchSroItems();
  }, [selectedSroId, referenceSellerId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setItem({ ...item, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...item,
        sellingPrice: Number(item.sellingPrice),
        taxRate: item.taxRate.trim()
      };

      const response = await axios.post(`${API_BASE_URL}/api/items/add`, payload, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });

      if (response.data.success) {
        toast.success("Item added successfully");
        navigate(itemsListPath);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Submission failed. Please check if backend expects a Number.");
    }
  };



  return (
    <div className="portal-form page-shell flex items-start justify-center">
      <div className="surface-card w-full max-w-4xl p-6 lg:p-10">
        <h3 className="page-heading mb-8">Add Item</h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          {user?.role === "admin" && <SellerAssignmentSelect value={item.sellerId} onChange={(sellerId) => setItem((prev) => ({ ...prev, sellerId }))} />}
          <div>
            <Label className="block font-semibold mb-2 text-sm">Item Name</Label>
            <Input name="itemName" value={item.itemName} onChange={handleChange} required className="h-10" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
            <div>
              <Label className="block font-semibold mb-2 text-sm">Selling Price</Label>
              <Input name="sellingPrice" type="number" value={item.sellingPrice} onChange={handleChange} required className="h-10" />
            </div>
            <div>
              <Label className="block font-semibold mb-2 text-sm">HS Code</Label>
              <Combobox options={hsCodes} value={hsCodes.find((option) => option.value === item.hsCode)}
                onChange={(opt) => setItem({ ...item, hsCode: opt?.value || "" })}
                isLoading={loadingHs} placeholder="Search HS Code…" />
            </div>
          </div>

          <div>
            <Label className="block font-semibold mb-2 text-sm">Unit of Measurement (UOM)</Label>
            <Combobox options={uomOptions} value={uomOptions.find(o => o.value === item.unitOfMeasurement)} onChange={(opt) => setItem({ ...item, unitOfMeasurement: opt ? opt.value : "" })} isLoading={loadingUom} placeholder="Select UOM"  isDisabled={!item.hsCode} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
            <div>
              <Label className="block font-semibold mb-2 text-sm">Sale Type</Label>
              <Combobox
                options={saleTypeOptions}
                value={saleTypeOptions.find(o => o.value === item.itemSaleType)}
                onChange={(opt) => {
                  setItem({ ...item, itemSaleType: opt ? opt.value : "", taxRate: "", sroSchedule: "", sroItem: "" });
                  setInternalSaleTypeId(opt ? opt.transId : null);
                  setSelectedRateId(null);
                  setSelectedSroId(null);
                }}
                isLoading={loadingSaleType}
                placeholder="Select Sale Type..."


              />
            </div>
            <div>
              <Label className="block font-semibold mb-2 text-sm">FBR Tax Rate</Label>
              <Combobox
                options={taxRateOptions}
                value={taxRateOptions.find(o => o.value === item.taxRate)}
                onChange={(opt) => {
                  setItem({ ...item, taxRate: opt ? opt.value : "", sroSchedule: "", sroItem: "" });
                  setSelectedRateId(opt ? opt.rateId : null);
                  setSelectedSroId(null);
                }}
                isLoading={loadingTax}
                placeholder="Select Tax Rate"

                isDisabled={!internalSaleTypeId}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
            <div>
              <Label className="block font-semibold mb-2 text-sm">SRO Schedule</Label>
              <Combobox
                options={sroScheduleOptions}
                value={sroScheduleOptions.find(o => o.value === item.sroSchedule)}
                onChange={(opt) => {
                  setItem({ ...item, sroSchedule: opt ? opt.value : "", sroItem: "" });
                  setSelectedSroId(opt ? opt.sroId : null);
                }}
                isLoading={loadingSro}
                placeholder="Select SRO Schedule"

                isDisabled={!selectedRateId}
              />
            </div>
            <div>
              <Label className="block font-semibold mb-2 text-sm">SRO Item</Label>
              <Combobox
                options={sroItemOptions}
                value={sroItemOptions.find(o => o.value === item.sroItem)}
                onChange={(opt) => setItem({ ...item, sroItem: opt ? opt.value : "" })}
                isLoading={loadingSroItem}
                placeholder="Select SRO Item"

                isDisabled={!selectedSroId}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Button type="submit" className="h-10 px-4 flex-1">
              <FaSave /> Add Item
            </Button>
            <Button variant="outline" type="button" onClick={() => navigate(itemsListPath)} className="h-10 px-4 flex-1">
              <FaTimes /> Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddItems;
