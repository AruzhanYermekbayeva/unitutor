/**
 * Format price to 2 decimal places
 * @param {number} price - The price to format
 * @returns {string} - Formatted price (e.g., "1000.00")
 */
export const formatPrice = (price) => {
  if (!price && price !== 0) return '0.00';
  return parseFloat(price).toFixed(2);
};

/**
 * Format price with currency
 * @param {number} price - The price to format
 * @param {string} currency - Currency symbol (default: ₸)
 * @returns {string} - Formatted price with currency (e.g., "1000.00 ₸")
 */
export const formatPriceWithCurrency = (price, currency = '₸') => {
  return `${formatPrice(price)} ${currency}`;
};
