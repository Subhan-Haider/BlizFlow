// Older clients may still try to purchase a BizFlow add-on.
export async function POST() {
  return Response.json({ error: 'BizFlow and its add-ons are free.' }, { status: 410 });
}
