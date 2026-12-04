/** "Asha Verma" -> "AV", "ravi@example.com" -> "RE". Safe to call on the server and the client. */
export const initialsOf = (viewer: { name: string | null; email: string }) =>
  (viewer.name ?? viewer.email)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
