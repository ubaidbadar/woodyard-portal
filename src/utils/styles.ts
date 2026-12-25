/**
 * Shared utility classes for the design system.
 * Extracting these prevents duplication and ensures consistent
 * focus states and borders across all form elements.
 */

// Text-like controls show focus as an accent border + hairline ring instead of the global outline.
// `error:` (see index.css) covers both the `error` prop (aria-invalid) and native :user-invalid.
export const formInputBaseClasses =
  'w-full rounded-control border border-border bg-surface px-4 text-ink placeholder:text-subtle transition-colors outline-hidden focus:border-action error:border-debit disabled:cursor-not-allowed disabled:opacity-(--opacity-disabled)';

/** Plain words with a small arrow that open a choice, for a page's top line. */
export const pickTextClasses = 'inline-flex min-h-11 cursor-pointer items-center gap-1 font-semibold whitespace-nowrap text-ink';
