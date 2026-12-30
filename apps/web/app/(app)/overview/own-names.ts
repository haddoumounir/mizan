/** Charts tell rows apart by name, so products that share one also show their code. */
export function withOwnNames<Row extends { sku: string; name: string }>(rows: Row[]): Row[] {
  const times = new Map<string, number>();
  for (const { name } of rows) times.set(name, (times.get(name) ?? 0) + 1);
  return rows.map((row) =>
    (times.get(row.name) ?? 0) > 1 ? { ...row, name: `${row.name} (${row.sku})` } : row,
  );
}
