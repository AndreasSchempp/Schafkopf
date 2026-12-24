// Faustregeln fürs Schafkopfen, in eigenen Worten zusammengefasst aus öffentlich lesbaren Quellen (nur Leseproben, keine
// ganzen Bücher). Sie erklären die Rätsel. Die Bots benutzen sie nicht: Deren Spielweise steht in src/bots/.
// quelle: Kürzel aus QUELLEN, dahinter die Fundstelle. "wir" heißt: eigene Zählung, steht so in keiner Quelle.
export const QUELLEN = {
  d1: { name: 'Dillig, Mit Taktik zum Erfolg 1', url: 'https://schafkopfschule.de/files/inhalte/dokumente/Buecher/dillig-band-1/Dillig-Schafkopf-Mit-Taktik-zum-Erfolg-2017-05-Leseprobe.pdf' },
  d2: { name: 'Dillig, Mit Taktik zum Erfolg 2', url: 'https://schafkopfschule.de/files/inhalte/dokumente/Buecher/dillig-band-2/Dillig-Schafkopf-Mit-Taktik-zum-Erfolg-Band2-2021-09-Leseprobe-Auflage-1.pdf' },
  sp: { name: 'Sauspiel, Strategie lange Karte', url: 'https://www.sauspiel.de/schafkopf-lernen/strategie-lange-karte' },
  sf: { name: 'Sauspiel-Forum, „Sau schinden“', url: 'https://www.sauspiel.de/forum/diskussionen/6083-sau-schinden/kommentare' },
  wb: { name: 'Wikibooks, Schafkopf', url: 'https://de.wikibooks.org/wiki/Kartenspiele:_Schafkopf' },
  wir: { name: 'eigene Zählung mit unseren Bots' },
};

export const GRUPPEN = {
  ansage: 'Was sagst du an?',
  spielen: 'Du spielst',
  gegenSau: 'Gegen ein Sauspiel',
  gegenSolo: 'Gegen ein Solo',
  gegenWenz: 'Gegen Wenz und Geier',
  schmieren: 'Schmieren',
};

const R = (gruppe, kurz, text, ...quelle) => ({ gruppe, kurz, text, quelle });

