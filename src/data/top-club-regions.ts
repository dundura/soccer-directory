// Top soccer clubs by state (Neil 2026-12-25): metro regions inside a state, built from club city data.
// A club joins a region when its city (from the rankings team pages or its club page) is in the list.
// A region section shows only when it has at least MIN_REGION_CLUBS clubs. City names are matched
// case-insensitively, without dots ("St Louis" = "St. Louis").
export type ClubRegion = { slug: string; name: string; cities: string[] };

export const MIN_REGION_CLUBS = 5;

export const CLUB_REGIONS: Record<string, ClubRegion[]> = {
  AZ: [
    { slug: "phoenix", name: "Phoenix area", cities: ["Phoenix", "Scottsdale", "Peoria", "Gilbert", "Mesa", "Chandler", "Tempe", "Glendale", "Surprise", "Goodyear", "Queen Creek", "Avondale", "Cave Creek"] },
  ],
  CA: [
    { slug: "bay-area", name: "San Francisco Bay Area", cities: ["San Francisco", "San Jose", "Palo Alto", "Oakland", "Pleasanton", "Berkeley", "Saratoga", "Los Altos", "Greenbrae", "Danville", "Newark", "Woodside", "Los Gatos", "Moraga", "Santa Clara", "Clayton", "Livermore", "Hayward", "San Ramon", "Belmont", "Bay Area", "Walnut Creek", "Brentwood", "Orinda", "Menlo Park", "Alameda", "Martinez", "Morgan Hill", "Fremont", "Mountain View", "Sunnyvale", "Cupertino", "San Mateo", "Redwood City", "Burlingame", "Concord", "Pleasant Hill", "Lafayette", "Dublin", "Union City", "San Rafael", "Mill Valley", "Novato", "Santa Rosa", "Petaluma", "Napa", "Fairfield", "Vacaville", "Gilroy"] },
    { slug: "los-angeles", name: "Los Angeles area", cities: ["Los Angeles", "Torrance", "Woodland Hills", "Carson", "Cerritos", "Pacific Palisades", "Pomona", "Pasadena", "Long Beach", "Santa Monica", "Glendale", "Burbank", "Santa Clarita", "Valencia", "Manhattan Beach", "Redondo Beach", "Palos Verdes", "Downey", "Whittier", "West Covina", "Calabasas", "Encino", "Northridge", "Sherman Oaks", "El Segundo", "Hawthorne", "Lakewood", "Arcadia", "Claremont", "La Canada Flintridge", "Thousand Oaks", "Camarillo", "Ventura", "Oxnard", "Simi Valley", "Moorpark"] },
    { slug: "orange-county", name: "Orange County", cities: ["Costa Mesa", "Irvine", "San Juan Capistrano", "Laguna Hills", "Fullerton", "Seal Beach", "Anaheim", "Huntington Beach", "Newport Beach", "Mission Viejo", "Tustin", "Orange", "Santa Ana", "Lake Forest", "Laguna Niguel", "Yorba Linda", "Rancho Santa Margarita", "Aliso Viejo", "Ladera Ranch", "Buena Park", "Cypress", "Garden Grove", "Placentia", "Brea"] },
    { slug: "inland-empire", name: "Inland Empire", cities: ["Ontario", "Eastvale", "Temecula", "Norco", "Riverside", "Corona", "Rancho Cucamonga", "Murrieta", "Chino", "Chino Hills", "Fontana", "Redlands", "San Bernardino", "Upland", "Menifee", "Lake Elsinore"] },
    { slug: "san-diego", name: "San Diego area", cities: ["San Diego", "Chula Vista", "Carlsbad", "Del Mar", "Bonita", "Oceanside", "Escondido", "Encinitas", "Poway", "Vista", "San Marcos", "La Jolla", "El Cajon", "Rancho Santa Fe", "Solana Beach"] },
    { slug: "sacramento", name: "Sacramento area", cities: ["Sacramento", "Rocklin", "Rancho Cordova", "Folsom", "West Sacramento", "Roseville", "El Dorado Hills", "Granite Bay", "Davis", "Elk Grove", "Woodland", "Citrus Heights", "Lincoln", "Auburn"] },
    { slug: "central-valley", name: "Central Valley", cities: ["Stockton", "Modesto", "Clovis", "Merced", "Lathrop", "Visalia", "Porterville", "Turlock", "Fresno", "Madera", "Bakersfield", "Tracy", "Manteca", "Lodi"] },
  ],
  CO: [
    { slug: "denver", name: "Denver area", cities: ["Aurora", "Littleton", "Boulder", "Centennial", "Arvada", "Denver", "Broomfield", "Commerce City", "Lakewood", "Highlands Ranch", "Parker", "Castle Rock", "Westminster", "Thornton", "Golden", "Englewood", "Lone Tree", "Louisville", "Longmont", "Brighton"] },
  ],
  FL: [
    { slug: "south-florida", name: "South Florida", cities: ["Miami", "Doral", "Boca Raton", "Sunrise", "Hialeah", "Davie", "Coral Springs", "Weston", "Palm Beach Gardens", "Wellington", "Miramar", "Fort Lauderdale", "Plantation", "Pembroke Pines", "Hollywood", "Parkland", "Delray Beach", "Boynton Beach", "West Palm Beach", "Jupiter", "Homestead", "Kendall", "Pompano Beach", "Coconut Creek"] },
    { slug: "tampa-bay", name: "Tampa Bay", cities: ["Tampa", "Odessa", "Bradenton", "Brandon", "Clearwater", "Largo", "St Petersburg", "Lakewood Ranch", "Wesley Chapel", "Lutz", "Riverview", "Sarasota", "Palm Harbor", "Land O Lakes"] },
    { slug: "orlando", name: "Orlando area", cities: ["Orlando", "Winter Springs", "Sanford", "Kissimmee", "Oviedo", "Winter Park", "Lake Mary", "Clermont", "Apopka", "Altamonte Springs", "Ocoee", "Winter Garden"] },
    { slug: "jacksonville", name: "Jacksonville area", cities: ["Jacksonville", "St Johns", "Ponte Vedra", "Fleming Island", "Orange Park"] },
  ],
  GA: [
    { slug: "atlanta", name: "Atlanta area", cities: ["Marietta", "Atlanta", "Duluth", "Fayetteville", "Dacula", "Cumming", "Woodstock", "Lilburn", "Liburn", "Alpharetta", "Roswell", "Kennesaw", "Peachtree City", "Lawrenceville", "Suwanee", "Johns Creek", "Milton", "Snellville", "Buford", "Canton", "Smyrna", "Decatur", "Sandy Springs", "Newnan", "McDonough", "Gainesville"] },
  ],
  IL: [
    { slug: "chicago", name: "Chicago area", cities: ["Chicago", "Naperville", "Highland Park", "Palatine", "Glenview", "New Lenox", "Libertyville", "Itasca", "Schaumburg", "Aurora", "Wheaton", "Oak Brook", "Lake Forest", "Arlington Heights", "Barrington", "Elmhurst", "Hinsdale", "Orland Park", "Bolingbrook", "Plainfield", "Elgin", "St Charles", "Downers Grove", "Evanston", "Skokie", "Lombard", "Lisle"] },
  ],
  IN: [
    { slug: "indianapolis", name: "Indianapolis area", cities: ["Noblesville", "Westfield", "Indianapolis", "Carmel", "Fishers", "Zionsville"] },
  ],
  KS: [
    { slug: "kansas-city", name: "Kansas City area", cities: ["Overland Park", "Merriam", "Kansas City", "Olathe", "Lenexa", "Shawnee", "Leawood"] },
  ],
  MA: [
    { slug: "boston", name: "Boston area", cities: ["Hingham", "Foxborough", "Mendon", "Newton", "Framingham", "Charlestown", "Boston", "Needham", "Wellesley", "Lexington", "Burlington", "Woburn", "Braintree", "Quincy", "Natick"] },
  ],
  MD: [
    { slug: "dc-suburbs", name: "Washington, DC suburbs", cities: ["Upper Marlboro", "Germantown", "Gaithersburg", "Silver Spring", "Bethesda", "Rockville", "Potomac", "Bowie", "Olney"] },
    { slug: "baltimore", name: "Baltimore area", cities: ["Baltimore", "Ellicott City", "Mt Airy", "Columbia", "Towson", "Annapolis", "Bel Air", "Severna Park"] },
  ],
  MI: [
    { slug: "detroit", name: "Detroit area", cities: ["Livonia", "Pontiac", "Novi", "Rochester", "Washington", "Plymouth", "Brighton", "Ann Arbor", "Troy", "Canton", "Farmington Hills", "Bloomfield Hills", "Northville", "Sterling Heights", "Clarkston", "Rochester Hills"] },
  ],
  MN: [
    { slug: "twin-cities", name: "Twin Cities", cities: ["Plymouth", "Stillwater", "Richfield", "Rosemount", "Elk River", "White Bear Lake", "Lakeville", "Roseville", "Eagan", "Prior Lake", "Blaine", "Minneapolis", "St Paul", "Bloomington", "Edina", "Woodbury", "Eden Prairie", "Minnetonka", "Burnsville", "Apple Valley", "Maple Grove", "Shakopee"] },
  ],
  MO: [
    { slug: "st-louis", name: "St. Louis area", cities: ["St Louis", "Fenton", "O'Fallon", "Chesterfield", "Ballwin", "Kirkwood", "St Charles", "Wildwood"] },
    { slug: "kansas-city", name: "Kansas City area", cities: ["Kansas City", "Lee's Summit", "Independence", "Liberty", "Blue Springs"] },
  ],
  NC: [
    { slug: "raleigh-durham-triangle", name: "Raleigh-Durham (Triangle)", cities: ["Raleigh", "Durham", "Cary", "Chapel Hill", "Apex", "Holly Springs", "Morrisville", "Wake Forest", "Garner", "Fuquay-Varina", "Knightdale", "Wendell", "Clayton", "Hillsborough", "Carrboro", "Pittsboro", "Rolesville"] },
    { slug: "charlotte", name: "Charlotte area", cities: ["Charlotte", "Cornelius", "Pineville", "Huntersville", "Matthews", "Mint Hill", "Davidson", "Mooresville", "Concord", "Gastonia", "Monroe", "Indian Trail", "Waxhaw", "Kannapolis"] },
    { slug: "triad", name: "Greensboro and Winston-Salem (Triad)", cities: ["Greensboro", "Winston-Salem", "High Point", "Advance", "Kernersville", "Burlington", "Clemmons", "Lewisville"] },
  ],
  NJ: [
    { slug: "north-jersey", name: "North Jersey", cities: ["Florham Park", "Randolph", "Ridgefield Park", "Newark", "Lincoln Park", "Franklin Lakes", "Sparta", "Bernardsville", "Whippany", "Somerset", "Morristown", "Montclair", "Wayne", "Paramus", "Clifton", "Parsippany", "Ridgewood", "Bridgewater"] },
    { slug: "central-south-jersey", name: "Central and South Jersey", cities: ["Tinton Falls", "Manasquan", "Hamilton", "Pennington", "Pitman", "Westampton", "Medford", "Princeton", "Cherry Hill", "Toms River", "Freehold", "Marlboro"] },
  ],
  NY: [
    { slug: "nyc-long-island", name: "New York City and Long Island", cities: ["New York", "Maspeth", "Middle Village", "Brooklyn", "North Bellmore", "Central Islip", "Garden City", "Queens", "Bronx", "Staten Island", "Manhattan", "Long Island City", "Huntington", "Massapequa", "Commack", "Smithtown"] },
    { slug: "westchester-hudson-valley", name: "Westchester and Hudson Valley", cities: ["Orangeburg", "Purchase", "New Windor", "New Windsor", "Monroe", "Bedford Hills", "White Plains", "Rye", "Scarsdale", "Yorktown"] },
  ],
  OH: [
    { slug: "cincinnati", name: "Cincinnati area", cities: ["Cincinnati", "Milford", "Mason", "West Chester", "Loveland"] },
    { slug: "columbus", name: "Columbus area", cities: ["Columbus", "Dublin", "Plain City", "Ostrander", "Westerville", "Hilliard", "Powell", "Worthington", "Delaware", "Lewis Center", "Gahanna"] },
    { slug: "cleveland", name: "Cleveland area", cities: ["Rocky River", "North Royalton", "North Rovalton", "Avon", "Brecksville", "Medina", "Cleveland", "Strongsville", "Solon", "Westlake", "Mentor", "Hudson"] },
  ],
  OK: [
    { slug: "tulsa", name: "Tulsa area", cities: ["Tulsa", "Sand Springs", "Broken Arrow", "Owasso", "Jenks", "Bixby"] },
    { slug: "oklahoma-city", name: "Oklahoma City area", cities: ["Norman", "Edmond", "Oklahoma City", "Moore", "Yukon"] },
  ],
  OR: [
    { slug: "portland", name: "Portland area", cities: ["Portland", "Beaverton", "Hillsboro", "Tigard", "West Linn", "Lake Oswego", "Tualatin", "Wilsonville", "Gresham"] },
  ],
  PA: [
    { slug: "philadelphia", name: "Philadelphia area", cities: ["Chester", "Conshohocken", "North Wales", "West Chester", "Devon", "Perkasie", "Royersford", "Fallsington", "Richboro", "Philadelphia", "King of Prussia", "Doylestown", "Media", "Malvern", "Wayne", "Newtown"] },
    { slug: "pittsburgh", name: "Pittsburgh area", cities: ["Pittsburgh", "Bridgeville", "Wexford", "Cranberry"] },
  ],
  TN: [
    { slug: "nashville", name: "Nashville area", cities: ["Franklin", "Hendersonville", "Brentwood", "Nashville", "Murfreesboro"] },
  ],
  TX: [
    { slug: "dallas-fort-worth", name: "Dallas-Fort Worth", cities: ["Dallas", "Fort Worth", "Frisco", "Allen", "Plano", "Richardson", "Addison", "Farmers Branch", "Corinth", "Colleyville", "Valley Ranch", "Irving", "Coppell", "Arlington", "McKinney", "Southlake", "Grapevine", "Keller", "Flower Mound", "Lewisville", "Carrollton", "Garland", "Mesquite", "Rockwall", "Prosper", "Little Elm", "Denton", "Waxahachie", "Melissa", "Mansfield", "Euless", "Bedford", "Hurst", "Grand Prairie", "The Colony", "Wylie", "Murphy", "Sachse"] },
    { slug: "houston", name: "Houston area", cities: ["Houston", "The Woodlands", "Sugar Land", "Pearland", "Tomball", "Spring", "Katy", "Cypress", "Humble", "Kingwood", "Conroe", "Missouri City", "League City", "Friendswood", "Pasadena", "Baytown", "Richmond", "Fulshear", "Magnolia"] },
    { slug: "austin", name: "Austin area", cities: ["Austin", "Lakeway", "Georgetown", "Round Rock", "Cedar Park", "Leander", "Pflugerville", "Kyle", "Buda", "Dripping Springs", "Bee Cave", "San Marcos"] },
    { slug: "san-antonio", name: "San Antonio area", cities: ["San Antonio", "Schertz", "New Braunfels", "Boerne", "Helotes", "Converse", "Universal City", "Cibolo", "Seguin"] },
  ],
  UT: [
    { slug: "wasatch-front", name: "Salt Lake City and Wasatch Front", cities: ["Highland", "Herriman", "South Weber", "Kaysville", "Riverton", "Salt Lake City", "Sandy", "Draper", "Lehi", "Provo", "Orem", "Layton", "Bountiful", "American Fork"] },
  ],
  VA: [
    { slug: "northern-virginia", name: "Northern Virginia", cities: ["Leesburg", "Woodbridge", "Springfield", "Alexandria", "Vienna", "Arlington", "Chantilly", "Great Falls", "Fairfax", "Haymarket", "Stafford", "McLean", "Reston", "Herndon", "Ashburn", "Manassas", "Centreville", "Burke", "Sterling", "Falls Church", "Annandale", "Bristow", "Lorton"] },
    { slug: "hampton-roads", name: "Hampton Roads", cities: ["Virginia Beach", "Williamsburg", "Chesapeake", "Norfolk", "Newport News", "Hampton", "Suffolk"] },
    { slug: "richmond", name: "Richmond area", cities: ["Glen Allen", "Richmond", "Midlothian", "Henrico", "Chesterfield", "Mechanicsville"] },
  ],
  WA: [
    { slug: "seattle-puget-sound", name: "Seattle and Puget Sound", cities: ["Kirkland", "Seattle", "Issaquah", "Renton", "Snohomish", "Bellevue", "Everett", "Puyallup", "Maple Valley", "Tacoma", "Tukwila", "Redmond", "Sammamish", "Bothell", "Lynnwood", "Kent", "Federal Way", "Auburn", "Woodinville", "Mercer Island", "Mill Creek", "Lakewood", "Gig Harbor", "Olympia"] },
  ],
  WI: [
    { slug: "milwaukee", name: "Milwaukee area", cities: ["Milwaukee", "Waukesha", "Brookfield", "Germantown", "Oak Creek", "Wauwatosa", "Mequon"] },
  ],
};

/** A club Neil lists first in a state (and its region), with a "Local pick" badge. It is not part of
 *  the public-information ranking; the page says so in the method note. */
export type LocalPick = {
  /** Club name as it appears in the rankings data (to take it out of the ranked list). */
  match: string;
  name: string;
  city: string;
  region: string;
  note: string;
};

// Neil 2026-12-25: "make IDF #1 in North Carolina." IDF (Inter Development Fútbol) is in Cary, NC.
export const LOCAL_PICKS: Record<string, LocalPick> = {
  NC: {
    match: "Inter Development Futbol",
    name: "Inter Development Fútbol (IDF)",
    city: "Cary",
    region: "raleigh-durham-triangle",
    note: "IDF is a youth club in Cary that plays a possession style. It is our local pick for North Carolina and the Triangle.",
  },
};
