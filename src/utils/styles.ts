/**
 * Shared utility classes for the design system.
 * Extracting these prevents duplication and ensures consistent 
 * focus states and borders across all form elements.
 */

export const focusRingClasses = "focus:outline-none focus:ring-1 focus:ring-accent focus:border-accent";

export const formInputBaseClasses = `w-full rounded-control border border-border bg-surface px-4 text-ink placeholder:text-subtle transition-colors ${focusRingClasses}`;

export const formInputErrorClasses = "border-danger-300 focus:border-danger-500 focus:ring-danger-500";
