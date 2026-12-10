const fs = require('node:fs');
global.window = global;
require('./data.js');
const {regions, places, images, boxes} = global.ATLAS_DATA;
const problems = [];
const regionById = new Map(regions.map(region => [region.id, region]));
const readableImage = path => {
  if (!fs.existsSync(path)) return false;
  const bytes = fs.readFileSync(path);
  return bytes[0] === 255 && bytes[1] === 216 ||
    bytes[0] === 137 && bytes[1] === 80 ||
    bytes.subarray(0, 4).toString() === 'RIFF';
};
for (const image of images) {
  if (!readableImage(image.path)) problems.push(`Missing or invalid image: ${image.name} (${image.path})`);
}
for (const place of places) {
  const region = regionById.get(place.region);
  if (!region || !readableImage(region.maps[0])) problems.push(`No map for ${place.region} / ${place.name}`);
  const image = images.find(item => item.name === place.name && (!item.region || item.region === place.region));
  if (!image && !region) problems.push(`No visual for ${place.region} / ${place.name}`);
}
const missingSpecific = places.filter(place => !images.some(image =>
  image.name === place.name && (!image.region || image.region === place.region) && !image.generic && image.kind !== 'map'
));
const listedMissing = JSON.parse(fs.readFileSync('missing-location-photos.json', 'utf8'));
if (JSON.stringify(missingSpecific) !== JSON.stringify(listedMissing)) problems.push('Missing-photo report is out of date');
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
else console.log(`OK: ${places.length} places, ${images.length} image records, ${missingSpecific.length} without a specific photo, ${Object.keys(boxes).length} regions with coordinates.`);
