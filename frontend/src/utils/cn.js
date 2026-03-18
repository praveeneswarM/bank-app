import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merges class names with Tailwind CSS support
 * @param {...string} inputs - Class names to merge
 * @returns {string} Merged class names
 */
const cn = (...inputs) => {
  return twMerge(clsx(inputs));
};

export default cn;  // Default export