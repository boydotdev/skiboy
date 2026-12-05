// Resort definitions for server-side data fetching
// This mirrors the TypeScript resort data but in plain JS for the server

export const japanResorts = [
  { id: 'niseko-united', name: 'Niseko United', latitude: 42.8635, longitude: 140.6981, liftStatusType: 'liftie', liftieId: 'niseko' },
  { id: 'rusutsu', name: 'Rusutsu Resort', latitude: 42.75, longitude: 140.90, liftStatusType: 'scrape' },
  { id: 'niseko-moiwa', name: 'Niseko Moiwa', latitude: 42.85, longitude: 140.63 },
  { id: 'iwanai', name: 'Iwanai Resort', latitude: 42.95, longitude: 140.51 },
  { id: 'kamui', name: 'Kamui Ski Links', latitude: 43.82, longitude: 142.27 },
  { id: 'furano', name: 'Furano Ski Resort', latitude: 43.28, longitude: 142.47 },
  { id: 'pippu', name: 'Pippu Ski Resort', latitude: 43.86, longitude: 142.48 },
  { id: 'nayoro-piyashiri', name: 'Nayoro Piyashiri', latitude: 44.3667, longitude: 142.4333 },
  { id: 'kiroro', name: 'Kiroro Snow World', latitude: 43.0701, longitude: 140.9891, liftStatusType: 'scrape' },
  { id: 'mount-racey', name: 'Mount Racey', latitude: 43.0667, longitude: 141.9667 },
  { id: 'canmore', name: 'Canmore Ski Village', latitude: 43.2167, longitude: 141.0833 },
];

export const coloradoResorts = [
  { id: 'breckenridge', name: 'Breckenridge', latitude: 39.4817, longitude: -106.0384, liftStatusType: 'liftie' },
  { id: 'keystone', name: 'Keystone', latitude: 39.6069, longitude: -105.9497, liftStatusType: 'liftie' },
  { id: 'arapahoe-basin', name: 'Arapahoe Basin', latitude: 39.6426, longitude: -105.8719, liftStatusType: 'liftie' },
  { id: 'copper-mountain', name: 'Copper Mountain', latitude: 39.5022, longitude: -106.1497, liftStatusType: 'liftie', liftieId: 'copper' },
  { id: 'loveland', name: 'Loveland', latitude: 39.6800, longitude: -105.8978, liftStatusType: 'liftie' },
  { id: 'vail', name: 'Vail', latitude: 39.6061, longitude: -106.3550, liftStatusType: 'liftie' },
  { id: 'beaver-creek', name: 'Beaver Creek', latitude: 39.6042, longitude: -106.5165, liftStatusType: 'liftie' },
  { id: 'aspen-mountain', name: 'Aspen Mountain', latitude: 39.1869, longitude: -106.8179, liftStatusType: 'liftie' },
  { id: 'aspen-highlands', name: 'Aspen Highlands', latitude: 39.1822, longitude: -106.8556, liftStatusType: 'liftie' },
  { id: 'buttermilk', name: 'Buttermilk', latitude: 39.2069, longitude: -106.8647, liftStatusType: 'liftie' },
  { id: 'snowmass', name: 'Snowmass', latitude: 39.2130, longitude: -106.9378, liftStatusType: 'liftie' },
  { id: 'winter-park', name: 'Winter Park', latitude: 39.8841, longitude: -105.7625, liftStatusType: 'liftie' },
  { id: 'eldora', name: 'Eldora Mountain', latitude: 39.9372, longitude: -105.5828, liftStatusType: 'liftie' },
  { id: 'steamboat', name: 'Steamboat', latitude: 40.4572, longitude: -106.8045, liftStatusType: 'liftie' },
  { id: 'telluride', name: 'Telluride', latitude: 37.9375, longitude: -107.8123, liftStatusType: 'liftie' },
  { id: 'crested-butte', name: 'Crested Butte', latitude: 38.8986, longitude: -106.9653, liftStatusType: 'liftie' },
  { id: 'wolf-creek', name: 'Wolf Creek', latitude: 37.4747, longitude: -106.7936, liftStatusType: 'liftie' },
  { id: 'purgatory', name: 'Purgatory', latitude: 37.6303, longitude: -107.8142, liftStatusType: 'liftie' },
];

