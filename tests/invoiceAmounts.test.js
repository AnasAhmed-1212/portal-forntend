import assert from "node:assert/strict";
import test from "node:test";
import { calculateInvoiceLine, formatTaxRate } from "../src/components/invoice/invoiceAmounts.js";
//vercel deploy
test("percentage tax uses the rounded value sent to FBR", () => {
  const line = calculateInvoiceLine({ quantity: 1, rate: 1.026, taxRate: "18%" });
  assert.equal(line.valueSalesExcludingST, 1.03);
  assert.equal(line.salesTaxApplicable, 0.19);
  assert.equal(line.totalValues, 1.22);
});

test("fixed and combined rates apply their quantity components", () => {
  const legacyRate = "18 along with rupees 60 per kilogram";
  assert.equal(formatTaxRate(legacyRate), "18% along with rupees 60 per kilogram");
  assert.equal(calculateInvoiceLine({ quantity: 2, rate: 500, taxRate: legacyRate }).salesTaxApplicable, 300);
  assert.equal(calculateInvoiceLine({ quantity: 2, rate: 500, taxRate: "Rs.3 per unit" }).salesTaxApplicable, 6);
});

test("special assessments retain entered tax and total separate FED", () => {
  const item = { quantity: 1, rate: 100, taxRate: "18%", itemSaleType: "3rd Schedule Goods", fedPayable: 4 };
  assert.equal(calculateInvoiceLine(item).salesTaxApplicable, "");
  const line = calculateInvoiceLine({ ...item, salesTaxApplicable: "24" });
  assert.equal(line.manualTax, true);
  assert.equal(line.salesTaxApplicable, 24);
  assert.equal(line.totalValues, 128);
});
