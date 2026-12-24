// World's top football academies on MyGuestPlayers (Neil 2026-12-24): the 50 ranked academies plus
// 6 spotlight academies (Africa, Asia, Mexico), in rank order, then the 30 MLS academies (us = place
// in the MLS ranking; they link to the existing MLS guides and sit outside the world top 150). Generated from the 144 research
// (gen.py); do not edit by hand. Map positions: Natural Earth projection, computed offline for the
// two static outlines in /world-map/ (world 1000x456, Europe 1000x613).
import { MLS_ACADEMIES } from "./mls-academies";

export const WORLD_PILLAR_SLUG = "worlds-top-football-academies-2026-27";
export const WORLD_RANKING_SLUG = "best-football-academies-world-ranked-2026-27";
export const WORLD_RANKING_ID = "world-academy-ranking";
const HERO_CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog/worlds-top-football-academies-2026-27/v2";
// Neil's world academies hero art (2026-12-24).
export const WORLD_HERO_BG = {
  wide: `${HERO_CDN}/world-academies-hero-bg.jpg`,
  w960: `${HERO_CDN}/world-academies-hero-bg-960.jpg`,
  phone: `${HERO_CDN}/world-academies-hero-bg-phone.jpg`,
};
/** Club crest (Neil 2026-12-24 "needs to be their shields"): the round crest cut from Neil's guide art for
 *  the world academies; the MLS academies use their MLS pillar crest. */
export function worldCrest(a: { slug: string; us?: number }): string {
  if (a.us) return MLS_ACADEMIES.find((m) => m.slug === a.slug)?.crest ?? "";
  return `${HERO_CDN}/crests/${a.slug.replace(/-academy-guide-2026-27$/, "")}.webp`;
}
export const WORLD_MAP = {
  world: { w: 1000, h: 456, src: "/world-map/world.svg" },
  europe: { w: 1000, h: 613, src: "/world-map/europe.svg" },
} as const;

/** r rank (spotlights 100+), n name, alt search words, wx/wy world map position, ex/ey Europe map
 *  position (Europe only), idx/cies CIES training index and its world place (Oct 2026), us MLS ranking place. */
export type WorldAcademy = { r: number; n: string; alt?: string; slug: string; country: string; city: string; region: string; wx: number; wy: number; ex?: number; ey?: number; idx?: number; cies?: number; spot?: boolean; us?: number };

