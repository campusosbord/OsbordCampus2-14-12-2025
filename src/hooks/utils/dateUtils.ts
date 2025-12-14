
// Helper function to convert date strings back to Date objects
export const parseDate = (dateStr: string | Date) => {
  if (!dateStr) return new Date();
  return typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
};

// Utility to create a date from YYYY-MM-DD string without timezone issues
export const parseLocalDate = (dateStr: string) => {
  if (!dateStr) return new Date();
  // Split the date string and create a date using local timezone
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day); // month is 0-indexed
};

// Utility to format a date to YYYY-MM-DD string for Supabase
export const formatDateForSupabase = (date: Date) => {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseDateFields = (obj: any) => {
  if (!obj) return obj;
  const parsed = { ...obj };
  if (parsed.createdAt) parsed.createdAt = parseDate(parsed.createdAt);
  if (parsed.assignedAt) parsed.assignedAt = parseDate(parsed.assignedAt);
  if (parsed.updatedAt) parsed.updatedAt = parseDate(parsed.updatedAt);
  if (parsed.expiresAt) parsed.expiresAt = parseDate(parsed.expiresAt);
  return parsed;
};
