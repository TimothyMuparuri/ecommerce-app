/**
 * Safely formats a price value to a currency string
 * Handles both string and number inputs
 */
export const formatPrice = (price: string | number): string => {
  const numericPrice = Number(price) || 0;
  return `$${numericPrice.toFixed(2)}`;
};

/**
 * Safely converts a value to a number
 * Returns 0 if the value cannot be converted
 */
export const toNumber = (value: string | number): number => {
  return Number(value) || 0;
};

/**
 * Formats a number with specified decimal places
 * Safely handles string inputs
 */
export const formatNumber = (
  value: string | number,
  decimals: number = 2,
): string => {
  const numericValue = Number(value) || 0;
  return numericValue.toFixed(decimals);
};
