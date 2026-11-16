import axios from "axios";
import { API_BASE_URL } from "../../lib/api";

export const petroleumApi = (path = "", options = {}) => axios({
  ...options, url: `${API_BASE_URL}/api/petroleum-invoices${path}`,
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }, timeout: 75000,
});
export const errorMessage = (error) => error.response?.data?.error || "Unable to complete the request. Please try again.";
export const statusLabel = { draft: "Draft", submitting: "Submitting", published: "Published", uncertain: "Needs confirmation" };
export const newPetroleumItem = () => ({
  hsCode: "", productDescription: "", rate: "", uoM: "Liter", quantity: 1,
  totalValues: 0, valueSalesExcludingST: 0, fixedNotifiedValueOrRetailPrice: 0,
  salesTaxApplicable: 0, salesTaxWithheldAtSource: 0, extraTax: "", furtherTax: 0,
  sroScheduleNo: "", fedPayable: 0, discount: 0, saleType: "Petroleum Products", sroItemSerialNo: "",
});
export const newPetroleumPayload = () => {
  const date = new Date();
  return {
    invoiceType: "Sale Invoice", invoiceDate: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
    buyerNTNCNIC: "", buyerBusinessName: "", buyerProvince: "", buyerAddress: "",
    buyerRegistrationType: "Unregistered", invoiceRefNo: "", items: [newPetroleumItem()],
  };
};
export const downloadJson = (value, filename) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click();
  URL.revokeObjectURL(url);
};
