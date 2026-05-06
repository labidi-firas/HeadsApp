const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
(async () => {
  const matched = await prisma.priseEnCharge.findMany({
    where: {
      laboratoireId: "69ce836c25d2d8fb304cdb34",
      eventId: "69ce825025d2d8fb304cdb30",
      correspondances: { some: {} },
    },
    include: {
      correspondances: { include: { participantOfficiel: true } },
      event: true,
    },
    take: 5,
  });
  console.log('matched declarations:', matched.length);
  console.log(JSON.stringify(matched.map(m => ({
    id: m.id,
    prenom: m.prenom,
    nom: m.nom,
    scoreSimilarite: m.scoreSimilarite,
    correspondances: m.correspondances.map(c => ({
      score: c.score,
      scoreNom: c.scoreNom,
      scoreDateNaissance: c.scoreDateNaissance,
      scoreCIN: c.scoreCIN,
      official: c.participantOfficiel ? { prenom: c.participantOfficiel.prenom, nom: c.participantOfficiel.nom, email: c.participantOfficiel.email } : null,
    }))
  })), null, 2));
  await prisma.$disconnect();
})().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
