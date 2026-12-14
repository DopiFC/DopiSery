/**
 * Resolves static asset URLs reliably across local dev, vite preview,
 * and GitHub Pages subdirectory routes (e.g. /DopiSery/pdftoword).
 */
export function getAssetUrl(relativePath: string): string {
  const clean = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  const rawBase = import.meta.env?.BASE_URL || '/DopiSery/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  if (typeof window !== 'undefined') {
    const baseUrl = new URL(normalizedBase, window.location.origin);
    return new URL(clean, baseUrl).href;
  }

  return `${normalizedBase}${clean}`;
}
