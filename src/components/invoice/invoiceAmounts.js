export const roundMoney = (value) => Math.round((value + Number.EPSILON * Math.abs(value)) * 100) / 100;

export function formatTaxRate(value) {
  const rate = String(value ?? "").trim();
  if (/^exempt%?$/i.test(rate)) return "Exempt";
  if (/^\d+(?:\.\d+)?$/.test(rate)) return `${rate}%`;
  return rate.replace(/^(\d+(?:\.\d+)?)(?= along with rupees \d+(?:\.\d+)? per kilogram$)/i, "$1%");
}

export const isThirdSchedule = (saleType) => /^3rd schedule goods$/i.test(String(saleType ?? "").trim());

function calculateTax(rate, saleType, base, quantity) {
  if (rate === "Exempt") return 0;
  if (isThirdSchedule(saleType)) return null;
  const percentage = /^(\d+(?:\.\d+)?)%$/.exec(rate);
  if (percentage) return roundMoney(base * Number(percentage[1]) / 100);
  const combined = /^(\d+(?:\.\d+)?)% along with rupees (\d+(?:\.\d+)?) per kilogram$/i.exec(rate);
  if (combined) return roundMoney(base * Number(combined[1]) / 100 + quantity * Number(combined[2]));
  const perUnit = /^(?:rs\.?\s*|rupees\s+)(\d+(?:\.\d+)?)\s*(?:per\s+|\/\s*)(?:unit|kilogram|kg)$/i.exec(rate);
  return perUnit ? roundMoney(quantity * Number(perUnit[1])) : null;
}

export function calculateInvoiceLine(item) {
  const quantity = Number(item.quantity) || 0;
  const discount = roundMoney(Number(item.discount) || 0);
  const valueSalesExcludingST = roundMoney(quantity * (Number(item.rate) || 0) - discount);
  const rate = formatTaxRate(item.taxRate);
  const calculatedTax = calculateTax(rate, item.itemSaleType, valueSalesExcludingST, quantity);
  const salesTaxApplicable = calculatedTax ?? (
    item.salesTaxApplicable === "" || item.salesTaxApplicable == null ? "" : roundMoney(Number(item.salesTaxApplicable))
  );
  const extraTax = item.extraTax === "" || item.extraTax == null ? "" : roundMoney(Number(item.extraTax));
  const furtherTax = roundMoney(Number(item.furtherTax) || 0);
  const fedPayable = roundMoney(Number(item.fedPayable) || 0);
  const totalValues = roundMoney(valueSalesExcludingST + Number(salesTaxApplicable) + Number(extraTax) + furtherTax + fedPayable);
  return {
    valueSalesExcludingST, salesTaxApplicable, extraTax, furtherTax, fedPayable, discount, totalValues,
    manualTax: Boolean(rate) && calculatedTax === null,
  };
}
