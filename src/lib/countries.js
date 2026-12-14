// Liste des pays proposés pour l'indicatif téléphonique (connexion par WhatsApp).
// L'Afrique de l'Ouest et du Centre est en tête de liste, puis le reste de l'Afrique, puis le monde.
// keepZero : pays où le 0 de tête fait partie du numéro international (ex. Côte d'Ivoire, Bénin).

const flagOf = (code) =>
  String.fromCodePoint(...code.toUpperCase().split('').map((ch) => 127397 + ch.charCodeAt(0)));

const RAW = [
  // Afrique de l'Ouest
  ['NE', 'Niger', '+227'],
  ['NG', 'Nigéria', '+234'],
  ['BJ', 'Bénin', '+229', true],
  ['BF', 'Burkina Faso', '+226'],
  ['CI', "Côte d'Ivoire", '+225', true],
  ['GH', 'Ghana', '+233'],
  ['GM', 'Gambie', '+220'],
  ['GN', 'Guinée', '+224'],
  ['GW', 'Guinée-Bissau', '+245'],
  ['LR', 'Liberia', '+231'],
  ['ML', 'Mali', '+223'],
  ['MR', 'Mauritanie', '+222'],
  ['SN', 'Sénégal', '+221'],
  ['SL', 'Sierra Leone', '+232'],
  ['TG', 'Togo', '+228'],
  ['CV', 'Cap-Vert', '+238'],
  // Afrique centrale
  ['CM', 'Cameroun', '+237'],
  ['TD', 'Tchad', '+235'],
  ['CF', 'Centrafrique', '+236'],
  ['CG', 'Congo', '+242'],
  ['CD', 'RD Congo', '+243'],
  ['GA', 'Gabon', '+241', true],
  ['GQ', 'Guinée équatoriale', '+240'],
  // Afrique du Nord
  ['DZ', 'Algérie', '+213'],
  ['MA', 'Maroc', '+212'],
  ['TN', 'Tunisie', '+216'],
  ['LY', 'Libye', '+218'],
  ['EG', 'Égypte', '+20'],
  // Reste de l'Afrique
  ['BI', 'Burundi', '+257'],
  ['RW', 'Rwanda', '+250'],
  ['KE', 'Kenya', '+254'],
  ['ET', 'Éthiopie', '+251'],
  ['TZ', 'Tanzanie', '+255'],
  ['UG', 'Ouganda', '+256'],
  ['ZA', 'Afrique du Sud', '+27'],
  ['AO', 'Angola', '+244'],
  ['MG', 'Madagascar', '+261'],
  ['MU', 'Maurice', '+230'],
  ['KM', 'Comores', '+269'],
  ['DJ', 'Djibouti', '+253'],
  // Europe
  ['FR', 'France', '+33'],
  ['BE', 'Belgique', '+32'],
  ['CH', 'Suisse', '+41'],
  ['LU', 'Luxembourg', '+352'],
  ['ES', 'Espagne', '+34'],
  ['PT', 'Portugal', '+351'],
  ['IT', 'Italie', '+39', true],
  ['DE', 'Allemagne', '+49'],
  ['GB', 'Royaume-Uni', '+44'],
  ['NL', 'Pays-Bas', '+31'],
  // Amériques
  ['CA', 'Canada', '+1'],
  ['US', 'États-Unis', '+1'],
  ['BR', 'Brésil', '+55'],
  // Asie et Moyen-Orient
  ['CN', 'Chine', '+86'],
  ['TR', 'Turquie', '+90'],
  ['AE', 'Émirats arabes unis', '+971'],
  ['SA', 'Arabie saoudite', '+966'],
  ['LB', 'Liban', '+961'],
  ['IN', 'Inde', '+91'],
];

export const COUNTRIES = RAW.map(([code, name, dial, keepZero]) => ({
  code, name, dial, keepZero: !!keepZero, flag: flagOf(code),
}));

export const DEFAULT_COUNTRY = COUNTRIES[0]; // Niger

// Pour un numéro saisi au format international (ex. "+33 6 12 34 56 78"),
// retrouve le pays (indicatif le plus long qui correspond) et le reste du numéro.
const BY_LENGTH = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);

export function findCountryByNumber(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (!digits) return null;
  for (const c of BY_LENGTH) {
    const d = c.dial.replace('+', '');
    if (digits.startsWith(d)) {
      return { country: c, rest: digits.slice(d.length) };
    }
  }
  return null;
}
