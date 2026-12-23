/** Address of a byte as people write it. */
export const hex = (n: number, w = 4) => '0x' + n.toString(16).toUpperCase().padStart(w, '0');
