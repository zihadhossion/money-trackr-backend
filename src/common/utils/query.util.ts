export function buildDateRangeQuery(userId: string, startDate?: Date, endDate?: Date): any {
  const query: any = { userId };
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = startDate;
    if (endDate) query.date.$lte = endDate;
  }
  return query;
}

export function parseDateParam(s?: string): Date | undefined {
  return s ? new Date(s) : undefined;
}

// Free-text search across a document's text fields. The term is escaped
// because it comes straight from a query string: an unescaped "(" or "*"
// would otherwise reach the regex engine and throw, taking the request
// with it.
export function applyTextSearch(query: any, search: string | undefined, fields: string[]): any {
  const term = search?.trim();
  if (!term) return query;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(escaped, 'i');
  query.$or = fields.map((field) => ({ [field]: pattern }));
  return query;
}
