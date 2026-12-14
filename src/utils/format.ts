export function formatMAD(
  amount: number,
  currencyLabel: 'MAD' | 'DH' = 'MAD'
): string {
  const formatted = new Intl.NumberFormat('fr-MA', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${formatted.replace(/\u202f|\u00a0/g, ' ')} ${currencyLabel}`;
}

export function formatCompactMAD(
  amount: number,
  currencyLabel: 'MAD' | 'DH' = 'MAD'
): string {
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000;
    return `${millions.toFixed(1).replace('.', ',')} M ${currencyLabel}`;
  }
  if (amount >= 1_000) {
    const thousands = amount / 1_000;
    return `${thousands.toFixed(0)} k ${currencyLabel}`;
  }
  return formatMAD(amount, currencyLabel);
}

export function formatDateFR(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function exportToCsv(filename: string, rows: Array<Record<string, string | number>>): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(';'),
    ...rows.map((row) =>
      headers
        .map((key) => {
          const val = String(row[key] ?? '');
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(';')
    ),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
