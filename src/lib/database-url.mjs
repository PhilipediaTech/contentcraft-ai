/**
 * Atlas gives out an address with no database name, which Prisma refuses. The
 * name and options are set here, so the address can be pasted in as it comes.
 */
export function databaseUrl(url = process.env.DATABASE_URL) {
  const atlas = url?.trim().match(/^(mongodb\+srv:\/\/.+@[^/?]+)/);
  return atlas ? `${atlas[1]}/contentcraft?retryWrites=true&w=majority` : url;
}
