import test from "node:test";
import assert from "node:assert/strict";
import { calculatePetroleumLine, cataloguePetroleumLine, restorePetroleumLinks, buyerInvoiceFields } from "../src/components/petroleum/petroleumForm.js";

test("catalogue selection fills product details and quantity/price changes calculate tax and totals", () => {
  const product = { itemName: "Motor Spirit", hsCode: "2710.1210", unitOfMeasurement: "Liter", taxRate: "1.43", sroSchedule: "Saved SRO", sroItem: "4" };
  const item = cataloguePetroleumLine(product, 2);
  const result = calculatePetroleumLine({ ...item, discount: 10, extraTax: 2, furtherTax: 3 }, 100);
  assert.equal(result.productDescription, "Motor Spirit"); assert.equal(result.hsCode, "2710.1210"); assert.equal(result.rate, "1.43%");
  assert.equal(result.valueSalesExcludingST, 190); assert.equal(result.salesTaxApplicable, 2.72); assert.equal(result.totalValues, 197.72);
  assert.equal(item.quantity, 2); assert.equal(item.discount, 0);
});

test("fractional prices survive reload and imported totals are not recalculated on restore", () => {
  const payload = { items: [{ quantity: 3, discount: 1, valueSalesExcludingST: 36.035, totalValues: 99 }] };
  assert.deepEqual(restorePetroleumLinks(payload, [{ itemId: "product", unitPrice: 12.345 }]), [{ itemId: "product", unitPrice: 12.345 }]);
  assert.equal(payload.items[0].totalValues, 99);
  assert.equal(restorePetroleumLinks(payload)[0].unitPrice, 12.345);
});

test("non-percentage rates preserve explicit tax; exempt products calculate zero tax", () => {
  const item = { quantity: 2, discount: 0, rate: "Rs. 5 per liter", salesTaxApplicable: 10, extraTax: "", furtherTax: 0, fedPayable: 3 };
  assert.equal(calculatePetroleumLine(item, 100).totalValues, 213);
  assert.equal(calculatePetroleumLine({ ...item, rate: "Exempt" }, 100).salesTaxApplicable, 0);
});

test("buyer selection fills registration, province, address and optional NTN", () => {
  assert.deepEqual(buyerInvoiceFields({ buyerBusinessName: "Fuel Station", province: "Sindh", address: "Karachi", registrationType: "Unregistered" }), {
    buyerNTNCNIC: "", buyerBusinessName: "Fuel Station", buyerProvince: "Sindh", buyerAddress: "Karachi", buyerRegistrationType: "Unregistered",
  });
});
