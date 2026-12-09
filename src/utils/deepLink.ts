/**
 * Parses incoming deep-link URLs that open the app from an external website.
 *
 * Supported examples:
 * - idi-dasa-wallet://wallet
 * - idi-dasa-wallet://add
 */

export interface ParsedDeepLink {
  /** True when the link targets the wallet join/add flow. */
  shouldAutoOpenWallet: boolean;
}

const WALLET_TARGETS = new Set(['wallet', 'add', 'join', 'pass', 'pass-packages']);

export function parseWalletDeepLink(url: string): ParsedDeepLink {
  const trimmed = url.trim();
  if (trimmed.length === 0) {
    return { shouldAutoOpenWallet: false };
  }

  const withoutHash = trimmed.split('#')[0] ?? '';
  const beforeQuery = withoutHash.split('?')[0] ?? '';

  const schemeEnd = beforeQuery.indexOf('://');
  const afterScheme = schemeEnd >= 0 ? beforeQuery.slice(schemeEnd + 3) : beforeQuery;
  const segments = afterScheme
    .split('/')
    .map((segment) => segment.trim().toLowerCase())
    .filter((segment) => segment.length > 0);

  const shouldAutoOpenWallet = segments.some((segment) => WALLET_TARGETS.has(segment));
  return { shouldAutoOpenWallet };
}
