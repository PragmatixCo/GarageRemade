import { cp, mkdir } from 'node:fs/promises';

const publicDirectory = new URL('../public/', import.meta.url);
await mkdir(publicDirectory, { recursive: true });
await cp(new URL('../design-system/', import.meta.url), new URL('design-system/', publicDirectory), {
  recursive: true,
});
