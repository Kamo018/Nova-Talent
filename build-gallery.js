// Runs automatically on Netlify every time the site is deployed.
// It looks inside every folder under /images and writes gallery.json,
// so the website can show all the photos in a model's folder
// without you typing each file name into index.html.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, 'images');
const isImage = /\.(jpe?g|png|webp|gif|avif)$/i;
const gallery = {};

if (fs.existsSync(root)) {
  fs.readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .forEach(folder => {
      const files = fs.readdirSync(path.join(root, folder.name))
        .filter(file => isImage.test(file))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      if (files.length) {
        gallery[folder.name.toLowerCase()] = files.map(file => encodeURI(`images/${kamohelo}/${file}`));
      }
    });
}

fs.writeFileSync(path.join(__dirname, 'gallery.json'), JSON.stringify(gallery, null, 2));
console.log('gallery.json written for folders:', Object.keys(gallery).join(', ') || '(none found)');
