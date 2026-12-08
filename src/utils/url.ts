/**
 * URL helpers.
 *
 * A regular-expression parser is used on purpose: the WHATWG `URL` class in
 * React Native is only partially implemented (several getters are missing on
 * some versions), so it cannot be relied upon for validation at runtime.
 */

export type UrlProtocol = 'http' | 'https';

export interface ParsedHttpUrl {
  protocol: UrlProtocol;
  host: string;
  port: number | null;
  /** Path + query + fragment, e.g. "/save/abc?x=1". Empty string when absent. */
  rest: string;
}

export interface UrlValidationOptions {
  /** When true, only https:// URLs are accepted. */
  requireHttps: boolean;
}

const URL_PATTERN =
  /^(https?):\/\/(?:[^\s/?#@]+@)?(\[[0-9a-fA-F:.]+\]|[^\s/?#:[\]]+)(?::(\d{1,5}))?([/?#][^\s]*)?$/i;
const DOMAIN_LABEL_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const IPV4_PATTERN = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const MAX_URL_LENGTH = 8192;

function isValidHost(host: string): boolean {
  if (host.startsWith('[') && host.endsWith(']')) {
    // IPv6 literal - the pattern already restricts the allowed characters.
    return host.length > 2;
  }
  if (host.toLowerCase() === 'localhost') {
    return true;
  }
  if (IPV4_PATTERN.test(host)) {
    return true;
  }
  if (host.length > 253) {
    return false;
  }
  const labels = host.split('.');
  if (labels.length < 2) {
    return false;
  }
  return labels.every((label) => DOMAIN_LABEL_PATTERN.test(label));
}

/** Parses an absolute http(s) URL. Returns null when the value is not a valid URL. */
export function parseHttpUrl(value: string): ParsedHttpUrl | null {
  const candidate = value.trim();
  if (candidate.length === 0 || candidate.length > MAX_URL_LENGTH) {
    return null;
  }
  const match = URL_PATTERN.exec(candidate);
  if (match === null) {
    return null;
  }
  const [, rawProtocol, rawHost, rawPort, rawRest] = match;
  if (rawProtocol === undefined || rawHost === undefined) {
    return null;
  }
  if (!isValidHost(rawHost)) {
    return null;
  }
  let port: number | null = null;
  if (rawPort !== undefined) {
    port = Number(rawPort);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return null;
    }
  }
  return {
    protocol: rawProtocol.toLowerCase() === 'https' ? 'https' : 'http',
    host: rawHost.toLowerCase(),
    port,
    rest: rawRest ?? '',
  };
}

/** True when the value is a valid absolute http(s) URL (https only when required). */
export function isValidUrl(value: string, options: UrlValidationOptions): boolean {
  const parsed = parseHttpUrl(value);
  if (parsed === null) {
    return false;
  }
  return options.requireHttps ? parsed.protocol === 'https' : true;
}

/** True when the value is a valid absolute URL using the secure https protocol. */
export function isSecureUrl(value: string): boolean {
  return isValidUrl(value, { requireHttps: true });
}

/** Joins a base URL and a path, making sure exactly one slash separates them. */
export function joinUrl(baseUrl: string, path: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '');
  const trimmedPath = path.trim();
  if (trimmedPath.length === 0) {
    return base;
  }
  return `${base}/${trimmedPath.replace(/^\/+/, '')}`;
}

/** Appends an encoded query parameter, preserving existing query parameters. */
export function appendQueryParam(url: string, name: string, value: string): string {
  const hashIndex = url.indexOf('#');
  const withoutHash = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : '';
  const separator = withoutHash.includes('?') ? '&' : '?';
  return `${withoutHash}${separator}${encodeURIComponent(name)}=${encodeURIComponent(value)}${hash}`;
}
