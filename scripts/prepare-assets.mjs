import { copyFile, mkdir, readdir, realpath, rm } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = new URL('../design-system/', import.meta.url);
const output = new URL('../public/design-system/', import.meta.url);
const assets = [
  'components.css', 'garage-viewer.js', 'preview.css', 'preview.js', 'tokens.css',
  'assets/OFL.txt', 'assets/cabinet-concept.jpg', 'assets/floor-concept.jpg', 'assets/garage-concept.jpg',
  'assets/garage-reel.mp4', 'assets/inter-bold.ttf', 'assets/inter-regular.ttf', 'assets/logo.svg',
];

await mkdir(output, { recursive: true });
const project = await realpath(new URL('../', import.meta.url));
if (relative(project, await realpath(output)) !== join('public', 'design-system')) {
  throw new Error('The generated asset directory must be inside the project.');
}
await mkdir(new URL('assets/', output), { recursive: true });

// Clear only the known copies from the old build. The source stays in the local workspace.
for (const file of ['README.md', 'index.html', 'styles.html']) {
  await rm(new URL(file, output), { force: true });
}

for (const entry of await readdir(output, { recursive: true, withFileTypes: true })) {
  const path = relative(fileURLToPath(output), join(entry.parentPath, entry.name)).replaceAll('\\', '/');
  if ((path === 'assets' && entry.isDirectory()) || (assets.includes(path) && entry.isFile())) continue;
  throw new Error(`Unexpected file in the generated design assets: ${path}`);
}

await Promise.all(assets.map((file) => copyFile(new URL(file, source), new URL(file, output))));
