// Chargement à la demande des données d'une couche : rien n'est téléchargé tant qu'on n'allume pas la couche ; la
// première fois, le fichier est demandé une seule fois (même si on rallume vite), puis gardé en mémoire. Un échec
// laisse la couche vide sans arrêter la map ; on retente à la demande suivante.
// charger(id) → Promise des données ; poser(id, donnees) les donne à la carte.
export function creerChargeur(charger, poser) {
  const etats = new Map();
  const une = (id) => {
    if (etats.get(id) === "chargee") return undefined;
    if (etats.has(id)) return etats.get(id);
    const attente = Promise.resolve()
      .then(() => charger(id))
      .then((donnees) => {
        poser(id, donnees);
        etats.set(id, "chargee");
      })
      .catch((erreur) => {
        etats.delete(id);
        console.warn(`la map : les données « ${id} » n'ont pas pu être chargées`, erreur);
      });
    etats.set(id, attente);
    return attente;
  };
  return {
    async activer(ids) {
      await Promise.all(ids.map(une));
    },
  };
}