export const WORLD_ACADEMIES: WorldAcademy[] = [
  {"r": 1, "n": "Real Madrid", "alt": "La Fabrica", "slug": "real-madrid-academy-guide-2026-27", "country": "Spain", "city": "Madrid", "region": "Europe", "wx": 452.3, "wy": 100.3, "ex": 165.8, "ey": 463.1, "idx": 76.2, "cies": 9},
  {"r": 2, "n": "Benfica", "alt": "SL Benfica Seixal", "slug": "benfica-academy-guide-2026-27", "country": "Portugal", "city": "Seixal", "region": "Europe", "wx": 433.9, "wy": 108.0, "ex": 44.9, "ey": 514.2, "idx": 101.3, "cies": 1},
  {"r": 3, "n": "FC Barcelona", "alt": "Barca La Masia", "slug": "barcelona-academy-guide-2026-27", "country": "Spain", "city": "Sant Joan Despí", "region": "Europe", "wx": 471.0, "wy": 96.6, "ex": 288.8, "ey": 438.9, "idx": 89.1, "cies": 6},
  {"r": 4, "n": "Paris Saint-Germain", "alt": "PSG", "slug": "psg-academy-guide-2026-27", "country": "France", "city": "Poissy", "region": "Europe", "wx": 470.7, "wy": 65.7, "ex": 286.7, "ey": 235.7, "idx": 61.8, "cies": 24},
  {"r": 5, "n": "River Plate", "alt": "CA River Plate", "slug": "river-plate-academy-guide-2026-27", "country": "Argentina", "city": "Buenos Aires", "region": "South America", "wx": 266.4, "wy": 414.2, "idx": 97.6, "cies": 2},
  {"r": 6, "n": "Red Bull Salzburg", "alt": "RB Salzburg Liefering", "slug": "red-bull-salzburg-academy-guide-2026-27", "country": "Austria", "city": "Salzburg", "region": "Europe", "wx": 505.7, "wy": 70.1, "ex": 516.6, "ey": 264.9, "idx": 56.1, "cies": 31},
  {"r": 7, "n": "Boca Juniors", "alt": "CA Boca", "slug": "boca-juniors-academy-guide-2026-27", "country": "Argentina", "city": "Ezeiza", "region": "South America", "wx": 266.5, "wy": 414.3, "idx": 96.7, "cies": 3},
  {"r": 8, "n": "Flamengo", "alt": "CR Flamengo", "slug": "flamengo-academy-guide-2026-27", "country": "Brazil", "city": "Rio de Janeiro", "region": "South America", "wx": 312.1, "wy": 364.6, "idx": 63.1, "cies": 19},
  {"r": 9, "n": "Chelsea", "alt": "Cobham", "slug": "chelsea-academy-guide-2026-27", "country": "England", "city": "Cobham", "region": "Europe", "wx": 463.1, "wy": 56.1, "ex": 236.4, "ey": 172.3, "idx": 40.1, "cies": 75},
  {"r": 10, "n": "Palmeiras", "alt": "SE Palmeiras", "slug": "palmeiras-academy-guide-2026-27", "country": "Brazil", "city": "Guarulhos", "region": "South America", "wx": 301.6, "wy": 366.7, "idx": 65.7, "cies": 13},
  {"r": 11, "n": "Ajax", "alt": "AFC Ajax De Toekomst", "slug": "ajax-academy-guide-2026-27", "country": "Netherlands", "city": "Amsterdam", "region": "Europe", "wx": 479.6, "wy": 52.1, "ex": 345.2, "ey": 146.3, "idx": 89.9, "cies": 5},
  {"r": 12, "n": "São Paulo FC", "alt": "Cotia", "slug": "sao-paulo-academy-guide-2026-27", "country": "Brazil", "city": "Cotia", "region": "South America", "wx": 300.4, "wy": 367.3, "idx": 65.5, "cies": 15},
  {"r": 13, "n": "Manchester City", "alt": "Man City", "slug": "manchester-city-academy-guide-2026-27", "country": "England", "city": "Manchester", "region": "Europe", "wx": 457.5, "wy": 47.5, "ex": 200.1, "ey": 115.8, "idx": 62.3, "cies": 23},
  {"r": 14, "n": "Sporting CP", "alt": "Sporting Lisbon Alcochete", "slug": "sporting-cp-academy-guide-2026-27", "country": "Portugal", "city": "Alcochete", "region": "Europe", "wx": 434.6, "wy": 107.5, "ex": 48.9, "ey": 510.9, "idx": 85.3, "cies": 7},
  {"r": 15, "n": "FC Porto", "alt": "Porto", "slug": "porto-academy-guide-2026-27", "country": "Portugal", "city": "Olival", "region": "Europe", "wx": 436.1, "wy": 97.9, "ex": 58.9, "ey": 447.3, "idx": 45.5, "cies": 59},
  {"r": 16, "n": "Stade Rennais", "alt": "Rennes", "slug": "rennes-academy-guide-2026-27", "country": "France", "city": "Rennes", "region": "Europe", "wx": 458.8, "wy": 69.0, "ex": 208.7, "ey": 257.2, "idx": 53.2, "cies": 38},
  {"r": 17, "n": "Independiente del Valle", "alt": "IDV", "slug": "independiente-del-valle-academy-guide-2026-27", "country": "Ecuador", "city": "Sangolquí", "region": "South America", "wx": 182.7, "wy": 270.4, "idx": 55.6, "cies": 33},
  {"r": 18, "n": "Club Brugge", "alt": "Bruges", "slug": "club-brugge-academy-guide-2026-27", "country": "Belgium", "city": "Westkapelle", "region": "Europe", "wx": 474.6, "wy": 56.1, "ex": 312.0, "ey": 172.5, "idx": 44.4, "cies": 60},
  {"r": 19, "n": "Dinamo Zagreb", "alt": "GNK Dinamo", "slug": "dinamo-zagreb-academy-guide-2026-27", "country": "Croatia", "city": "Zagreb", "region": "Europe", "wx": 515.9, "wy": 78.3, "ex": 583.7, "ey": 318.5, "idx": 73.2, "cies": 12},
  {"r": 20, "n": "Olympique Lyonnais", "alt": "Lyon OL", "slug": "lyon-academy-guide-2026-27", "country": "France", "city": "Meyzieu", "region": "Europe", "wx": 480.4, "wy": 78.5, "ex": 350.4, "ey": 320.1, "idx": 44, "cies": 61},
  {"r": 21, "n": "Atlético de Madrid", "alt": "Atletico Madrid", "slug": "atletico-madrid-academy-guide-2026-27", "country": "Spain", "city": "Alcalá de Henares / Majadahonda", "region": "Europe", "wx": 453.2, "wy": 100.2, "ex": 171.9, "ey": 462.6, "idx": 52.7, "cies": 40},
  {"r": 22, "n": "Anderlecht", "alt": "RSC Anderlecht", "slug": "anderlecht-academy-guide-2026-27", "country": "Belgium", "city": "Anderlecht", "region": "Europe", "wx": 477.7, "wy": 58.1, "ex": 332.3, "ey": 185.4, "idx": 61.7, "cies": 25},
  {"r": 23, "n": "Arsenal", "alt": "Hale End", "slug": "arsenal-academy-guide-2026-27", "country": "England", "city": "London", "region": "Europe", "wx": 464.3, "wy": 54.9, "ex": 244.2, "ey": 164.9, "idx": 46.6, "cies": 55},
  {"r": 24, "n": "Nacional", "alt": "Club Nacional de Football", "slug": "nacional-academy-guide-2026-27", "country": "Uruguay", "city": "Montevideo", "region": "South America", "wx": 274.1, "wy": 414.0, "idx": 73.5, "cies": 11},
  {"r": 25, "n": "AZ Alkmaar", "alt": "AZ", "slug": "az-alkmaar-academy-guide-2026-27", "country": "Netherlands", "city": "Wijdewormer", "region": "Europe", "wx": 479.4, "wy": 51.4, "ex": 343.7, "ey": 141.3, "idx": 50.5, "cies": 45},
  {"r": 26, "n": "Vélez Sarsfield", "alt": "Velez", "slug": "velez-sarsfield-academy-guide-2026-27", "country": "Argentina", "city": "Buenos Aires", "region": "South America", "wx": 266.3, "wy": 413.4, "idx": 92, "cies": 4},
  {"r": 27, "n": "Bayern Munich", "alt": "FC Bayern", "slug": "bayern-munich-academy-guide-2026-27", "country": "Germany", "city": "Munich", "region": "Europe", "wx": 501.2, "wy": 68.6, "ex": 487.3, "ey": 254.5, "idx": 54.6, "cies": 34},
  {"r": 28, "n": "PSV Eindhoven", "alt": "PSV", "slug": "psv-academy-guide-2026-27", "country": "Netherlands", "city": "Eindhoven", "region": "Europe", "wx": 481.2, "wy": 55.5, "ex": 355.8, "ey": 168.6, "idx": 53.6, "cies": 37},
  {"r": 29, "n": "Manchester United", "alt": "Man United", "slug": "manchester-united-academy-guide-2026-27", "country": "England", "city": "Carrington", "region": "Europe", "wx": 456.9, "wy": 47.7, "ex": 196.0, "ey": 117.1, "idx": 42.3, "cies": 69},
  {"r": 30, "n": "Peñarol", "alt": "CA Penarol", "slug": "penarol-academy-guide-2026-27", "country": "Uruguay", "city": "Montevideo", "region": "South America", "wx": 274.6, "wy": 414.0, "idx": 63.5, "cies": 17},
  {"r": 31, "n": "Shakhtar Donetsk", "alt": "Shakhtar", "slug": "shakhtar-donetsk-academy-guide-2026-27", "country": "Ukraine", "city": "Shchaslyve", "region": "Europe", "wx": 560.7, "wy": 59.9, "ex": 878.7, "ey": 197.3, "idx": 48.4, "cies": 51},
  {"r": 32, "n": "AS Monaco", "alt": "Monaco", "slug": "monaco-academy-guide-2026-27", "country": "France", "city": "Monaco", "region": "Europe", "wx": 488.4, "wy": 86.9, "ex": 403.3, "ey": 374.9, "idx": 39.9, "cies": 76},
  {"r": 33, "n": "Feyenoord", "alt": "Varkenoord", "slug": "feyenoord-academy-guide-2026-27", "country": "Netherlands", "city": "Rotterdam", "region": "Europe", "wx": 478.3, "wy": 53.8, "ex": 336.9, "ey": 157.3, "idx": 55.8, "cies": 32},
  {"r": 34, "n": "KRC Genk", "alt": "Genk", "slug": "genk-academy-guide-2026-27", "country": "Belgium", "city": "Genk", "region": "Europe", "wx": 481.6, "wy": 57.3, "ex": 358.2, "ey": 180.7, "idx": 61.2, "cies": 27},
  {"r": 35, "n": "Defensor Sporting", "alt": "Defensor SC", "slug": "defensor-sporting-academy-guide-2026-27", "country": "Uruguay", "city": "Montevideo", "region": "South America", "wx": 274.8, "wy": 414.3, "idx": 83.1, "cies": 8},
  {"r": 36, "n": "Hajduk Split", "alt": "HNK Hajduk", "slug": "hajduk-split-academy-guide-2026-27", "country": "Croatia", "city": "Split", "region": "Europe", "wx": 517.8, "wy": 87.7, "ex": 596.5, "ey": 380.5, "idx": 46.2, "cies": 57},
  {"r": 37, "n": "Real Sociedad", "alt": "Zubieta", "slug": "real-sociedad-academy-guide-2026-27", "country": "Spain", "city": "San Sebastián", "region": "Europe", "wx": 457.7, "wy": 88.8, "ex": 200.9, "ey": 387.3, "idx": 36.4, "cies": 91},
  {"r": 38, "n": "Red Star Belgrade", "alt": "Crvena Zvezda", "slug": "red-star-belgrade-academy-guide-2026-27", "country": "Serbia", "city": "Belgrade", "region": "Europe", "wx": 530.5, "wy": 82.5, "ex": 680.0, "ey": 346.5, "idx": 74.1, "cies": 10},
  {"r": 39, "n": "Santos", "alt": "Santos FC", "slug": "santos-academy-guide-2026-27", "country": "Brazil", "city": "Santos", "region": "South America", "wx": 302.4, "wy": 368.6, "idx": 58.7, "cies": 29},
  {"r": 40, "n": "Fluminense", "alt": "Xerem", "slug": "fluminense-academy-guide-2026-27", "country": "Brazil", "city": "Xerém", "region": "South America", "wx": 312.6, "wy": 362.9, "idx": 59.1, "cies": 28},
  {"r": 41, "n": "Corinthians", "alt": "SC Corinthians", "slug": "corinthians-academy-guide-2026-27", "country": "Brazil", "city": "São Paulo", "region": "South America", "wx": 301.6, "wy": 366.8, "idx": 51.3, "cies": 42},
  {"r": 42, "n": "Valencia", "alt": "Valencia CF", "slug": "valencia-academy-guide-2026-27", "country": "Spain", "city": "Paterna", "region": "Europe", "wx": 462.8, "wy": 104.2, "ex": 234.6, "ey": 489.0, "idx": 37.5, "cies": 84},
  {"r": 43, "n": "Athletic Club", "alt": "Athletic Bilbao Lezama", "slug": "athletic-club-academy-guide-2026-27", "country": "Spain", "city": "Lezama", "region": "Europe", "wx": 455.1, "wy": 88.8, "ex": 183.7, "ey": 387.3, "idx": 34.8, "cies": 98},
  {"r": 44, "n": "Grêmio", "alt": "Gremio", "slug": "gremio-academy-guide-2026-27", "country": "Brazil", "city": "Eldorado do Sul", "region": "South America", "wx": 288.0, "wy": 394.0, "idx": 51, "cies": 44},
  {"r": 45, "n": "Villarreal", "alt": "Villarreal CF", "slug": "villarreal-academy-guide-2026-27", "country": "Spain", "city": "Vila-real", "region": "Europe", "wx": 464.0, "wy": 102.5, "ex": 242.3, "ey": 477.9, "idx": 34.7, "cies": 99},
  {"r": 46, "n": "Dynamo Kyiv", "alt": "Dinamo Kiev", "slug": "dynamo-kyiv-academy-guide-2026-27", "country": "Ukraine", "city": "Kyiv", "region": "Europe", "wx": 559.6, "wy": 59.5, "ex": 871.6, "ey": 194.9, "idx": 62.7, "cies": 22},
  {"r": 47, "n": "Toulouse FC", "alt": "Toulouse", "slug": "toulouse-academy-guide-2026-27", "country": "France", "city": "Toulouse", "region": "Europe", "wx": 468.9, "wy": 87.5, "ex": 275.1, "ey": 378.9, "idx": 33.8, "cies": 104},
  {"r": 48, "n": "Rosario Central", "alt": "Rosario", "slug": "rosario-central-academy-guide-2026-27", "country": "Argentina", "city": "Granadero Baigorria", "region": "South America", "wx": 257.6, "wy": 405.9, "idx": 65.7, "cies": 14},
  {"r": 49, "n": "Borussia Dortmund", "alt": "BVB Dortmund", "slug": "borussia-dortmund-academy-guide-2026-27", "country": "Germany", "city": "Dortmund", "region": "Europe", "wx": 487.8, "wy": 55.3, "ex": 399.4, "ey": 167.0, "idx": 32.1, "cies": 112},
  {"r": 50, "n": "Juventus", "alt": "Juve", "slug": "juventus-academy-guide-2026-27", "country": "Italy", "city": "Vinovo", "region": "Europe", "wx": 489.0, "wy": 81.9, "ex": 406.8, "ey": 341.9, "idx": 30.8, "cies": 121},
  {"r": 150, "n": "Génération Foot", "alt": "Generation Foot Senegal", "slug": "generation-foot-academy-guide-2026-27", "country": "Senegal", "city": "Déni Biram Ndao", "region": "Africa", "wx": 403.3, "wy": 207.5, "spot": true},
  {"r": 151, "n": "Right to Dream", "alt": "Right to Dream Ghana", "slug": "right-to-dream-academy-guide-2026-27", "country": "Ghana", "city": "Near Akosombo", "region": "Africa", "wx": 464.5, "wy": 243.2, "spot": true, "idx": 28.8, "cies": 135},
  {"r": 152, "n": "JMG Bamako", "alt": "Academie JMG Mali Academy", "slug": "jmg-academy-bamako-academy-guide-2026-27", "country": "Mali", "city": "Bamako", "region": "Africa", "wx": 435.8, "wy": 216.5, "spot": true},
  {"r": 153, "n": "Pakhtakor", "alt": "Pakhtakor Tashkent", "slug": "pakhtakor-academy-guide-2026-27", "country": "Uzbekistan", "city": "Tashkent", "region": "Asia", "wx": 692.3, "wy": 96.8, "spot": true, "idx": 50.3, "cies": 46},
  {"r": 154, "n": "Shandong Taishan", "alt": "Shandong Luneng", "slug": "shandong-taishan-academy-guide-2026-27", "country": "China", "city": "Weifang", "region": "Asia", "wx": 864.3, "wy": 116.0, "spot": true, "idx": 38.5, "cies": 79},
  {"r": 155, "n": "Pachuca", "alt": "CF Pachuca Tuzos", "slug": "pachuca-academy-guide-2026-27", "country": "Mexico", "city": "San Agustín Tlaxiaca", "region": "North America", "wx": 116.3, "wy": 185.3, "spot": true, "idx": 47.6, "cies": 53},
  {"r": 201, "n": "Real Salt Lake", "alt": "MLS USA", "slug": "real-salt-lake-academy-guest-play-2026-27", "country": "United States", "city": "Salt Lake City", "region": "USA & Canada (MLS)", "wx": 94.1, "wy": 100.1, "us": 1},
  {"r": 202, "n": "Philadelphia Union", "alt": "MLS USA", "slug": "philadelphia-union-academy-guest-play-2026-27", "country": "United States", "city": "Philadelphia", "region": "USA & Canada (MLS)", "wx": 214.6, "wy": 102.9, "us": 2},
  {"r": 203, "n": "Atlanta United", "alt": "MLS USA", "slug": "atlanta-united-academy-guest-play-2026-27", "country": "United States", "city": "Atlanta", "region": "USA & Canada (MLS)", "wx": 177.5, "wy": 127.5, "us": 3},
  {"r": 204, "n": "Orlando City", "alt": "MLS USA", "slug": "orlando-city-academy-guest-play-2026-27", "country": "United States", "city": "Orlando", "region": "USA & Canada (MLS)", "wx": 183.4, "wy": 150.1, "us": 4},
  {"r": 205, "n": "Inter Miami", "alt": "MLS USA", "slug": "inter-miami-academy-guest-play-2026-27", "country": "United States", "city": "Fort Lauderdale", "region": "USA & Canada (MLS)", "wx": 185.8, "wy": 159.9, "us": 5},
  {"r": 206, "n": "LA Galaxy", "alt": "MLS USA", "slug": "la-galaxy-academy-guest-play-2026-27", "country": "United States", "city": "Los Angeles", "region": "USA & Canada (MLS)", "wx": 63.0, "wy": 127.8, "us": 6},
  {"r": 207, "n": "FC Dallas", "alt": "MLS USA", "slug": "fc-dallas-academy-guest-play-2026-27", "country": "United States", "city": "Dallas", "region": "USA & Canada (MLS)", "wx": 134.9, "wy": 130.8, "us": 7},
  {"r": 208, "n": "Columbus Crew", "alt": "MLS USA", "slug": "columbus-crew-academy-guest-play-2026-27", "country": "United States", "city": "Columbus", "region": "USA & Canada (MLS)", "wx": 189.3, "wy": 102.4, "us": 8},
  {"r": 209, "n": "NYCFC", "alt": "MLS USA", "slug": "nycfc-academy-guest-play-2026-27", "country": "United States", "city": "New York", "region": "USA & Canada (MLS)", "wx": 220.5, "wy": 97.9, "us": 9},
  {"r": 210, "n": "FC Cincinnati", "alt": "MLS USA", "slug": "fc-cincinnati-academy-guest-play-2026-27", "country": "United States", "city": "Cincinnati", "region": "USA & Canada (MLS)", "wx": 184.2, "wy": 105.7, "us": 10},
  {"r": 211, "n": "CF Montréal", "alt": "MLS USA", "slug": "cf-montreal-academy-guest-play-2026-27", "country": "Canada", "city": "Montréal", "region": "USA & Canada (MLS)", "wx": 227.1, "wy": 79.3, "us": 11},
  {"r": 212, "n": "New York Red Bulls", "alt": "MLS USA", "slug": "new-york-red-bulls-academy-guest-play-2026-27", "country": "United States", "city": "New York", "region": "USA & Canada (MLS)", "wx": 218.8, "wy": 98.9, "us": 12},
  {"r": 213, "n": "Chicago Fire", "alt": "MLS USA", "slug": "chicago-fire-academy-guest-play-2026-27", "country": "United States", "city": "Chicago", "region": "USA & Canada (MLS)", "wx": 176.6, "wy": 94.5, "us": 13},
  {"r": 214, "n": "Toronto FC", "alt": "MLS USA", "slug": "toronto-fc-academy-guest-play-2026-27", "country": "Canada", "city": "Toronto", "region": "USA & Canada (MLS)", "wx": 205.5, "wy": 86.7, "us": 14},
  {"r": 215, "n": "St. Louis CITY SC", "alt": "MLS USA", "slug": "st-louis-city-academy-guest-play-2026-27", "country": "United States", "city": "St. Louis", "region": "USA & Canada (MLS)", "wx": 163.8, "wy": 108.0, "us": 15},
  {"r": 216, "n": "Sporting Kansas City", "alt": "MLS USA", "slug": "sporting-kc-academy-guest-play-2026-27", "country": "United States", "city": "Kansas City", "region": "USA & Canada (MLS)", "wx": 149.1, "wy": 105.9, "us": 16},
  {"r": 217, "n": "Vancouver Whitecaps", "alt": "MLS USA", "slug": "vancouver-whitecaps-academy-guest-play-2026-27", "country": "Canada", "city": "Vancouver", "region": "USA & Canada (MLS)", "wx": 75.0, "wy": 64.3, "us": 17},
  {"r": 218, "n": "Charlotte FC", "alt": "MLS USA", "slug": "charlotte-fc-academy-guest-play-2026-27", "country": "United States", "city": "Charlotte", "region": "USA & Canada (MLS)", "wx": 191.4, "wy": 122.1, "us": 18},
  {"r": 219, "n": "Colorado Rapids", "alt": "MLS USA", "slug": "colorado-rapids-academy-guest-play-2026-27", "country": "United States", "city": "Denver", "region": "USA & Canada (MLS)", "wx": 116.6, "wy": 103.1, "us": 19},
  {"r": 220, "n": "D.C. United", "alt": "MLS USA", "slug": "dc-united-academy-guest-play-2026-27", "country": "United States", "city": "Washington, D.C.", "region": "USA & Canada (MLS)", "wx": 206.5, "wy": 105.9, "us": 20},
  {"r": 221, "n": "Nashville SC", "alt": "MLS USA", "slug": "nashville-sc-academy-guest-play-2026-27", "country": "United States", "city": "Nashville", "region": "USA & Canada (MLS)", "wx": 172.3, "wy": 118.2, "us": 21},
  {"r": 222, "n": "LAFC", "alt": "MLS USA", "slug": "lafc-academy-guest-play-2026-27", "country": "United States", "city": "Los Angeles", "region": "USA & Canada (MLS)", "wx": 63.4, "wy": 127.0, "us": 22},
  {"r": 223, "n": "Houston Dynamo", "alt": "MLS USA", "slug": "houston-dynamo-academy-guest-play-2026-27", "country": "United States", "city": "Houston", "region": "USA & Canada (MLS)", "wx": 136.3, "wy": 145.0, "us": 23},
  {"r": 224, "n": "San Jose Earthquakes", "alt": "MLS USA", "slug": "san-jose-earthquakes-academy-guest-play-2026-27", "country": "United States", "city": "San Jose", "region": "USA & Canada (MLS)", "wx": 56.1, "wy": 113.3, "us": 24},
  {"r": 225, "n": "New England Revolution", "alt": "MLS USA", "slug": "new-england-revolution-academy-guest-play-2026-27", "country": "United States", "city": "Boston", "region": "USA & Canada (MLS)", "wx": 230.6, "wy": 93.7, "us": 25},
  {"r": 226, "n": "Seattle Sounders", "alt": "MLS USA", "slug": "seattle-sounders-academy-guest-play-2026-27", "country": "United States", "city": "Seattle", "region": "USA & Canada (MLS)", "wx": 74.2, "wy": 71.0, "us": 26},
  {"r": 227, "n": "Austin FC", "alt": "MLS USA", "slug": "austin-fc-academy-guest-play-2026-27", "country": "United States", "city": "Austin", "region": "USA & Canada (MLS)", "wx": 128.7, "wy": 142.9, "us": 27},
  {"r": 228, "n": "Minnesota United", "alt": "MLS USA", "slug": "minnesota-united-academy-guest-play-2026-27", "country": "United States", "city": "Minneapolis", "region": "USA & Canada (MLS)", "wx": 163.1, "wy": 81.0, "us": 28},
  {"r": 229, "n": "Portland Timbers", "alt": "MLS USA", "slug": "portland-timbers-academy-guest-play-2026-27", "country": "United States", "city": "Portland", "region": "USA & Canada (MLS)", "wx": 68.6, "wy": 79.5, "us": 29},
  {"r": 230, "n": "San Diego FC", "alt": "MLS USA", "slug": "san-diego-fc-academy-guest-play-2026-27", "country": "United States", "city": "San Diego", "region": "USA & Canada (MLS)", "wx": 65.2, "wy": 132.6, "us": 30},
];

/** "pillar" for the guide pillar, "ranking" for the ranking pillar, "guide" for a world academy guide, else null.
 *  The MLS academies link to the MLS guides, which keep their own MLS look. */
export function worldAcademyMode(slug: string): "pillar" | "ranking" | "guide" | null {
  if (slug === WORLD_PILLAR_SLUG) return "pillar";
  if (slug === WORLD_RANKING_SLUG) return "ranking";
  return WORLD_ACADEMIES.some((a) => a.slug === slug && !a.us) ? "guide" : null;
}
