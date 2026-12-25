// The surroundings each landmark has in real life. Words can be combined:
//   river, lake, bay   water between the road and the landmark (bay is wide, with sailing boats)
//   hill, crag         stands on a gentle hill or a steep rock
//   mountain, hills, cliffs, dunes   what rises behind it
//   town, forest, park, jungle, palms   what stands around it
//   wild               water without boats
// Landmarks that stand in or by the sea have `at: 'water'` or `at: 'shore'` in their own entry instead.
export const settings = {
  // France, Italy, United Kingdom, Spain, Germany
  'fr-arc': 'town', 'fr-chambord': 'river forest', 'fr-notredame': 'river town', 'fr-eiffel': 'river park',
  'it-pisa': 'park town', 'it-florence': 'town hills', 'it-milan': 'town', 'it-colosseum': 'town park',
  'uk-stonehenge': 'hills', 'uk-edinburgh': 'town', 'uk-caernarfon': 'river town', 'uk-bigben': 'river town',
  'es-alhambra': 'hill forest mountain', 'es-mancha': 'hill', 'es-segovia': 'town', 'es-guggenheim': 'river hills', 'es-sagrada': 'lake park wild',
  'de-brandenburg': 'town park', 'de-cologne': 'river town', 'de-frauenkirche': 'river town', 'de-tvtower': 'town park', 'de-neuschwanstein': 'forest mountain',
  // Netherlands, Greece, Switzerland, Portugal, Austria
  'nl-kinderdijk': 'river', 'nl-keukenhof': 'lake park wild', 'nl-rijksmuseum': 'lake town wild',
  'gr-whitetower': 'bay town', 'gr-meteora': 'cliffs', 'gr-epidaurus': 'hill forest hills', 'gr-parthenon': 'crag town',
  'ch-chapel': 'town mountain', 'ch-zytglogge': 'town', 'ch-jetdeau': 'mountain', 'ch-matterhorn': 'lake forest wild',
  'pt-evora': 'hill town', 'pt-porto': 'town', 'pt-bomjesus': 'forest',
  'at-riesenrad': 'park', 'at-salzburg': 'river mountain', 'at-stephens': 'town', 'at-schonbrunn': 'park hills',
  // Ireland, Belgium, Luxembourg, Denmark, Sweden, Norway, Finland
  'ie-glendalough': 'lake forest hills wild', 'ie-blarney': 'river forest', 'ie-hapenny': 'town', 'ie-cashel': 'hills',
  'be-bruges': 'river town', 'be-gravensteen': 'river town', 'be-waterloo': '', 'be-grandplace': 'town', 'be-atomium': 'park',
  'lu-vianden': 'river forest', 'lu-schiessen': 'forest cliffs', 'lu-adolphe': 'forest', 'lu-notredame': 'town', 'lu-palace': 'town',
  'dk-kronborg': 'bay', 'dk-viking': 'bay', 'dk-roundtower': 'town', 'dk-nyhavn': 'river',
  'se-cityhall': 'bay', 'se-dala': 'forest', 'se-torso': 'bay',
  'no-borgund': 'mountain forest', 'no-holmenkollen': 'forest', 'no-opera': 'bay', 'no-bryggen': 'bay mountain',
  'fi-helsinki': 'hill town', 'fi-santa': 'forest', 'fi-uspenski': 'crag', 'fi-sibelius': 'forest',
  // Iceland, Baltic countries
  'is-hallgrims': 'hill town', 'is-strokkur': 'hills', 'is-turf': 'hills', 'is-skogafoss': 'river wild',
  'ee-viru': 'town', 'ee-nevsky': 'hill town', 'ee-townhall': 'town', 'ee-narva': 'river',
  'lv-freedom': 'park', 'lv-turaida': 'hill forest', 'lv-rundale': 'park', 'lv-stpeters': 'river town', 'lv-blackheads': 'town',
  'lt-gediminas': 'river forest', 'lt-crosses': '', 'lt-cathedral': 'town park', 'lt-anne': 'river park',
  // Poland, Czechia, Slovakia, Hungary, Slovenia
  'pl-crane': 'river town', 'pl-mary': 'town', 'pl-palace': 'park', 'pl-wawel': 'river',
  'cz-clock': 'town', 'cz-charles': 'town', 'cz-karlstejn': 'forest hills', 'cz-dancing': 'river town', 'cz-castle': 'river',
  'sk-bratislava': 'river', 'sk-spis': 'hills', 'sk-blue': 'town', 'sk-bojnice': 'park forest',
  'hu-heroes': 'park', 'hu-bastion': 'hill forest', 'hu-matthias': 'hill town',
  'si-dragon': 'town', 'si-predjama': 'forest', 'si-ljubljana': 'town forest',
  // Croatia, Bosnia, Serbia, Montenegro, Albania, North Macedonia, Kosovo
  'hr-pula': 'bay', 'hr-plitvice': 'forest', 'hr-marks': 'hill town', 'hr-split': 'bay palms',
  'ba-sebilj': 'town hills', 'ba-mostar': 'hills', 'ba-jajce': 'forest hills', 'ba-begova': 'town', 'ba-vijecnica': 'river hills',
  'rs-kalemegdan': 'river park', 'rs-djavolja': 'forest', 'rs-petrovaradin': 'river', 'rs-sava': 'park',
  'me-kotor': 'bay', 'me-tara': 'forest mountain', 'me-ostrog': 'mountain',
  'al-skanderbeg': 'park town', 'al-gjirokaster': 'mountain', 'al-berat': 'river', 'al-ethem': 'town', 'al-butrint': 'lake forest wild',
  'mk-stonebridge': 'town', 'mk-samuel': 'forest', 'mk-cross': 'forest', 
  'xk-newborn': 'town', 'xk-prizren': 'river town hills', 'xk-library': 'park', 'xk-gracanica': 'park', 'xk-fortress': 'forest',
  // Bulgaria, Romania, Ukraine, Moldova, Belarus, Russia
  'bg-tsarevets': 'river forest', 'bg-belogradchik': 'forest', 'bg-plovdiv': 'hill town', 'bg-nevsky': 'town', 'bg-rila': 'forest mountain',
  'ro-ateneu': 'park town', 'ro-column': 'park', 'ro-voronet': 'forest hills', 'ro-peles': 'forest mountain', 'ro-bran': 'forest hills',
  'ua-goldengate': 'park town', 'ua-kamianets': 'river', 'ua-lviv': 'town park', 'ua-motherland': 'river forest', 'ua-sophia': 'town',
  'md-arch': 'park', 'md-orhei': 'river wild', 'md-soroca': 'river', 'md-nativity': 'park', 'md-milestii': 'hills',
  'by-gates': 'town', 'by-nesvizh': 'lake park', 'by-library': 'park', 'by-bison': 'forest',
  'ru-winter': 'river', 'ru-peterhof': 'forest', 'ru-spasskaya': 'river town', 'ru-basil': 'town',
  // The smallest countries, Malta and Cyprus
  'va-square': 'town', 'va-stairs': 'park', 'va-gardens': 'park', 'va-sistine': 'town', 'va-basilica': '',
  'mc-casino': 'palms park', 'mc-cathedral': 'town', 'mc-palace': 'bay',
  'sm-gate': 'hill town', 'sm-cesta': 'forest', 'sm-basilica': 'hill town', 'sm-palazzo': 'hill town', 'sm-guaita': 'forest',
  'ad-vall': 'town mountain', 'ad-engolasters': 'hill forest mountain', 'ad-bridge': 'mountain', 'ad-caldea': 'river mountain', 'ad-caselles': 'hill mountain',
  'li-redhouse': 'hill', 'li-gutenberg': 'mountain', 'li-bridge': 'mountain', 'li-florin': 'town', 'li-vaduz': 'forest mountain',
  'mt-mdina': 'hill', 'mt-hagar': 'hill', 'mt-mosta': 'town',
  'cy-kolossi': 'park', 'cy-tombs': 'bay wild', 'cy-lazarus': 'town palms',
};
