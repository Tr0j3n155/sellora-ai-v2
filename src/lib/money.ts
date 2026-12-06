export type Cents = number;

export const toCents = (amount: string | number): Cents => {
  const value = typeof amount === "number" ? amount : Number.parseFloat(amount);
  if (!Number.isFinite(value)) throw new Error(`Invalid amount: ${String(amount)}`);
  return Math.round(value * 100);
};

export const fromCents = (cents: Cents): string => (cents / 100).toFixed(2);

export const multiply = (cents: Cents, quantity: number): Cents => {
  if (!Number.isInteger(quantity) || quantity < 0) throw new Error("Quantity must be a non-negative integer");
  return cents * quantity;
};

export type LineInput = { unitPriceCents: Cents; quantity: number };

export type Totals = {
  subtotalCents: Cents;
  discountCents: Cents;
  taxCents: Cents;
  shippingCents: Cents;
  totalCents: Cents;
};

export const computeTotals = (input: {
  lines: LineInput[];
  discountCents?: Cents;
  taxRatePercent?: number;
  shippingCents?: Cents;
}): Totals => {
  const subtotalCents = input.lines.reduce((sum, line) => sum + multiply(line.unitPriceCents, line.quantity), 0);
  const discountCents = Math.min(input.discountCents ?? 0, subtotalCents);
  const taxable = subtotalCents - discountCents;
  const taxCents = Math.round((taxable * (input.taxRatePercent ?? 0)) / 100);
  const shippingCents = input.shippingCents ?? 0;
  return {
    subtotalCents,
    discountCents,
    taxCents,
    shippingCents,
    totalCents: taxable + taxCents + shippingCents,
  };
};
