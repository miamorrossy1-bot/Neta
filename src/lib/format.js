export const money = (n, s = 'RD$') =>
  `${s} ${Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Deja solo dígitos; si son 10 (formato RD: 809/829/849) antepone el código 1
export const cleanPhone = (p = '') => {
  const d = String(p).replace(/\D/g, '');
  return d.length === 10 ? '1' + d : d;
};

export const shortDate = (d) =>
  new Date(d).toLocaleDateString('es-DO', { day: '2-digit', month: 'short' });

export const sum = (arr, fn) => arr.filter(fn).reduce((a, x) => a + Number(x.amount), 0);
