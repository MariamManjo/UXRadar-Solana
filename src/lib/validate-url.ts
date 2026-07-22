export type UrlValidationResult =
  | { valid: true; normalized: string }
  | { valid: false; error: string };

export function validateUrl(input: string): UrlValidationResult {
  const trimmed = input.trim();

  if (!trimmed) {
    return { valid: false, error: "Please enter a website URL." };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    const hostname = parsed.hostname;

    if (!hostname || !hostname.includes(".")) {
      return { valid: false, error: "Please enter a valid website URL." };
    }

    return { valid: true, normalized: parsed.href };
  } catch {
    return { valid: false, error: "Please enter a valid website URL." };
  }
}
