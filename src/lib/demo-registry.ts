import { DEMO_CATEGORIES, type DemoCategory } from './demo-contract';
import { demoMetaSchema, validateDemoCross, type DemoMeta } from './demo-schema';

// `?raw` permite capturar también JSON mal formado y reportarlo con la ruta del archivo.
const metaModules = import.meta.glob('/src/demos/*/*/meta.json', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

const rawFiles = import.meta.glob('/src/demos/*/*/*.{html,css,js,txt}', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

const assetUrls = import.meta.glob(
  '/src/demos/*/*/*.{svg,webp,avif,png,jpg,jpeg,webm,mp4}',
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;

// Solo se usan las claves de este glob perezoso para comprobar si existe demo.js.
const runtimeModules = import.meta.glob('/src/demos/*/*/demo.js');

export interface DemoEntry {
  id: string;
  title: string;
  category: DemoCategory;
  meta: DemoMeta;
  href: string;
  source: { html: string; css: string; js?: string; prompt: string };
  assets: { poster: string; video?: string };
}

export interface DemoRegistryIssue {
  file: string;
  message: string;
}

export class DemoRegistryError extends Error {
  readonly issues: readonly DemoRegistryIssue[];

  constructor(issues: readonly DemoRegistryIssue[]) {
    const lines = issues.map((issue) => `- ${issue.file}: ${issue.message}`);
    super(`[demo-registry] ${issues.length} error(es) en src/demos:\n${lines.join('\n')}`);
    this.name = 'DemoRegistryError';
    this.issues = issues;
  }
}

const META_KEY_PATTERN = /^\/src\/demos\/([^/]+)\/([^/]+)\/meta\.json$/;
const FILE_KEY_PATTERN = /^\/src\/demos\/([^/]+)\/([^/]+)\/(.+)$/;

interface DemoFileIndex {
  files: Set<string>;
  assets: Map<string, string>;
}

const fileIndex = new Map<string, DemoFileIndex>();

function getFileIndex(category: string, id: string): DemoFileIndex {
  const key = `${category}/${id}`;
  let index = fileIndex.get(key);
  if (!index) {
    index = { files: new Set<string>(), assets: new Map<string, string>() };
    fileIndex.set(key, index);
  }
  return index;
}

function registerFile(path: string, url?: string): void {
  const match = FILE_KEY_PATTERN.exec(path);
  if (!match) return;
  const category = match[1];
  const id = match[2];
  const relative = match[3];
  if (!category || !id || !relative) return;
  const index = getFileIndex(category, id);
  index.files.add(relative);
  if (url !== undefined) index.assets.set(relative, url);
}

for (const path of Object.keys(rawFiles)) {
  registerFile(path);
}
for (const [path, url] of Object.entries(assetUrls)) {
  registerFile(path, url);
}
for (const path of Object.keys(runtimeModules)) {
  registerFile(path);
}

const metaKeys = Object.keys(metaModules).sort();
const knownIds = new Set<string>();
for (const key of metaKeys) {
  const match = META_KEY_PATTERN.exec(key);
  if (match?.[2]) knownIds.add(match[2]);
}

const errors: DemoRegistryIssue[] = [];
const entries: DemoEntry[] = [];
const firstMetaFileById = new Map<string, string>();

for (const key of metaKeys) {
  const match = META_KEY_PATTERN.exec(key);
  if (!match) continue;

  const folderCategory = match[1];
  const folderId = match[2];
  if (!folderCategory || !folderId) continue;

  const metaFile = `src/demos/${folderCategory}/${folderId}/meta.json`;
  const basePath = `/src/demos/${folderCategory}/${folderId}`;

  const firstMetaFile = firstMetaFileById.get(folderId);
  if (firstMetaFile !== undefined) {
    errors.push({
      file: metaFile,
      message: `id "${folderId}" duplicado (ya existe en ${firstMetaFile})`,
    });
    continue;
  }
  firstMetaFileById.set(folderId, metaFile);

  let metaInput: unknown = metaModules[key];
  if (typeof metaInput === 'string') {
    try {
      metaInput = JSON.parse(metaInput);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      errors.push({ file: metaFile, message: `JSON inválido: ${reason}` });
      continue;
    }
  }

  const parsed = demoMetaSchema.safeParse(metaInput);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path.map((segment) => String(segment)).join('.');
      errors.push({
        file: metaFile,
        message: field.length > 0 ? `${field}: ${issue.message}` : issue.message,
      });
    }
    continue;
  }

  const meta = parsed.data;
  const index = fileIndex.get(`${folderCategory}/${folderId}`) ?? {
    files: new Set<string>(),
    assets: new Map<string, string>(),
  };

  const crossErrors = validateDemoCross(meta, {
    folderCategory,
    folderId,
    knownIds,
    files: index.files,
  });
  if (crossErrors.length > 0) {
    for (const issue of crossErrors) {
      errors.push({
        file: metaFile,
        message: issue.path.length > 0 ? `${issue.path}: ${issue.message}` : issue.message,
      });
    }
    continue;
  }

  const poster = index.assets.get(meta.preview.poster);
  if (poster === undefined) {
    errors.push({
      file: metaFile,
      message: `preview.poster: no se pudo resolver el asset ("${meta.preview.poster}")`,
    });
    continue;
  }

  const video = meta.preview.video !== undefined ? index.assets.get(meta.preview.video) : undefined;
  if (meta.preview.video !== undefined && video === undefined) {
    errors.push({
      file: metaFile,
      message: `preview.video: no se pudo resolver el asset ("${meta.preview.video}")`,
    });
    continue;
  }

  const js = meta.requiresJs ? rawFiles[`${basePath}/demo.js`] : undefined;
  if (meta.requiresJs && js === undefined) {
    errors.push({
      file: metaFile,
      message: 'requiresJs: no se pudo leer el contenido de demo.js',
    });
    continue;
  }

  entries.push({
    id: meta.id,
    title: meta.title,
    category: meta.category,
    meta,
    href: `/demo/${meta.id}/`,
    source: {
      html: rawFiles[`${basePath}/demo.html`]!,
      css: rawFiles[`${basePath}/demo.css`]!,
      ...(js !== undefined ? { js } : {}),
      prompt: rawFiles[`${basePath}/${meta.prompt}`]!,
    },
    assets: {
      poster,
      ...(video !== undefined ? { video } : {}),
    },
  });
}

if (errors.length > 0) {
  errors.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
  throw new DemoRegistryError(errors);
}

const categoryOrder = new Map<DemoCategory, number>(
  DEMO_CATEGORIES.map((category, index): [DemoCategory, number] => [category, index]),
);

entries.sort((a, b) => {
  const byCategory = (categoryOrder.get(a.category) ?? 0) - (categoryOrder.get(b.category) ?? 0);
  if (byCategory !== 0) return byCategory;
  const byTitle = a.title.localeCompare(b.title, 'es');
  if (byTitle !== 0) return byTitle;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
});

export const demos: readonly DemoEntry[] = entries;

export function getDemo(id: string): DemoEntry | undefined {
  return demos.find((demo) => demo.id === id);
}

export function getDemosByCategory(category: DemoCategory): readonly DemoEntry[] {
  return demos.filter((demo) => demo.category === category);
}

export function getDemoIds(): readonly string[] {
  return demos.map((demo) => demo.id);
}
