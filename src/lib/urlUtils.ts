
/**
 * Normalizes a URL by adding https:// protocol if missing
 * @param url - The URL to normalize
 * @returns The normalized URL with proper protocol
 */
export const normalizeUrl = (url: string): string => {
  if (!url || url.trim() === '') return url;
  
  const trimmedUrl = url.trim();
  
  // If URL already has a protocol, return as is
  if (trimmedUrl.includes('://')) {
    return trimmedUrl;
  }
  
  // Add https:// to URLs without protocol
  return `https://${trimmedUrl}`;
};
