import { useWorkspaceFeedback } from "@/components/shared/WorkspaceFeedback";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { API_BASE_URL } from "../../lib/api";
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  FaCheckCircle,
  FaFlask,
  FaLock,
  FaPlus,
  FaRedo,
  FaSave,
  FaSpinner,
  FaTimesCircle,
  FaTrash,
} from "react-icons/fa";
import SandboxInvoiceFields from "./SandboxInvoiceFields";

const provinces = [
  "Punjab",
  "Sindh",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Islamabad Capital Territory",
  "Gilgit-Baltistan",
  "Azad Jammu and Kashmir",
];

const emptySeller = {
  sellerNTNCNIC: "",
  sellerBusinessName: "",
  sellerProvince: "Sindh",
  sellerAddress: "",
  sandboxToken: "",
};

const emptyBuyer = {
  buyerNTNCNIC: "",
  buyerBusinessName: "",
  buyerProvince: "Sindh",
  buyerAddress: "",
  buyerRegistrationType: "Registered",
  invoiceRefNo: "",
};

const fieldClass = "form-control";
const labelClass = "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground";

const readableMessage = (value) => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(readableMessage).filter(Boolean).join("; ");
  if (value && typeof value === "object") return JSON.stringify(value);
  return "";
};

const responseMessage = (error, fallback) => {
  if (error.response?.status === 404 && String(error.config?.url || "").includes("/api/sandbox")) {
    return "Sandbox backend API not found (404). Deploy the updated server before using this page.";
  }
  return (
    readableMessage(error.response?.data?.error) ||
    readableMessage(error.response?.data?.message) ||
    readableMessage(error.message) ||
    fallback
  );
};

