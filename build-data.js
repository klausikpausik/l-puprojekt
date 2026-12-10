// Rebuild the offline fallback after refreshing the three JSON files.
const fs = require('node:fs');
const data = {
  regions: JSON.parse(fs.readFileSync('regions.json', 'utf8').replace(/^\uFEFF/, '')),
  places: JSON.parse(fs.readFileSync('places_index.json', 'utf8').replace(/^\uFEFF/, '')),
  boxes: JSON.parse(fs.readFileSync('place_boxes.json', 'utf8').replace(/^\uFEFF/, '')),
  images: JSON.parse(fs.readFileSync('location-images.json', 'utf8').replace(/^\uFEFF/, '')).concat([
    {name: "Trapper's Homestead", path: 'place-images/trappers-homestead.jpg', source: 'https://hinterlandforums.com/forums/topic/5854-hole-outside-trappers-homestead/', generic: false},
    {name: 'Blackrock Prison', path: 'place-images/blackrock-prison.jpg', source: 'https://www.thelongdark.com/news/dev-diary-march-2021/', generic: false}
  ], fs.existsSync('downloaded-place-images.json') ? JSON.parse(fs.readFileSync('downloaded-place-images.json', 'utf8').replace(/^\uFEFF/, '')) : [])
};
// The Wiki's Radio Control Hut photo shows the Bleak Inlet location.
data.images.find(image => image.name === 'Radio Control Hut').region = 'bleak_inlet';
const iceCaveMap = data.images.find(image => image.name === 'Ice Cave');
if (iceCaveMap) iceCaveMap.kind = 'map';
fs.writeFileSync('data.js', `window.ATLAS_DATA = ${JSON.stringify(data)};\n`);
const withoutSpecificPhoto = data.places.filter(place => !data.images.some(image =>
  image.name === place.name && (!image.region || image.region === place.region) && !image.generic && image.kind !== 'map'
));
fs.writeFileSync('missing-location-photos.json', JSON.stringify(withoutSpecificPhoto, null, 2) + '\n');
console.log(`Built offline data: ${data.regions.length} views, ${data.places.length} places, ${data.images.length} images; ${withoutSpecificPhoto.length} places without a specific photo.`);
