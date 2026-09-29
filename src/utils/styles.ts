/**
 * Shared utility classes for the Tonora Design System.
 * Extracting these prevents duplication and ensures consistent 
 * focus states and borders across all form elements.
 */

export const focusRingClasses = "focus:outline-none focus:ring-1 focus:ring-gold focus:border-gold";

export const formInputBaseClasses = `w-full rounded-xl border border-border bg-card px-4 text-ink placeholder:text-faint transition-colors ${focusRingClasses}`;

export const formInputErrorClasses = "border-red-300 focus:border-red-500 focus:ring-red-500";