export const waOrResorts = [
  { id: 'mtbaker', name: 'Mt Baker', latitude: 48.8585, longitude: -121.6771, liftStatusType: 'liftie' },
  { id: '49-degrees-north', name: '49 Degrees North', latitude: 48.3010, longitude: -117.5600 },
  { id: 'stevens-pass', name: 'Stevens Pass', latitude: 47.7500, longitude: -121.0900, liftStatusType: 'liftie' },
  { id: 'crystal-mountain', name: 'Crystal Mountain', latitude: 46.9200, longitude: -121.5200, liftStatusType: 'liftie' },
  { id: 'summit-at-snoqualmie', name: 'Summit at Snoqualmie', latitude: 47.4240, longitude: -121.4180, liftStatusType: 'liftie' },
  { id: 'mission-ridge', name: 'Mission Ridge', latitude: 47.3400, longitude: -120.4700 },
  { id: 'white-pass', name: 'White Pass', latitude: 46.6400, longitude: -121.3900 },
  { id: 'mt-hood-meadows', name: 'Mt Hood Meadows', latitude: 45.3318, longitude: -121.6650, liftStatusType: 'liftie' },
  { id: 'timberline', name: 'Timberline Lodge', latitude: 45.3230, longitude: -121.7110, liftStatusType: 'liftie' },
  { id: 'mt-hood-skibowl', name: 'Mt Hood Skibowl', latitude: 45.3018, longitude: -121.7732 },
  { id: 'mt-bachelor', name: 'Mt Bachelor', latitude: 44.0033, longitude: -121.6788, liftStatusType: 'liftie' },
  { id: 'willamette-pass', name: 'Willamette Pass', latitude: 43.6100, longitude: -122.0300 },
  { id: 'mt-ashland', name: 'Mt Ashland', latitude: 42.0900, longitude: -122.7200 },
  { id: 'anthony-lakes', name: 'Anthony Lakes', latitude: 44.9700, longitude: -118.2300 },
];

export const northeastResorts = [
  // White Mountains, NH
  { id: 'black-mountain-nh', name: 'Black Mountain', latitude: 44.1528, longitude: -71.1822 },
  { id: 'attitash', name: 'Attitash', latitude: 44.09, longitude: -71.21, liftStatusType: 'liftie' },
  { id: 'wildcat', name: 'Wildcat Mountain', latitude: 44.2553, longitude: -71.2008, liftStatusType: 'liftie' },
  { id: 'cranmore', name: 'Cranmore Mountain', latitude: 44.0538, longitude: -71.1060 },
  { id: 'jackson-xc', name: 'Jackson XC', latitude: 44.1475, longitude: -71.1843 },
  // Northern Vermont
  { id: 'jay-peak', name: 'Jay Peak', latitude: 44.9347, longitude: -72.5022 },
  { id: 'smugglers-notch', name: "Smugglers' Notch", latitude: 44.5553, longitude: -72.7957 },
  { id: 'stowe', name: 'Stowe', latitude: 44.5258, longitude: -72.7858, liftStatusType: 'liftie' },
  { id: 'burke', name: 'Burke Mountain', latitude: 44.5712, longitude: -71.8923 },
  { id: 'bolton-valley', name: 'Bolton Valley', latitude: 44.4095, longitude: -72.8685 },
  // Central Vermont
  { id: 'sugarbush', name: 'Sugarbush', latitude: 44.1373, longitude: -72.9068, liftStatusType: 'liftie' },
  { id: 'mad-river-glen', name: 'Mad River Glen', latitude: 44.2009, longitude: -72.9246 },
  { id: 'killington', name: 'Killington', latitude: 43.6045, longitude: -72.8201, liftStatusType: 'liftie' },
  { id: 'pico', name: 'Pico Mountain', latitude: 43.6617, longitude: -72.8439, liftStatusType: 'liftie' },
  // Southern Vermont
  { id: 'okemo', name: 'Okemo', latitude: 43.4008, longitude: -72.7167, liftStatusType: 'liftie' },
  { id: 'stratton', name: 'Stratton', latitude: 43.1137, longitude: -72.9112, liftStatusType: 'liftie' },
  { id: 'mount-snow', name: 'Mount Snow', latitude: 42.9678, longitude: -72.8945, liftStatusType: 'liftie' },
  { id: 'bromley', name: 'Bromley Mountain', latitude: 43.2279, longitude: -72.9387 },
  { id: 'magic-mountain', name: 'Magic Mountain', latitude: 43.2028, longitude: -72.7764 },
];

// Map region to resorts
export const regionResorts = {
  japan: japanResorts,
  colorado: coloradoResorts,
  'wa-or': waOrResorts,
  northeast: northeastResorts,
};

// Get resorts for current region from environment
export function getResorts(region) {
  return regionResorts[region] || [];
}
