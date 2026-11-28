/** One decimal, no trailing zero: 3, 2.5. */
const formatAverage = (value: number) => {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
};

export { formatAverage };

/** Up to two decimals, a Russian decimal comma: 1, 2,2, 0,83. */
const formatNumber = (value: number) => {
  return value.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
};

export { formatNumber };
