/**
 * Capitalizes the first letter of a string
 * @param {string} word - Input string
 * @returns {string} Capitalized string
 */
export function capitalize(word) {
    if (!word) return '';
    return word.charAt(0).toUpperCase() + word.slice(1);
  }