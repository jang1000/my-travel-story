export default async () => {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) return Response.json({ error: 'CLOUD_NOT_CONFIGURED' }, { status: 503 });
  return Response.json({ url, anonKey }, { headers: { 'cache-control': 'no-store' } });
};
