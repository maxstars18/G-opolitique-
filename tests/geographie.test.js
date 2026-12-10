import { describe, it, expect } from "vitest";
import { classeVille, classeMer, classeRelief, lieuxDepuisCouches } from "../src/carte/geographie.js";

const FC = (features) => ({ type: "FeatureCollection", features });
const pt = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: c } });
const ligne = (c, p) => ({ type: "Feature", properties: p, geometry: { type: "LineString", coordinates: c } });
const poly = (anneau, p) => ({ type: "Feature", properties: p, geometry: { type: "Polygon", coordinates: [anneau] } });

describe("classes d'affichage", () => {
  it("villes : les plus grandes d'abord, puis capitales et grandes villes, puis le reste", () => {
    expect(classeVille({ capitale: true, rang: 0, pop: 9e6 })).toBe(1);
    expect(classeVille({ capitale: false, rang: 1, pop: 8e6 })).toBe(1);
    expect(classeVille({ capitale: true, rang: 5, pop: 2e5 })).toBe(2);
    expect(classeVille({ capitale: false, rang: 3, pop: 1e6 })).toBe(2);
    expect(classeVille({ capitale: false, rang: 6, pop: 3e5 })).toBe(3);
  });
  it("mers : les océans, puis les mers visibles de loin, puis golfes, baies et détroits", () => {
    expect(classeMer({ nature: "ocean", zmin: 1 })).toBe(1);
    expect(classeMer({ nature: "sea", zmin: 2 })).toBe(2);
    expect(classeMer({ nature: "gulf", zmin: 3 })).toBe(2);
    expect(classeMer({ nature: "bay", zmin: 4 })).toBe(3);
  });
  it("reliefs : par le zoom à partir duquel Natural Earth les nomme", () => {
    expect(classeRelief({ zmin: 2 })).toBe(1);
    expect(classeRelief({ zmin: 3.5 })).toBe(2);
    expect(classeRelief({ zmin: 5 })).toBe(3);
  });
});

describe("lieuxDepuisCouches", () => {
  const couches = {
    villes: FC([pt([2.35, 48.85], { nom: "Paris", capitale: true }), pt([5.37, 43.3], { nom: "Marseille", capitale: false })]),
    fleuves: FC([
      ligne([[0, 0], [1, 0]], { nom: "Loire" }),
      ligne([[0, 0], [2, 0], [4, 0]], { nom: "Loire" }),
      ligne([[5, 5], [6, 6]], {}),
    ]),
    lacs: FC([poly([[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]], { nom: "Léman" })]),
    reliefs: FC([pt([10, 46], { nom: "Alpes", nature: "Range/mtn" }), pt([13, 23], { nom: "Sahara", nature: "Desert" })]),
    sommets: FC([pt([6.86, 45.83], { nom: "Mont Blanc", alt: 4808 })]),
    mers: FC([pt([-30, 30], { nom: "océan Atlantique", nature: "ocean" }), pt([18, 35], { nom: "mer Méditerranée", nature: "sea" })]),
    "subdivisions-noms": FC([pt([-120, 37], { nom: "Californie" })]),
  };
  const lieux = lieuxDepuisCouches(couches);
  const trouver = (n) => lieux.find((l) => l.n === n);

  it("donne un lieu par nom, avec sa nature en français, sa position et un zoom pour s'y rendre", () => {
    expect(trouver("Paris")).toEqual({ n: "Paris", t: "capitale", c: [2.35, 48.85], z: 6 });
    expect(trouver("Marseille").t).toBe("ville");
    expect(trouver("Alpes").t).toBe("montagnes");
    expect(trouver("Sahara").t).toBe("désert");
    expect(trouver("Mont Blanc")).toEqual({ n: "Mont Blanc", t: "sommet, 4808 m", c: [6.86, 45.83], z: 7 });
    expect(trouver("océan Atlantique").t).toBe("océan");
    expect(trouver("mer Méditerranée").t).toBe("mer");
    expect(trouver("Californie").t).toBe("État ou province");
  });
  it("un fleuve en plusieurs morceaux donne un seul lieu, au milieu de son plus long morceau", () => {
    expect(lieux.filter((l) => l.n === "Loire")).toEqual([{ n: "Loire", t: "fleuve", c: [2, 0], z: 5 }]);
  });
  it("un lac est placé au centre de son contour", () => expect(trouver("Léman").c).toEqual([1, 1]));
  it("ignore ce qui n'a pas de nom", () => expect(lieux.every((l) => l.n)).toBe(true));
  it("ignore un objet sans géométrie", () => {
    const sansGeometrie = { type: "Feature", properties: { nom: "Fantôme" }, geometry: null };
    expect(lieuxDepuisCouches({ fleuves: FC([sansGeometrie]), villes: FC([sansGeometrie]), lacs: FC([sansGeometrie]) })).toEqual([]);
  });
});
