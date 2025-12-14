
/**
 * Converts Google Drive share links to direct view links
 * @param url - The original Google Drive URL
 * @returns The converted URL for direct viewing
 */
export const convertGoogleDriveUrl = (url: string): string => {
  if (!url || url.trim() === '') return url;
  
  const trimmedUrl = url.trim();
  
  // Check if it's a Google Drive file link
  const driveMatch = trimmedUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  
  if (driveMatch && driveMatch[1]) {
    const fileId = driveMatch[1];
    return `https://drive.google.com/uc?export=view&id=${fileId}`;
  }
  
  // Return original URL if not a Google Drive link
  return trimmedUrl;
};

/**
 * Checks if a URL is a Google Drive link
 * @param url - The URL to check
 * @returns True if it's a Google Drive link
 */
export const isGoogleDriveUrl = (url: string): boolean => {
  return /drive\.google\.com\/file\/d\/[a-zA-Z0-9_-]+/.test(url);
};