const SandboxPanel = () => {
  const { confirm } = useWorkspaceFeedback();
  const [sandboxSellers, setSandboxSellers] = useState([]);
  const [sandboxBuyers, setSandboxBuyers] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [activity, setActivity] = useState("");
  const [sector, setSector] = useState("");
  const [selectedSellerId, setSelectedSellerId] = useState("");
  const [selectedBuyerId, setSelectedBuyerId] = useState("");
  const [selectedScenarioId, setSelectedScenarioId] = useState("SN001");
  const [sellerForm, setSellerForm] = useState(emptySeller);
  const [buyerForm, setBuyerForm] = useState(emptyBuyer);
  const [itemForm, setItemForm] = useState({});
  const [scenarioResults, setScenarioResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState("");
  const [notice, setNotice] = useState(null);
  const [lastExchange, setLastExchange] = useState(null);

  const headers = useMemo(
    () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` }),
    []
  );

  const selectedSeller = useMemo(
    () => sandboxSellers.find((seller) => seller._id === selectedSellerId) || null,
    [sandboxSellers, selectedSellerId]
  );
  const profileScenarios = profiles[activity]?.[sector];
  const visibleScenarios = profileScenarios ? scenarios.filter(({ id }) => profileScenarios.includes(id)) : scenarios;
  const selectedScenario = visibleScenarios.find((scenario) => scenario.id === selectedScenarioId);
  const buyerMismatch = selectedScenario?.buyerRegistrationRequired &&
    buyerForm.buyerRegistrationType !== selectedScenario.buyerRegistrationType;
  const resultByScenario = useMemo(
    () => Object.fromEntries(scenarioResults.map((result) => [result.scenarioId, result])),
    [scenarioResults]
  );

  const applySeller = useCallback((seller) => {
    setSelectedSellerId(seller._id);
    setSellerForm({
      sellerNTNCNIC: seller.sellerNTNCNIC || "",
      sellerBusinessName: seller.sellerBusinessName || "",
      sellerProvince: seller.sellerProvince || "Sindh",
      sellerAddress: seller.sellerAddress || "",
      sandboxToken: "",
    });
    setScenarioResults(seller.scenarioResults || []);
    setNotice(null);
    setLastExchange(null);
  }, []);

  const applyBuyer = useCallback((buyer) => {
    setSelectedBuyerId(buyer._id);
    setBuyerForm({
      buyerNTNCNIC: buyer.buyerNTNCNIC || "",
      buyerBusinessName: buyer.buyerBusinessName || "",
      buyerProvince: buyer.buyerProvince || "Sindh",
      buyerAddress: buyer.buyerAddress || "",
      buyerRegistrationType: buyer.buyerRegistrationType || "Registered",
      invoiceRefNo: buyer.invoiceRefNo || "",
    });
    setNotice(null);
    setLastExchange(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const loadSandbox = async () => {
      const options = { headers, signal: controller.signal };
      const [sellers, buyers, catalog] = await Promise.allSettled([
        axios.get(`${API_BASE_URL}/api/sandbox/sellers`, options),
        axios.get(`${API_BASE_URL}/api/sandbox/buyers`, options),
        axios.get(`${API_BASE_URL}/api/sandbox/scenarios`, options),
      ]);
      if (controller.signal.aborted) return;

      if (sellers.status === "fulfilled") {
        const loadedSellers = sellers.value.data.data || [];
        setSandboxSellers(loadedSellers);
        if (loadedSellers.length) applySeller(loadedSellers[0]);
      }
      if (catalog.status === "fulfilled") {
        const loadedScenarios = catalog.value.data.data || [];
        setScenarios(loadedScenarios);
        setProfiles(catalog.value.data.profiles || {});
        if (loadedScenarios.length) {
          setSelectedScenarioId(loadedScenarios[0].id);
          setItemForm(loadedScenarios[0].item);
        }
      }
      if (buyers.status === "fulfilled") {
        const loadedBuyers = buyers.value.data.data || [];
        setSandboxBuyers(loadedBuyers);
        const initialBuyer = loadedBuyers.find((buyer) => buyer.buyerRegistrationType === "Registered") || loadedBuyers[0];
        if (initialBuyer) applyBuyer(initialBuyer);
      }
      const failures = [sellers, buyers, catalog].filter((result) => result.status === "rejected");
      if (failures.length) {
        setNotice({ type: "error", text: failures.map(({ reason }) => responseMessage(reason, "Unable to load sandbox")).join(" ") });
      }
      setLoading(false);
    };
    loadSandbox();
    return () => controller.abort();
  }, [applyBuyer, applySeller, headers]);

  const startNewSeller = () => {
    setSelectedSellerId("");
    setSellerForm(emptySeller);
    setScenarioResults([]);
    setNotice(null);
    setLastExchange(null);
  };

  const startNewBuyer = () => {
    setSelectedBuyerId("");
    setBuyerForm({
      ...emptyBuyer,
      buyerRegistrationType: selectedScenario?.buyerRegistrationType || "Registered",
    });
    setNotice(null);
    setLastExchange(null);
  };

  const replaceSeller = (updatedSeller) => {
    setSandboxSellers((current) => {
      const exists = current.some((seller) => seller._id === updatedSeller._id);
      return exists
        ? current.map((seller) => seller._id === updatedSeller._id ? updatedSeller : seller)
        : [updatedSeller, ...current];
    });
  };

  const assignSeller = async () => {
    setBusyAction("assign");
    setNotice(null);
    try {
      const response = selectedSellerId
        ? await axios.put(`${API_BASE_URL}/api/sandbox/sellers/${selectedSellerId}`, sellerForm, { headers })
        : await axios.post(`${API_BASE_URL}/api/sandbox/sellers`, sellerForm, { headers });
      const assignedSeller = response.data.data;
      replaceSeller(assignedSeller);
      applySeller(assignedSeller);
      setNotice({ type: "success", text: response.data.message || "Sandbox seller assigned." });
    } catch (error) {
      setNotice({ type: "error", text: responseMessage(error, "Unable to assign sandbox seller") });
    } finally {
      setBusyAction("");
    }
  };

  const deleteSeller = async () => {
    if (!selectedSellerId || !await confirm("Remove this sandbox seller and all scenario progress?")) return;
    setBusyAction("delete");
    setNotice(null);
    try {
      await axios.delete(`${API_BASE_URL}/api/sandbox/sellers/${selectedSellerId}`, { headers });
      const remaining = sandboxSellers.filter((seller) => seller._id !== selectedSellerId);
      setSandboxSellers(remaining);
      if (remaining[0]) applySeller(remaining[0]);
      else startNewSeller();
      setNotice({ type: "success", text: "Sandbox seller removed." });
    } catch (error) {
      setNotice({ type: "error", text: responseMessage(error, "Unable to remove sandbox seller") });
    } finally {
      setBusyAction("");
    }
  };

  const replaceBuyer = (updatedBuyer) => {
    setSandboxBuyers((current) => {
      const exists = current.some((buyer) => buyer._id === updatedBuyer._id);
      return exists
        ? current.map((buyer) => buyer._id === updatedBuyer._id ? updatedBuyer : buyer)
        : [updatedBuyer, ...current];
    });
  };

  const saveBuyer = async () => {
    setBusyAction("buyer-save");
    setNotice(null);
    try {
      const response = selectedBuyerId
        ? await axios.put(`${API_BASE_URL}/api/sandbox/buyers/${selectedBuyerId}`, buyerForm, { headers })
        : await axios.post(`${API_BASE_URL}/api/sandbox/buyers`, buyerForm, { headers });
      const savedBuyer = response.data.data;
      replaceBuyer(savedBuyer);
      applyBuyer(savedBuyer);
      setNotice({ type: "success", text: response.data.message || "Sandbox buyer saved." });
    } catch (error) {
      setNotice({ type: "error", text: responseMessage(error, "Unable to save sandbox buyer") });
    } finally {
      setBusyAction("");
    }
  };

  const deleteBuyer = async () => {
    if (!selectedBuyerId || !await confirm("Remove this buyer from the shared Sandbox list?")) return;
    setBusyAction("buyer-delete");
    setNotice(null);
    try {
      await axios.delete(`${API_BASE_URL}/api/sandbox/buyers/${selectedBuyerId}`, { headers });
      const remaining = sandboxBuyers.filter((buyer) => buyer._id !== selectedBuyerId);
      setSandboxBuyers(remaining);
      if (remaining[0]) applyBuyer(remaining[0]);
      else startNewBuyer();
      setNotice({ type: "success", text: "Sandbox buyer removed." });
    } catch (error) {
      setNotice({ type: "error", text: responseMessage(error, "Unable to remove sandbox buyer") });
    } finally {
      setBusyAction("");
    }
  };

  const selectScenario = (scenario) => {
    setSelectedScenarioId(scenario.id);
    setItemForm(scenario.item);
    if (scenario.buyerRegistrationRequired && buyerForm.buyerRegistrationType !== scenario.buyerRegistrationType) {
      const matchingBuyer = sandboxBuyers.find((buyer) => buyer.buyerRegistrationType === scenario.buyerRegistrationType);
      if (matchingBuyer) applyBuyer(matchingBuyer);
    }
    setNotice(null);
    setLastExchange(null);
  };

  const runScenario = async (action) => {
    if (!selectedSeller?.isAssigned) {
      setNotice({ type: "error", text: "Assign the sandbox seller and token first." });
      return;
    }
    setBusyAction(action);
    setNotice(null);
    setLastExchange(null);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/sandbox/run`,
        {
          sellerId: selectedSellerId,
          scenarioId: selectedScenarioId,
          action,
          buyer: buyerForm,
          item: itemForm,
        },
        { headers }
      );
      const data = response.data;
      const nextResults = [
        ...scenarioResults.filter((entry) => entry.scenarioId !== selectedScenarioId),
        { scenarioId: selectedScenarioId, status: data.status, lastResponse: data.fbrResponse },
      ];
      setScenarioResults(nextResults);
      replaceSeller({ ...selectedSeller, scenarioResults: nextResults });
      setLastExchange({ payload: data.requestPayload, response: data.fbrResponse, status: data.fbrHttpStatus, phase: data.phase });
      setNotice({
        type: "success",
        section: "scenario",
        text: action === "post" ? `${selectedScenarioId} cleared successfully.` : `${selectedScenarioId} is valid.`,
      });
    } catch (error) {
      const data = error.response?.data;
      if (data?.requestPayload || data?.fbrResponse) {
        setLastExchange({ payload: data.requestPayload, response: data.fbrResponse, status: data.fbrHttpStatus, phase: data.phase });
      }
      let nextResults = scenarioResults;
      if (data?.status) {
        nextResults = [
          ...scenarioResults.filter((entry) => entry.scenarioId !== selectedScenarioId),
          { scenarioId: selectedScenarioId, status: data.status, lastResponse: data.fbrResponse },
        ];
        setScenarioResults(nextResults);
      }
      if (data?.status) {
        replaceSeller({ ...selectedSeller, scenarioResults: nextResults });
      }
      setNotice({
        type: "error",
        section: "scenario",
        text: responseMessage(error, "Sandbox request failed"),
      });
    } finally {
      setBusyAction("");
    }
  };

  const resetProgress = async () => {
    if (!selectedSellerId || !await confirm("Reset all scenario results for this sandbox seller?", { action: "Reset progress" })) return;
    setBusyAction("reset");
    setNotice(null);
    try {
      await axios.delete(`${API_BASE_URL}/api/sandbox/sellers/${selectedSellerId}/progress`, { headers });
      setScenarioResults([]);
      replaceSeller({ ...selectedSeller, scenarioResults: [] });
      setLastExchange(null);
      setNotice({ type: "success", text: "Scenario progress reset." });
    } catch (error) {
      setNotice({ type: "error", text: responseMessage(error, "Unable to reset progress") });
    } finally {
      setBusyAction("");
    }
  };

  const updateSeller = (field, value) => setSellerForm((current) => ({ ...current, [field]: value }));
  const updateBuyer = (field, value) => setBuyerForm((current) => ({ ...current, [field]: value }));
  const updateItem = (field, value) => setItemForm((current) => ({ ...current, [field]: value }));

  if (loading) {
    return <div className="flex min-h-[70vh] items-center justify-center text-blue-600"><FaSpinner className="mr-3 animate-spin" /> Loading sandbox...</div>;
  }

  return (
    <div className="portal-form page-shell page-container space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-700"><FaFlask /></div>
          <div>
            <h1 className="page-heading">FBR Sandbox</h1>
            <p className="page-description">Assign a seller and token once, then reuse those seller fields in every selected scenario.</p>
          </div>
        </div>
        {selectedSeller?.isAssigned && (
          <Button variant="outline" type="button" onClick={resetProgress} disabled={Boolean(busyAction)} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <FaRedo /> Reset Progress
          </Button>
        )}
      </div>

      {notice && notice.section !== "scenario" && (
        <div className={`rounded-lg border px-4 py-3 text-sm ${notice.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {notice.text}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="surface-card p-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Sandbox Sellers</h2>
              <p className="text-xs text-slate-500">Separate from portal sellers</p>
            </div>
            <Button type="button" onClick={startNewSeller} disabled={Boolean(busyAction)} className="rounded-lg bg-blue-600 p-2 text-white hover:bg-blue-700" title="Add sandbox seller"><FaPlus /></Button>
          </div>
          <div className="space-y-2">
            {!sandboxSellers.length && <div className="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">No sandbox sellers yet.</div>}
            {sandboxSellers.map((seller) => (
              <Button variant="outline" key={seller._id} type="button" onClick={() => applySeller(seller)} disabled={Boolean(busyAction)} className={`h-auto min-w-0 flex-col items-stretch justify-center gap-0 whitespace-normal w-full rounded-xl border p-3 text-left transition ${seller._id === selectedSellerId ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-blue-300"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-800">{seller.sellerBusinessName}</div>
                    <div className="text-xs text-slate-500">{seller.sellerNTNCNIC}</div>
                  </div>
                  {seller.isAssigned ? <FaCheckCircle className="mt-0.5 shrink-0 text-emerald-500" title="Seller assigned" /> : <FaLock className="mt-0.5 shrink-0 text-amber-500" title="Assignment required" />}
                </div>
                <div className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{seller.scenarioResults?.filter((entry) => entry.status === "Cleared").length || 0} cleared</div>
              </Button>
            ))}
          </div>
        </aside>

        <section className="surface-card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">{selectedSellerId ? "Sandbox Seller Details" : "Add Sandbox Seller"}</h2>
              <p className="text-xs text-slate-500">These saved seller fields are inserted automatically into every scenario payload.</p>
            </div>
            {selectedSeller?.isAssigned && <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700"><FaCheckCircle /> Assigned</span>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label className="grid gap-1"><span className={labelClass}>Seller NTN/CNIC</span><Input className={fieldClass} value={sellerForm.sellerNTNCNIC} onChange={(event) => updateSeller("sellerNTNCNIC", event.target.value)} placeholder="7 or 13 digits" /></Label>
            <Label className="grid gap-1"><span className={labelClass}>Business Name</span><Input className={fieldClass} value={sellerForm.sellerBusinessName} onChange={(event) => updateSeller("sellerBusinessName", event.target.value)} /></Label>
            <Label className="grid gap-1"><span className={labelClass}>Province</span><NativeSelect className={fieldClass} value={sellerForm.sellerProvince} onChange={(event) => updateSeller("sellerProvince", event.target.value)}>{provinces.map((province) => <option key={province}>{province}</option>)}</NativeSelect></Label>
            <Label className="grid gap-1"><span className={labelClass}>Address</span><Input className={fieldClass} value={sellerForm.sellerAddress} onChange={(event) => updateSeller("sellerAddress", event.target.value)} /></Label>
            <Label className="sm:col-span-2">
              <span className={labelClass}>FBR Sandbox API Token</span>
              <Input type="password" className={fieldClass} value={sellerForm.sandboxToken} onChange={(event) => updateSeller("sandboxToken", event.target.value)} placeholder={selectedSeller?.hasSandboxToken ? "Leave blank to keep the saved token" : "Paste seller sandbox token"} autoComplete="new-password" />
            </Label>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="button" onClick={assignSeller} disabled={Boolean(busyAction)} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50">
              {busyAction === "assign" ? <FaSpinner className="animate-spin" /> : selectedSellerId ? <FaSave /> : <FaCheckCircle />}
              {selectedSellerId ? "Update Seller Assignment" : "Assign & Add Seller"}
            </Button>
            {selectedSellerId && <Button variant="destructive" type="button" onClick={deleteSeller} disabled={Boolean(busyAction)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"><FaTrash /> Remove</Button>}
          </div>
        </section>
      </div>

      <section className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="surface-card p-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Shared Sandbox Buyers</h2>
              <p className="text-xs text-slate-500">Available to all sandbox sellers</p>
            </div>
            <Button type="button" onClick={startNewBuyer} disabled={Boolean(busyAction)} className="rounded-lg bg-blue-600 p-2 text-white hover:bg-blue-700" title="Add sandbox buyer"><FaPlus /></Button>
          </div>
          <div className="space-y-2">
            {!sandboxBuyers.length && <div className="rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">No sandbox buyers yet.</div>}
            {sandboxBuyers.map((buyer) => (
              <Button variant="outline" key={buyer._id} type="button" onClick={() => applyBuyer(buyer)} disabled={Boolean(busyAction)}
                aria-pressed={buyer._id === selectedBuyerId}
                className={`h-auto min-w-0 flex-col items-stretch justify-center gap-0 whitespace-normal w-full rounded-xl border p-3 text-left transition ${buyer._id === selectedBuyerId ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-blue-300"}`}>
                <div className="truncate text-sm font-bold text-slate-800">{buyer.buyerBusinessName}</div>
                <div className="text-xs text-slate-500">{buyer.buyerNTNCNIC}</div>
                <div className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{buyer.buyerRegistrationType}</div>
              </Button>
            ))}
          </div>
        </aside>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h2 className="font-bold text-slate-900">{selectedBuyerId ? "Sandbox Buyer Details" : "Add Sandbox Buyer"}</h2>
            <p className="text-xs text-slate-500">The selected buyer stays selected when you switch sellers.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Label className="grid gap-1"><span className={labelClass}>Buyer NTN/CNIC</span><Input className={fieldClass} value={buyerForm.buyerNTNCNIC} onChange={(event) => updateBuyer("buyerNTNCNIC", event.target.value)} placeholder="7 or 13 digits" /></Label>
            <Label className="grid gap-1"><span className={labelClass}>Business Name</span><Input className={fieldClass} value={buyerForm.buyerBusinessName} onChange={(event) => updateBuyer("buyerBusinessName", event.target.value)} /></Label>
            <Label className="grid gap-1"><span className={labelClass}>Province</span><NativeSelect className={fieldClass} value={buyerForm.buyerProvince} onChange={(event) => updateBuyer("buyerProvince", event.target.value)}>{provinces.map((province) => <option key={province}>{province}</option>)}</NativeSelect></Label>
            <Label className="grid gap-1"><span className={labelClass}>Registration Type</span><NativeSelect className={fieldClass} value={buyerForm.buyerRegistrationType} onChange={(event) => updateBuyer("buyerRegistrationType", event.target.value)}><option>Registered</option><option>Unregistered</option></NativeSelect></Label>
            <Label className="grid gap-1"><span className={labelClass}>Address</span><Input className={fieldClass} value={buyerForm.buyerAddress} onChange={(event) => updateBuyer("buyerAddress", event.target.value)} /></Label>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="button" onClick={saveBuyer} disabled={Boolean(busyAction)} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50">
              {busyAction === "buyer-save" ? <FaSpinner className="animate-spin" /> : selectedBuyerId ? <FaSave /> : <FaPlus />}
              {selectedBuyerId ? "Update Buyer" : "Add Buyer"}
            </Button>
            {selectedBuyerId && <Button variant="destructive" type="button" onClick={deleteBuyer} disabled={Boolean(busyAction)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"><FaTrash /> Remove</Button>}
          </div>
        </div>
      </section>

      {!selectedSeller?.isAssigned ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center">
          <FaLock className="mx-auto mb-3 text-2xl text-amber-500" />
          <h2 className="font-bold text-amber-900">Scenarios are locked</h2>
          <p className="mt-1 text-sm text-amber-700">Add or select an assigned sandbox seller to show SN001–SN028.</p>
        </section>
      ) : (
        <>
          <section className="surface-card p-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900">FBR Sandbox Scenarios</h2>
                <p className="text-xs text-slate-600">
                  Filter using the seller’s Business Nature and Sector in IRIS. SN026–SN028 require retailer registration.{" "}
                  <a
                    href="https://download1.fbr.gov.pk/Docs/20257301172130815TechnicalDocumentationforDIAPIV1.12.pdf#page=46"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-blue-700 underline"
                  >
                    FBR scenario guide
                  </a>
                </p>
              </div>
              <div className="text-sm text-slate-600"><strong>{visibleScenarios.filter(({ id }) => resultByScenario[id]?.status === "Cleared").length}</strong> / {visibleScenarios.length} cleared in this view</div>
            </div>
            {Object.keys(profiles).length > 0 && (
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1">
                  <Label htmlFor="sandbox-business-nature" className={labelClass}>Business Nature</Label>
                  <NativeSelect
                    id="sandbox-business-nature"
                    className={fieldClass}
                    value={activity}
                    onChange={(event) => { setActivity(event.target.value); setSector(""); setNotice(null); setLastExchange(null); }}
                    disabled={Boolean(busyAction)}
                  >
                    <option value="">All business activities</option>
                    {Object.keys(profiles).map((name) => <option key={name}>{name}</option>)}
                  </NativeSelect>
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="sandbox-sector" className={labelClass}>Sector</Label>
                  <NativeSelect
                    id="sandbox-sector"
                    className={fieldClass}
                    value={sector}
                    onChange={(event) => { setSector(event.target.value); setNotice(null); setLastExchange(null); }}
                    disabled={!activity || Boolean(busyAction)}
                  >
                    <option value="">Choose the seller’s sector</option>
                    {Object.keys(profiles[activity] || {}).map((name) => <option key={name}>{name}</option>)}
                  </NativeSelect>
                </div>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {visibleScenarios.map((scenario) => {
                const result = resultByScenario[scenario.id];
                const isSelected = scenario.id === selectedScenarioId;
                return (
                  <Button variant="outline" key={scenario.id} type="button" aria-pressed={isSelected} onClick={() => selectScenario(scenario)} disabled={Boolean(busyAction)} className={`h-auto min-w-0 flex-col items-stretch justify-center gap-0 whitespace-normal rounded-xl border p-4 text-left transition ${isSelected ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-slate-200 bg-white hover:border-blue-300"}`}>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-bold text-blue-700">{scenario.id}</span>
                      {result?.status === "Cleared" ? <FaCheckCircle className="text-emerald-500" title="Cleared" /> : result?.status === "Failed" ? <FaTimesCircle className="text-red-500" title="Failed" /> : result?.status === "Valid" ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">VALID</span> : <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />}
                    </div>
                    <div className="text-sm font-semibold text-slate-800">{scenario.title}</div>
                    <div className="mt-1 line-clamp-2 text-xs text-slate-500">{scenario.description}</div>
                  </Button>
                );
              })}
            </div>
          </section>

          {selectedScenario && (
            <section className="surface-card p-5">
              <div className="mb-4">
                <h2 className="font-bold text-slate-900">Selected: {selectedScenario.id} — {selectedScenario.title}</h2>
                <p className="text-xs text-slate-500">Review the item before validating or clearing this scenario.</p>
              </div>
              <SandboxInvoiceFields
                key={selectedScenario.id}
                scenario={selectedScenario}
                item={itemForm}
                sellerId={selectedSellerId}
                headers={headers}
                onChange={updateItem}
                disabled={Boolean(busyAction)}
              />
              {buyerMismatch && (
                <p className="mt-3 text-sm text-amber-800">
                  Buyer registration for {selectedScenarioId} must be {selectedScenario.buyerRegistrationType}. Choose a buyer from the shared list.
                </p>
              )}
              {notice?.section === "scenario" && (
                <div role="status" className={`mt-4 whitespace-pre-line rounded-lg border px-4 py-3 text-sm ${notice.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>
                  {notice.text}
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                <Button variant="outline" type="button" onClick={() => runScenario("validate")} disabled={Boolean(busyAction) || buyerMismatch} className="inline-flex items-center gap-2 rounded-lg border border-blue-600 bg-white px-5 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50">
                  {busyAction === "validate" ? <FaSpinner className="animate-spin" /> : <FaCheckCircle />} Validate Selected
                </Button>
                <Button type="button" onClick={() => runScenario("post")} disabled={Boolean(busyAction) || buyerMismatch} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50">
                  {busyAction === "post" ? <FaSpinner className="animate-spin" /> : <FaFlask />} Publish Selected Scenario
                </Button>
              </div>
            </section>
          )}

          {lastExchange && (
            <section className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-slate-100 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">Last FBR Exchange</h2>
                {lastExchange.status && (
                  <span className="text-sm text-slate-300">{lastExchange.phase === "post" ? "Publication" : "Validation"} · HTTP {lastExchange.status}</span>
                )}
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                <div><div className="mb-2 text-xs font-semibold uppercase text-slate-400">Request Payload</div><pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-4 text-xs">{JSON.stringify(lastExchange.payload, null, 2)}</pre></div>
                <div><div className="mb-2 text-xs font-semibold uppercase text-slate-400">FBR Response</div><pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-4 text-xs">{JSON.stringify(lastExchange.response, null, 2)}</pre></div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default SandboxPanel;
