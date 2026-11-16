export const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
export const formatPetroleumRate = (value) => {
  const rate = String(value ?? "").trim();
  if (/^exempt%?$/i.test(rate)) return "Exempt";
  return /^\d+(?:\.\d+)?$/.test(rate) ? `${rate}%` : rate;
};
export const petroleumTaxPercent = (rate) => {
  const formatted = formatPetroleumRate(rate);
  if (formatted === "Exempt") return 0;
  const match = /^(\d+(?:\.\d+)?)%$/.exec(formatted);
  return match ? Number(match[1]) : null;
};
export const calculatePetroleumLine = (item, unitPrice) => {
  const base = roundMoney((Number(item.quantity) || 0) * (Number(unitPrice) || 0) - (Number(item.discount) || 0));
  const percent = petroleumTaxPercent(item.rate);
  const tax = percent === null ? Number(item.salesTaxApplicable) || 0 : roundMoney(base * percent / 100);
  return { ...item, valueSalesExcludingST: base, salesTaxApplicable: tax,
    totalValues: roundMoney(base + tax + (Number(item.extraTax) || 0) + (Number(item.furtherTax) || 0) + (Number(item.fedPayable) || 0)) };
};
export const restorePetroleumLinks = (payload, links = []) => payload.items.map((item, index) => ({
  itemId: links[index]?.itemId || null,
  unitPrice: links[index]?.unitPrice ?? ((Number(item.quantity) || 0) > 0
    ? Number(((Number(item.valueSalesExcludingST || 0) + Number(item.discount || 0)) / Number(item.quantity)).toPrecision(14)) : 0),
}));
export const cataloguePetroleumLine = (product, quantity = 1) => ({
  productDescription: product.itemName, hsCode: product.hsCode, uoM: product.unitOfMeasurement,
  rate: formatPetroleumRate(product.taxRate), saleType: "Petroleum Products", quantity,
  discount: 0, extraTax: "", furtherTax: 0, fedPayable: 0, salesTaxWithheldAtSource: 0,
  fixedNotifiedValueOrRetailPrice: 0, sroScheduleNo: product.sroSchedule || "", sroItemSerialNo: product.sroItem || "", petroleumLevyOn: 0,
});
export const buyerInvoiceFields = (buyer) => ({
  buyerNTNCNIC: buyer.ntnNumber || "", buyerBusinessName: buyer.buyerBusinessName,
  buyerProvince: buyer.province, buyerAddress: buyer.address, buyerRegistrationType: buyer.registrationType,
});