export const FAUSTREGELN = {
  sauspiel: R('ansage', 'Das solide Sauspiel', 'Mit sechs Trümpfen immer. Mit fünf, wenn du eine Farbe frei hast oder eine zweite Sau besitzt. Mit vier nur mit einem hohen Ober, einem Unter und zwei Sauen.', 'd1 7.1', 'sp'),
  rufen: R('ansage', 'Ruf die kurze Farbe', 'Ruf die Sau, von deren Farbe du nur eine Karte hast. Hast du mehrere zur Wahl, nimm die mit der wertvolleren Karte.', 'd1 7.1', 'sp'),
  letzter: R('ansage', 'Dreimal weiter, dann trau dich', 'Haben alle vor dir gepasst, sitzt nirgends ein starkes Blatt. Als Letzter darfst du deshalb mehr wagen.', 'd1 7.1'),
  solo: R('ansage', 'Wann ein Solo?', 'Mit sieben Trümpfen, wenn zwei Ober und zwei Unter dabei sind. Mit sechs, wenn du die zwei höchsten Ober hast oder drei Ober und eine Sau.', 'sp'),
  stiche: R('ansage', 'Zähl, was du abgibst', 'Rechne vor jedem Alleinspiel, wie viele Stiche die Gegner machen. Zwei sind selten ein Problem, drei können schon zu viel sein.', 'd1 7.4', 'sp'),
  herzsolo: R('ansage', 'Kein wackliges Herz-Solo', 'Will vor dir schon jemand spielen, fehlen dir dessen Trümpfe. Dann lass ein unsicheres Herz-Solo bleiben.', 'd1 7.4'),
  wenz: R('ansage', 'Wann ein Wenz?', 'Zwei Unter, der Eichel-Unter dabei, und in den Farben höchstens zwei Stiche abgeben. Mit drei Untern darf es etwas schwächer sein.', 'sp', 'wb'),
  wenzSchwach: R('ansage', 'Wenz ohne die hohen Unter', 'Zwei Unter ohne den höchsten: nur mit drei Sauen als Vorhand, sonst mit allen vier. Nur ein Unter: drei bis vier Sauen und noch hohe Karten, und wenn du nicht ausspielst, muss es der Eichel-Unter sein.', 'sp'),
  ohneUnter: R('ansage', 'Wenz ohne Unter', 'Geht nur mit allen vier Sauen, und du brauchst Glück: Jede Sau muss laufen und dabei noch Augen einsammeln.', 'sp'),
  geier: R('ansage', 'Wann ein Geier?', 'Wie beim Wenz, nur mit Obern: Zwei Ober mit dem höchsten und starke Sauen. Mit nur einem Ober brauchst du drei bis vier Sauen und noch hohe Karten.', 'sp'),
  klopfen: R('ansage', 'Wann klopfen?', 'Wenn von deinen ersten vier Karten mindestens drei zu einem eigenen Spiel passen, zum Beispiel vier Trümpfe oder drei mit einem hohen Ober.', 'sp'),

  trumpf: R('spielen', 'Spieler spielt Trumpf', 'Wer gerufen hat oder gerufen ist, spielt Trumpf an, bis die Gegner keinen mehr haben. Danach laufen eure Sauen.', 'd1 7.2', 'sp', 'wb'),
  hochnieder: R('spielen', 'Einmal hoch, einmal nieder', 'Du und dein Partner spielt abwechselnd einen hohen und einen kleinen Trumpf. So fallen nicht zwei hohe auf einmal.', 'd2 7.1', 'wb'),
  selbstSuchen: R('spielen', 'Der Dumme sucht selber', 'Als Spieler suchst du deine Sau nicht selbst. Erst kommt Trumpf.', 'd1 7.1'),
  davonlaufen: R('spielen', 'Davonlaufen', 'Hast du die gerufene Sau und mindestens vier Karten der Farbe, darfst du eine kleine davon anspielen. Ohne die Zehn überleg es dir gut, und mit vielen Trümpfen spiel lieber Trumpf.', 'd1 7.2', 'd2 7.2'),
  unter: R('spielen', 'Mit einem Unter gehst du nicht unter', 'Stichst du im Solo in eine freie Farbe ein und es kommt noch jemand, nimm einen Unter. Mit Trumpf-Sau oder Trumpf-Zehn wirst du zu leicht überstochen.', 'd1 7.4', 'sp'),
  dreiOber: R('spielen', 'Drei Ober, ein Unter: stich klein', 'Die Ausnahme zum Unter-Spruch: Hast du im Solo drei Ober und nur einen Unter, stich in der ersten Runde klein. Den Unter brauchst du später noch.', 'd2 7.4'),
  mitte: R('spielen', 'In der Mitte lieber stechen', 'Kommt nach dir noch jemand, wird ein abgeworfener Spatz schnell teuer: Hinter dir kann noch geschmiert werden. Liegt schon viel im Stich, stich ein.', 'd1 7.4', 'd2 4.8'),
  abspatzen: R('spielen', 'Leere Stiche zum Abspatzen', 'Liegt fast nichts im Stich, wirf eine schwache Karte ab, statt einen Trumpf zu verbrauchen. Als Letzter ist das am sichersten, denn dann schmiert keiner mehr hinein.', 'd1 7.4', 'sp'),
  sparen: R('spielen', 'Stich nur so hoch wie nötig', 'Kommt niemand mehr nach dir, nimm den kleinsten Trumpf, der reicht. Der höchste holt dir später die anderen Trümpfe heraus.', 'wir'),
  ziehen: R('spielen', 'Den Höchsten zum Ziehen aufheben', 'In Wenz und Geier holst du mit dem höchsten Trumpf die anderen heraus. Steche deshalb mit einem kleineren ein.', 'sp'),
  holen: R('spielen', 'Bring die Trumpf-Sau heim', 'Elf Augen sind ein guter Grund für einen hohen Trumpf. Stich, wenn es sich lohnt, und nicht nur, weil du kannst.', 'd1 7.3'),
  partner: R('spielen', 'Erst wissen, wer dein Partner ist', 'Solange das offen ist, gib keine wertvollen Trümpfe in einen fremden Stich.', 'd1 7.1'),

  suchen: R('gegenSau', 'Such die Sau', 'Spielst du gegen ein Sauspiel aus, spiel die gerufene Farbe an. Die Sau muss fallen, und mit Glück sticht dein Partner sie.', 'sp', 'wb', 'd1 7.3'),
  farbe: R('gegenSau', 'Nichtspieler spielt Farbe', 'Kannst du nicht suchen, spiel trotzdem keinen Trumpf. Nimm eine Farbe, von der du selbst keine Sau hast.', 'd1 7.3', 'sp'),
  wollen: R('gegenSau', 'Stich, weil du willst, nicht weil du kannst', 'Ein hoher Trumpf ist mehr wert, wenn er später einen vollen Stich holt. Für wenige Augen heb ihn auf.', 'd1 7.3', 'd2 7.3'),
  nichtsSchenken: R('gegenSau', 'Dem Gegner nichts schenken', 'Ist ein fremder Stich nicht mehr zu holen, gib die kleinste Karte. Hohe Trümpfe und Augen brauchst du später selbst.', 'wir'),

  kurzLang: R('gegenSolo', 'Kurzer Weg, lange Farbe', 'Sitzt der Solospieler direkt nach dir, spiel deine längste Farbe an. Muss er sie bedienen oder stechen, können deine Mitspieler hinter ihm noch überstechen.', 'd1 7.5', 'sp'),
  langKurz: R('gegenSolo', 'Langer Weg, kurze Farbe', 'Sitzt der Solospieler als Letzter, spiel deine kürzeste Farbe an, aber keine Sau. Du triffst eher seine schwache Karte und bist selbst schneller frei.', 'd1 7.5', 'sp'),
  sauHinten: R('gegenSolo', 'Keine Sau auf den langen Weg', 'Sitzt der Solospieler als Letzter, sticht er deine Sau einfach weg. Ausnahme: Du hast selbst drei sichere Trumpfstiche.', 'd1 7.5'),
  mittelhand: R('gegenSolo', 'Bring den Spieler in die Mitte', 'Am schwersten hat es der Solospieler, wenn vor und nach ihm noch Gegner legen. Versuch, ihn dorthin zu bringen.', 'd1 7.5', 'd2 7.5'),
  schinden: R('gegenSolo', 'Nicht die Sau schinden', 'Wird deine Farbe angespielt, leg die Sau, solange der Solospieler dort noch eine Karte haben könnte. Hältst du sie zurück, glaubt dein Mitspieler, der Solospieler hätte sie, und verschwendet einen Trumpf.', 'd1 7.5', 'sf'),
  schmiertrumpf: R('gegenSolo', 'Fehlt der höchste Ober, gib was her', 'Kommt der Spieler nicht mit dem höchsten Trumpf, kann ein Mitspieler noch darüber. Trumpf-Sau oder Trumpf-Zehn darfst du dann riskieren, denn sonst zieht er sie dir später.', 'd1 7.5'),
  letzterTrumpf: R('gegenSolo', 'Den letzten Trumpf gleich nutzen', 'Ein einzelner Trumpf wird dir bald herausgezogen. Setz ihn ein, solange er noch etwas bringt.', 'd2 7.5'),
  vorstechen: R('gegenSolo', 'Vorstechen', 'Stich vor dem Solospieler ein, wenn du damit keinen sicheren späteren Stich hergibst. Er muss dann einen hohen Trumpf opfern oder euch den Stich lassen.', 'd1 7.5', 'd2 7.5'),
  gesehen: R('gegenSolo', 'Hast du Sau und Zehn gesehen, sollst du von der Farbe gehen', 'Sind Sau und Zehn gefallen, liegt in der Farbe nichts mehr. Dort kann der Spieler nur noch billig abspatzen.', 'd1 7.5', 'sp'),

  sauWenz: R('gegenWenz', 'Auf einen Wenz gehört eine Sau', 'Beim Wenz gibt es nur vier Trümpfe, darum laufen Sauen am Anfang oft durch. Spiel deine gleich aus. Beim Geier gilt dasselbe.', 'd1 7.5', 'sp'),
  zweiUnter: R('gegenWenz', 'Mit zwei Untern: Druck machen', 'Hast du gegen einen Wenz selbst zwei Unter, spiel deine Sauen und Zehner der Reihe nach herunter.', 'sp'),

  sicher: R('schmieren', 'In sichere Stiche das Beste', 'Gehört der Stich deiner Seite und der Spieler kann ihn nicht mehr holen, gib deine wertvollste Karte dazu, die kein Trumpf ist.', 'sp', 'wb'),
  richtung: R('schmieren', 'Der Erste gibt die Richtung vor', 'Schmiert dein erster Mitspieler, schmier auch. Bleibt er klein, bleib auch klein.', 'd1 7.5'),
  ungeklaert: R('schmieren', 'Keine ungeklärte Sau schmieren', 'Gegen ein Solo heb eine Sau lieber auf, solange ihre Farbe noch nicht gespielt ist: Sie könnte noch einen eigenen Stich machen.', 'd2 7.5', 'sf'),
  wenigstens: R('schmieren', 'Wenigstens einen König', 'Ist der Stich unsicher, aber nicht verloren, gib ein paar Augen dazu, etwa einen König. Sau und Zehn hebst du auf.', 'd2 7.5'),
};

/** Fundstelle für die Anzeige: "Dillig, Mit Taktik zum Erfolg 1, 7.5". */
export const quellenText = (r) => r.quelle.map((q) => { const [k, ...ort] = q.split(' '); return QUELLEN[k].name + (ort.length ? `, ${ort.join(' ')}` : ''); }).join('; ');
