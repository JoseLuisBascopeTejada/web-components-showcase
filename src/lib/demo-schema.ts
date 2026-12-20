import { z } from 'astro/zod';

import { DEMO_CATEGORIES } from './demo-contract';

export const DEMO_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const COST_LEVELS = ['bajo', 'medio', 'alto'] as const;

export type DemoCost = (typeof COST_LEVELS)[number];

const POSTER_EXTENSIONS = ['.svg', '.webp', '.avif', '.png', '.jpg', '.jpeg'] as const;
const VIDEO_EXTENSIONS = ['.webm', '.mp4'] as const;
const PROMPT_EXTENSIONS = ['.txt'] as const;

export const demoMetaSchema = z
  .strictObject({
    id: z
      .string()
      .regex(DEMO_ID_PATTERN, 'debe seguir el formato kebab-case (a-z, 0-9 y guiones)'),
    title: z.string().min(1, 'no puede estar vacío'),
    category: z.enum(DEMO_CATEGORIES),
    tech: z
      .array(z.string().min(1, 'no puede estar vacío'))
      .min(1, 'debe contener al menos un elemento'),
    cost: z.enum(COST_LEVELS),
    costNote: z.string().min(1, 'no puede estar vacío'),
    lightAlternative: z
      .string()
      .regex(DEMO_ID_PATTERN, 'debe seguir el formato kebab-case (a-z, 0-9 y guiones)')
      .nullable()
      .optional(),
    requiresJs: z.boolean(),
    heavy: z.boolean(),
    canvas: z.boolean().default(false),
    preview: z.strictObject({
      poster: z.string().min(1, 'no puede estar vacío'),
      video: z.string().min(1, 'no puede estar vacío').optional(),
    }),
    prompt: z.string().min(1, 'no puede estar vacío').default('prompt.txt'),
    tags: z.array(z.string()),
  })
  .superRefine((meta, ctx) => {
    if (meta.canvas && !meta.heavy) {
      ctx.addIssue({
        code: 'custom',
        path: ['canvas'],
        message: 'requiere heavy: true cuando es true',
      });
    }
  });

export type DemoMeta = z.infer<typeof demoMetaSchema>;

export interface DemoValidationError {
  /** Ruta del campo dentro de meta.json (p. ej. "preview.poster"); vacía si es general. */
  path: string;
  message: string;
}

export interface DemoCrossValidationContext {
  /** Nombre de la carpeta de categoría de la demo. */
  folderCategory: string;
  /** Nombre de la carpeta de la demo (debe coincidir con meta.id). */
  folderId: string;
  /** Ids de todas las demos presentes en el registro. */
  knownIds: ReadonlySet<string>;
  /** Nombres relativos de los archivos presentes en la carpeta de la demo. */
  files: ReadonlySet<string>;
}

function isSimpleRelativePath(value: string): boolean {
  if (value.length === 0) return false;
  if (value.startsWith('/') || value.includes('\\') || value.includes(':')) return false;
  return value
    .split('/')
    .every((segment) => segment.length > 0 && segment !== '.' && segment !== '..');
}

function hasAllowedExtension(value: string, extensions: readonly string[]): boolean {
  return extensions.some((extension) => value.toLowerCase().endsWith(extension));
}

/**
 * Validación cruzada pura de una entrada ya validada por Zod contra el
 * conjunto de ids y archivos disponibles. Acumula todos los errores; no lanza
 * en el primer fallo.
 */
export function validateDemoCross(
  meta: DemoMeta,
  context: DemoCrossValidationContext,
): DemoValidationError[] {
  const errors: DemoValidationError[] = [];
  const add = (path: string, message: string): void => {
    errors.push({ path, message });
  };

  if (meta.id !== context.folderId) {
    add('id', `"${meta.id}" no coincide con la carpeta "${context.folderId}"`);
  }

  if (meta.category !== context.folderCategory) {
    add(
      'category',
      `"${meta.category}" no coincide con la carpeta de categoría "${context.folderCategory}"`,
    );
  }

  const hasDemoJs = context.files.has('demo.js');

  if (meta.requiresJs && !hasDemoJs) {
    add('requiresJs', 'es true pero falta demo.js en la carpeta de la demo');
  }
  if (!meta.requiresJs && hasDemoJs) {
    add('requiresJs', 'es false pero existe demo.js en la carpeta de la demo');
  }

  if (meta.heavy && !meta.requiresJs) {
    add('heavy', 'requiere requiresJs: true cuando es true');
  }

  if (meta.canvas && !meta.heavy) {
    add('canvas', 'requiere heavy: true cuando es true');
  }

  if (meta.lightAlternative !== undefined && meta.lightAlternative !== null) {
    if (meta.lightAlternative === meta.id) {
      add('lightAlternative', `no puede ser el propio id ("${meta.lightAlternative}")`);
    } else if (!context.knownIds.has(meta.lightAlternative)) {
      add('lightAlternative', `"${meta.lightAlternative}" no existe`);
    }
  }

  for (const requiredFile of ['demo.html', 'demo.css']) {
    if (!context.files.has(requiredFile)) {
      add(requiredFile, 'falta el archivo obligatorio en la carpeta de la demo');
    }
  }

  if (!isSimpleRelativePath(meta.prompt)) {
    add('prompt', `debe ser una ruta relativa simple dentro de la carpeta de la demo ("${meta.prompt}")`);
  } else if (!hasAllowedExtension(meta.prompt, PROMPT_EXTENSIONS)) {
    add('prompt', `debe ser un archivo .txt ("${meta.prompt}")`);
  } else if (!context.files.has(meta.prompt)) {
    add('prompt', `falta el archivo referenciado ("${meta.prompt}")`);
  }

  if (!isSimpleRelativePath(meta.preview.poster)) {
    add(
      'preview.poster',
      `debe ser una ruta relativa simple dentro de la carpeta de la demo ("${meta.preview.poster}")`,
    );
  } else if (!hasAllowedExtension(meta.preview.poster, POSTER_EXTENSIONS)) {
    add(
      'preview.poster',
      `debe usar una extensión de imagen permitida (${POSTER_EXTENSIONS.join(', ')}) ("${meta.preview.poster}")`,
    );
  } else if (!context.files.has(meta.preview.poster)) {
    add('preview.poster', `falta el archivo referenciado ("${meta.preview.poster}")`);
  }

  const video = meta.preview.video;
  if (video !== undefined) {
    if (!isSimpleRelativePath(video)) {
      add(
        'preview.video',
        `debe ser una ruta relativa simple dentro de la carpeta de la demo ("${video}")`,
      );
    } else if (!hasAllowedExtension(video, VIDEO_EXTENSIONS)) {
      add(
        'preview.video',
        `debe usar una extensión de vídeo permitida (${VIDEO_EXTENSIONS.join(', ')}) ("${video}")`,
      );
    } else if (!context.files.has(video)) {
      add('preview.video', `falta el archivo referenciado ("${video}")`);
    }
  }

  return errors;
}
