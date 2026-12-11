// Lecture d'une archive .zip en mémoire, sans dépendance : le répertoire central (à la fin de l'archive) donne les
// noms, les tailles et l'emplacement de chaque fichier ; les données sont « stockées » (méthode 0) ou compressées par
// « deflate » (méthode 8), les deux seules méthodes des classeurs .xlsx et des fichiers de l'EIA.
// Pas de ZIP64 (fichiers de plus de 4 Go) : inutile ici.
import { inflateRawSync } from "node:zlib";

const FIN_REPERTOIRE = 0x06054b50;
const ENTREE_REPERTOIRE = 0x02014b50;
const ENTETE_LOCAL = 0x04034b50;

// Rend une Map : nom du fichier → fonction qui renvoie son contenu (décompressé à la demande).
export function lireZip(tampon) {
  let fin = -1;
  // La fin du répertoire central fait 22 octets, suivis d'un commentaire de 65 535 octets au plus.
  for (let i = tampon.length - 22; i >= Math.max(0, tampon.length - 22 - 65535); i--) {
    if (tampon.readUInt32LE(i) === FIN_REPERTOIRE) {
      fin = i;
      break;
    }
  }
  if (fin < 0) throw new Error("archive zip illisible : répertoire central introuvable");
  const nombre = tampon.readUInt16LE(fin + 10);
  let p = tampon.readUInt32LE(fin + 16);
  const entrees = new Map();
  for (let k = 0; k < nombre; k++) {
    if (tampon.readUInt32LE(p) !== ENTREE_REPERTOIRE) throw new Error("archive zip illisible : répertoire central abîmé");
    const methode = tampon.readUInt16LE(p + 10);
    const tailleCompressee = tampon.readUInt32LE(p + 20);
    const longueurNom = tampon.readUInt16LE(p + 28);
    const longueurExtra = tampon.readUInt16LE(p + 30);
    const longueurCommentaire = tampon.readUInt16LE(p + 32);
    const local = tampon.readUInt32LE(p + 42);
    const nom = tampon.toString("utf8", p + 46, p + 46 + longueurNom);
    entrees.set(nom, () => {
      if (tampon.readUInt32LE(local) !== ENTETE_LOCAL) throw new Error(`archive zip illisible : ${nom} : en-tête abîmé`);
      const debut = local + 30 + tampon.readUInt16LE(local + 26) + tampon.readUInt16LE(local + 28);
      const donnees = tampon.subarray(debut, debut + tailleCompressee);
      if (methode === 0) return Buffer.from(donnees);
      if (methode === 8) return inflateRawSync(donnees);
      throw new Error(`archive zip : ${nom} : méthode de compression ${methode} non prise en charge`);
    });
    p += 46 + longueurNom + longueurExtra + longueurCommentaire;
  }
  return entrees;
}
