export async function POST() {
  return Response.json({ error: 'Regular administrator accounts have been retired.' }, { status: 410 });
}
