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
