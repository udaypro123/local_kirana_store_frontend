const UNIT_CONFIG = {
  piece: { label: 'piece', decimals: 0, step: 1, increment: 1, kind: 'count' },
  pack: { label: 'pack', decimals: 0, step: 1, increment: 1, kind: 'count' },
  dozen: { label: 'dozen', decimals: 0, step: 1, increment: 1, kind: 'count' },
  box: { label: 'box', decimals: 0, step: 1, increment: 1, kind: 'count' },
  g: { label: 'g', decimals: 0, step: 1, increment: 100, kind: 'weight' },
  kg: { label: 'kg', decimals: 3, step: 0.001, increment: 0.25, kind: 'weight' },
  ml: { label: 'ml', decimals: 0, step: 1, increment: 100, kind: 'volume' },
  litre: { label: 'litre', decimals: 3, step: 0.001, increment: 0.25, kind: 'volume' },
  meter: { label: 'meter', decimals: 2, step: 0.01, increment: 0.5, kind: 'length' }
};

const DEFAULT_UNIT = UNIT_CONFIG.piece;

const UNIT_CONVERSIONS = {
  'kg:g': 1000,
  'g:kg': 1 / 1000,
  'litre:ml': 1000,
  'ml:litre': 1 / 1000
};

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const getUnitConfig = (unit) => UNIT_CONFIG[unit] || DEFAULT_UNIT;

export const roundByUnit = (value, unit) => {
  const num = toNumber(value);
  if (num === null) return null;

  const { decimals } = getUnitConfig(unit);
  if (decimals === 0) return Math.round(num);
  return Number(num.toFixed(decimals));
};

export const normalizeQuantity = (value, unit, min = 0) => {
  const num = toNumber(value);
  if (num === null) return null;
  if (num < min) return min;
  return roundByUnit(num, unit);
};

export const normalizeForInput = (value, unit, min = 0) => {
  const normalized = normalizeQuantity(value, unit, min);
  if (normalized === null) return '';
  const { decimals } = getUnitConfig(unit);
  return decimals === 0 ? String(Math.round(normalized)) : String(normalized);
};

export const convertQuantity = (value, fromUnit, toUnit) => {
  const num = toNumber(value);
  if (num === null) return null;
  if (!fromUnit || !toUnit || fromUnit === toUnit) return roundByUnit(num, toUnit);

  const factor = UNIT_CONVERSIONS[`${fromUnit}:${toUnit}`];
  if (!factor) return roundByUnit(num, toUnit);
  return roundByUnit(num * factor, toUnit);
};

export const formatQuantity = (value, unit) => {
  const num = toNumber(value);
  if (num === null) return '';
  const { decimals } = getUnitConfig(unit);
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals
  });
};

export const getQuantityHint = (unit) => {
  const { kind } = getUnitConfig(unit);
  if (kind === 'count') return 'Whole number only';
  if (kind === 'weight') return 'Decimal supported for kg. Use g for exact grams.';
  if (kind === 'volume') return 'Decimal supported for litre. Use ml for exact volume.';
  if (kind === 'length') return 'Decimal supported';
  return '';
};
