import { describe, it, expect } from "vitest";
import { deflateRawSync, crc32 } from "node:zlib";
import { lireZip } from "../scripts/lib/zip.mjs";
import { lireClasseur } from "../scripts/lib/xlsx.mjs";

// Fabrique une archive zip en mémoire : [{ nom, contenu, compresser }].
function fabriquerZip(entrees) {
  const locaux = [];
  const centraux = [];
  let decalage = 0;
  for (const { nom, contenu, compresser } of entrees) {
    const brut = Buffer.from(contenu);
    const donnees = compresser ? deflateRawSync(brut) : brut;
    const nomOctets = Buffer.from(nom);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(compresser ? 8 : 0, 8);
    local.writeUInt32LE(crc32(brut), 14);
    local.writeUInt32LE(donnees.length, 18);
    local.writeUInt32LE(brut.length, 22);
    local.writeUInt16LE(nomOctets.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(compresser ? 8 : 0, 10);
    central.writeUInt32LE(crc32(brut), 16);
    central.writeUInt32LE(donnees.length, 20);
    central.writeUInt32LE(brut.length, 24);
    central.writeUInt16LE(nomOctets.length, 28);
    central.writeUInt32LE(decalage, 42);
    locaux.push(local, nomOctets, donnees);
    centraux.push(central, nomOctets);
    decalage += local.length + nomOctets.length + donnees.length;
  }
  const repertoire = Buffer.concat(centraux);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(entrees.length, 8);
  fin.writeUInt16LE(entrees.length, 10);
  fin.writeUInt32LE(repertoire.length, 12);
  fin.writeUInt32LE(decalage, 16);
  return Buffer.concat([...locaux, repertoire, fin]);
}

const CLASSEUR = [
  {
    nom: "xl/workbook.xml",
    contenu: `<?xml version="1.0"?><workbook xmlns:r="x"><sheets><sheet name="About" sheetId="1" r:id="rId1"/><sheet name="Données " sheetId="2" r:id="rId2"/></sheets></workbook>`,
  },
  {
    nom: "xl/_rels/workbook.xml.rels",
    contenu: `<Relationships><Relationship Id="rId2" Type="w" Target="worksheets/sheet2.xml"/><Relationship Id="rId1" Type="w" Target="/xl/worksheets/sheet1.xml"/></Relationships>`,
  },
  {
    nom: "xl/sharedStrings.xml",
    contenu: `<sst><si><t>Nom</t></si><si><t xml:space="preserve">Année</t></si><si><t>Pays</t></si><si><t>Rumaila &amp; Ghawar</t></si><si><r><t>Ira</t></r><r><t>q</t></r></si></sst>`,
  },
  { nom: "xl/worksheets/sheet1.xml", contenu: `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Licence CC BY 4.0</t></is></c></row></sheetData></worksheet>` },
  {
    nom: "xl/worksheets/sheet2.xml",
    contenu: `<worksheet><sheetData>`
      + `<row r="1" spans="1:3"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>`
      + `<row r="2"><c r="A2" t="s"><v>3</v></c><c r="B2" s="1"/><c r="C2" t="s"><v>4</v></c></row>`
      + `<row r="3" spans="1:3"/>`
      + `<row r="4"><c r="A4" t="inlineStr"><is><t>Burgan</t></is></c><c r="B4"><v>1948.0</v></c><c r="C4" t="str"><v>Koweït</v></c></row>`
      + `</sheetData></worksheet>`,
    compresser: true,
  },
];

describe("lireZip", () => {
  it("relit des fichiers stockés et compressés", () => {
    const zip = lireZip(fabriquerZip([
      { nom: "a.txt", contenu: "bonjour" },
      { nom: "dossier/b.txt", contenu: "la map ".repeat(50), compresser: true },
    ]));
    expect([...zip.keys()]).toEqual(["a.txt", "dossier/b.txt"]);
    expect(zip.get("a.txt")().toString()).toBe("bonjour");
    expect(zip.get("dossier/b.txt")().toString()).toBe("la map ".repeat(50));
  });

  it("refuse une archive sans répertoire central", () => {
    expect(() => lireZip(Buffer.from("ceci n'est pas une archive zip, seulement du texte"))).toThrow(/archive zip illisible/);
  });
});

describe("lireClasseur", () => {
  const classeur = lireClasseur(fabriquerZip(CLASSEUR));

  it("donne les feuilles dans l'ordre du classeur", () => {
    expect(classeur.feuilles).toEqual(["About", "Données "]);
  });

  it("lit les lignes d'une feuille sous leurs en-têtes, cellules vides comprises", () => {
    expect(classeur.lignes("Données")).toEqual([
      { Nom: "Rumaila & Ghawar", Année: "", Pays: "Iraq" },
      { Nom: "Burgan", Année: "1948.0", Pays: "Koweït" },
    ]);
  });

  it("signale une feuille absente", () => {
    expect(() => classeur.lignes("Production")).toThrow(/feuille « Production » absente/);
  });
});
