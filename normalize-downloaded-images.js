const fs = require('node:fs');
const raw = JSON.parse(fs.readFileSync('downloaded-place-images.json', 'utf8').replace(/^\uFEFF/, ''));
const flat = raw.flatMap(entry => Array.isArray(entry.value) ? entry.value : entry).map(entry => {
  if (entry?.name === "RÃ¼diger's Machine") {
    entry.name = "Rüdiger's Machine";
    entry.source = 'https://thelongdark.fandom.com/wiki/' + encodeURIComponent(entry.name);
  }
  return entry;
});
const unique = [...new Map(flat.filter(entry => entry?.name && entry?.path).map(entry => [entry.name, entry])).values()];
fs.writeFileSync('downloaded-place-images.json', JSON.stringify(unique, null, 2) + '\n');
console.log(`Normalized ${unique.length} downloaded image records.`);
