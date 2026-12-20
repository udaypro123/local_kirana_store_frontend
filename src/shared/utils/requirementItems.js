const getDisplayText = (value) => {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (!value || typeof value !== 'object') return '';

  const nestedValue = value.name ?? value.title ?? value.label;
  return typeof nestedValue === 'string' || typeof nestedValue === 'number'
    ? String(nestedValue)
    : '';
};

const normalizeRequirementItems = (items) => {
  const itemList = Array.isArray(items)
    ? items
    : items == null || items === ''
      ? []
      : [items];

  return itemList.map((item, index) => {
    if (typeof item === 'string' || typeof item === 'number') {
      const name = String(item);
      return { index, key: `${name}-${index}`, name: name || '-', quantity: '1', notes: '', isValid: Boolean(name) };
    }

    if (!item || typeof item !== 'object') {
      return { index, key: `item-${index}`, name: '-', quantity: '1', notes: '', isValid: false };
    }

    const rawName = item.name ?? item.product?.name ?? item.productName ?? item.product ?? item.title;
    const displayName = getDisplayText(rawName);
    const name = displayName || JSON.stringify(item) || '-';

    return {
      index,
      key: item._id || `${name}-${index}`,
      name,
      quantity: getDisplayText(item.quantity) || '1',
      notes: getDisplayText(item.notes),
      isValid: Boolean(displayName)
    };
  });
};

export { getDisplayText, normalizeRequirementItems };
