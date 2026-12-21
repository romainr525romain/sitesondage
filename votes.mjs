import { getStore } from "@netlify/blobs";

export default async (req) => {
  const store = getStore({ name: "votes", consistency: "strong" });

  if (req.method === "DELETE") {
    const body = await req.json().catch(() => null);
    const secret = process.env.RESET_PASSWORD;
    if (!secret || body?.motdepasse !== secret) {
      return Response.json({ erreur: "Mot de passe refusé" }, { status: 401 });
    }
    const { blobs } = await store.list();
    await Promise.all(blobs.map((b) => store.delete(b.key)));
  }

  if (req.method === "POST") {
    const body = await req.json().catch(() => null);
    const nom = typeof body?.nom === "string" ? body.nom.trim() : "";
    const reponses = body?.reponses;

    if (!nom || nom.length > 30 || !Array.isArray(reponses) ||
        reponses.length !== 10 || !reponses.every((r) => typeof r === "boolean")) {
      return Response.json({ erreur: "Données invalides" }, { status: 400 });
    }

    // Un seul vote par nom : le premier est conservé
    await store.setJSON(nom.toLowerCase(), { nom, reponses }, { onlyIfNew: true });
  }

  const { blobs } = await store.list();
  const votes = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
  return Response.json(votes.filter(Boolean), { headers: { "Cache-Control": "no-store" } });
};

export const config = { path: "/api/votes" };
