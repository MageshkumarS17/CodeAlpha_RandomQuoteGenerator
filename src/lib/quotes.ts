import data from "./quotes-data.json";

export interface Quote {
  text: string;
  author: string;
}

export const QUOTES: readonly Quote[] = data as Quote[];

export function quoteId(q: Quote): string {
  // stable id from text (fast, non-crypto)
  let h = 5381;
  for (let i = 0; i < q.text.length; i++) {
    h = ((h << 5) + h + q.text.charCodeAt(i)) | 0;
  }
  return `q_${(h >>> 0).toString(36)}`;
}
