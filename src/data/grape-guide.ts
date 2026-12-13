import type { Localized } from "@/lib/catalog-types";

// Short, plain-language notes for guests who have never tried Croatian wine.
// "like" compares the grape with something American and British wine lovers already know.
// Facts checked against: Wikipedia "Plavac Mali" (UC Davis DNA research, Zinfandel is a parent),
// Wikipedia "Welschriesling", wein.plus glossary entries for Graševina and Blaufränkisch.

export type GrapeNote = { taste: Localized; like: Localized | null };

const L = (en: string, de: string, hr: string): Localized => ({ en, de, hr });

export const grapeGuide: Record<string, GrapeNote> = {
  "plavac-mali": {
    taste: L(
      "Croatia's signature red. Bold, sun-ripened and full of dark cherry, fig and a little spice, grown on steep slopes right above the sea.",
      "Kroatiens bekanntester Rotwein. Kräftig, sonnengereift, mit dunkler Kirsche, Feige und etwas Würze, gewachsen an steilen Hängen direkt über dem Meer.",
      "Najpoznatije hrvatsko crno vino. Snažno, sunčano, s notama tamne višnje, smokve i začina, s strmih padina iznad mora.",
    ),
    like: L(
      "Zinfandel's Croatian family: DNA research at UC Davis showed that Zinfandel is one of its parents.",
      "Verwandt mit Zinfandel: DNA-Analysen der UC Davis zeigten, dass Zinfandel ein Elternteil ist.",
      "Rođak Zinfandela: DNK analiza sa sveučilišta UC Davis pokazala je da mu je Zinfandel jedan od roditelja.",
    ),
  },
  "crljenak-kastelanski": {
    taste: L(
      "A rare old Dalmatian red, rediscovered near Split. Juicy, ripe and generous.",
      "Eine seltene, alte dalmatinische Rebsorte, wiederentdeckt bei Split. Saftig, reif und großzügig.",
      "Rijetka stara dalmatinska sorta, ponovno otkrivena kraj Splita. Sočno, zrelo i bogato.",
    ),
    like: L(
      "The same grape as California Zinfandel and Italian Primitivo. This is where Zinfandel comes from.",
      "Dieselbe Rebsorte wie kalifornischer Zinfandel und italienischer Primitivo. Hier liegt der Ursprung des Zinfandel.",
      "Ista sorta kao kalifornijski Zinfandel i talijanski Primitivo. Ovdje je Zinfandel nastao.",
    ),
  },
  posip: {
    taste: L(
      "A native white from the island of Korčula. Round and fresh, with ripe apricot and citrus. Perfect with grilled fish.",
      "Eine heimische Weißweinsorte von der Insel Korčula. Rund und frisch, mit reifer Aprikose und Zitrus. Ideal zu gegrilltem Fisch.",
      "Autohtona bijela sorta s Korčule. Puna i svježa, s notama zrele marelice i citrusa. Idealna uz ribu s gradela.",
    ),
    like: null,
  },
  "malvazija-istarska": {
    taste: L(
      "Istria's everyday white: fresh, lightly floral, with a soft almond finish. Great with seafood and truffle pasta.",
      "Der typische Weißwein Istriens: frisch, leicht blumig, mit einem Hauch Mandel im Abgang. Passt zu Meeresfrüchten und Trüffelpasta.",
      "Istarsko bijelo vino: svježe, lagano cvjetno, s blagom notom badema. Odlično uz plodove mora i tjesteninu s tartufima.",
    ),
    like: null,
  },
  teran: {
    taste: L(
      "Istria's red: deep purple, lively and juicy, with wild berries. Made for prosciutto and slow-cooked meat.",
      "Der Rotwein Istriens: tiefviolett, lebhaft und saftig, mit Waldbeeren. Wie gemacht für Pršut und Schmorgerichte.",
      "Istarsko crno vino: tamnoljubičasto, živo i sočno, s notama šumskog voća. Za pršut i jela s dugim kuhanjem.",
    ),
    like: null,
  },
  grasevina: {
    taste: L(
      "Croatia's most planted white, from Slavonia and the Danube. Crisp, apple-fresh and easy to love.",
      "Die meistangebaute Weißweinsorte Kroatiens, aus Slawonien und dem Donauraum. Knackig, apfelfrisch und unkompliziert.",
      "Najraširenija bijela sorta u Hrvatskoj, iz Slavonije i Podunavlja. Svježa, s notom jabuke, lako se pije.",
    ),
    like: L(
      "Known in Austria as Welschriesling (not related to Riesling).",
      "In Österreich als Welschriesling bekannt (nicht mit dem Riesling verwandt).",
      "U Austriji poznata kao Welschriesling (nije u srodstvu s rizlingom).",
    ),
  },
  frankovka: {
    taste: L(
      "A medium-bodied red from continental Croatia, with sour cherry and pepper.",
      "Ein mittelkräftiger Rotwein aus dem kontinentalen Kroatien, mit Sauerkirsche und Pfeffer.",
      "Srednje puno crno vino iz kontinentalne Hrvatske, s notama višnje i papra.",
    ),
    like: L(
      "The same grape as Austrian Blaufränkisch, called Lemberger in Washington State.",
      "Dieselbe Rebsorte wie der österreichische Blaufränkisch, in Württemberg als Lemberger bekannt.",
      "Ista sorta kao austrijski Blaufränkisch, u američkoj saveznoj državi Washington zove se Lemberger.",
    ),
  },
  traminac: {
    taste: L(
      "An aromatic white with rose petals and lychee, often a touch off-dry. A favorite in Ilok cellars on the Danube.",
      "Ein aromatischer Weißwein mit Rosenblüte und Litschi, oft mit leichter Restsüße. Ein Klassiker in den Kellern von Ilok an der Donau.",
      "Aromatično bijelo vino s notama ruže i ličija, često polusuho. Tradicija iločkih podruma na Dunavu.",
    ),
    like: L(
      "From the Traminer family, cousin of Alsace Gewürztraminer.",
      "Aus der Traminer-Familie, verwandt mit dem Gewürztraminer aus dem Elsass.",
      "Iz obitelji traminaca, srodan alzaškom Gewürztramineru.",
    ),
  },
};

/** The grapes introduced on the home page, in this order. */
export const featuredGrapes = ["plavac-mali", "posip", "malvazija-istarska", "grasevina"];
