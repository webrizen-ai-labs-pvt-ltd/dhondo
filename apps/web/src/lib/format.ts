// Small formatters shared by server and client components. Times are shown in
// India time on both, so the server render and the browser always agree.

const IST = 'Asia/Kolkata';

/** "4 Dec" */
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: IST });

/** "4 Dec, 3:05 pm" */
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: IST,
  });

/** "₹1,200" */
export const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

/** "1 offer", "3 offers" */
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/** "98765 43210" */
export const formatPhone = (phone: string) =>
  phone.length === 10 ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone;

export const firstName = (name: string | null | undefined) => name?.trim().split(/\s+/)[0] ?? '';
