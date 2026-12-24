import { decode } from 'base64-arraybuffer';
import type { ImagePickerAsset } from 'expo-image-picker';
import { getSupabaseClient } from './supabase';

export type CatalogItem = {
  id: string;
  name: string;
  detail?: string;
  image?: string;
};

export type Catalog = {
  beans: CatalogItem[];
  grinders: CatalogItem[];
  machines: CatalogItem[];
};

export type CatalogKind = keyof Catalog;

export type CatalogItemDraft = {
  name: string;
  detail: string;
  image: ImagePickerAsset | null;
};

type CatalogRow = {
  id: string;
  name: string;
  detail: string | null;
  image: string | null;
};

const imageBuckets = {
  beans: { table: 'Beans', bucket: 'beanimages', folder: 'beans' },
  grinders: { table: 'Grinders', bucket: 'grinderimages', folder: 'grinders' },
  machines: { table: 'Machines', bucket: 'machineimages', folder: 'machines' },
} as const;

function storagePath(image: string, bucket: string, folder: string): string {
  let path = image.trim().replace(/^\/+/, '');

  if (bucket && (path === bucket || path.startsWith(`${bucket}/`))) {
    path = path.slice(bucket.length).replace(/^\/+/, '');
  }

  if (!folder || path === folder || path.startsWith(`${folder}/`)) {
    return path;
  }

  return `${folder}/${path}`;
}

async function normalize(
  rows: CatalogRow[] | null,
  bucket: string,
  folder: string,
): Promise<CatalogItem[]> {
  const items = rows ?? [];
  const paths = [...new Set(items
    .map((item) => item.image)
    .filter((image): image is string => !!image && !/^https?:\/\//i.test(image))
    .map((image) => storagePath(image, bucket, folder)))];
  const client = getSupabaseClient();
  const signedUrls = new Map<string, string>();

  if (paths.length > 0) {
    const { data, error } = await client.storage.from(bucket).createSignedUrls(paths, 604800);
    if (error) {
      console.warn(`Could not create signed URLs for ${bucket}; falling back to public URLs.`, error);
    } else {
      for (const item of data) {
        if (item.path && item.signedUrl) {
          signedUrls.set(item.path, item.signedUrl);
        } else if (item.error) {
          console.warn(`Could not sign ${bucket}/${item.path ?? 'unknown image'}.`, item.error);
        }
      }
    }
  }

  return items.map((item) => {
    const imagePath = item.image && !/^https?:\/\//i.test(item.image)
      ? storagePath(item.image, bucket, folder)
      : undefined;
    const image = item.image && /^https?:\/\//i.test(item.image)
      ? item.image
      : imagePath
        ? signedUrls.get(imagePath) ?? client.storage.from(bucket).getPublicUrl(imagePath).data.publicUrl
        : undefined;

    return {
      id: item.id,
      name: item.name,
      detail: item.detail ?? undefined,
      image,
    };
  });
}

export async function getCatalog(): Promise<Catalog> {
  const client = getSupabaseClient();
  const [beansResult, grindersResult, machinesResult] = await Promise.all([
    client.from(imageBuckets.beans.table).select('id, name, detail, image').order('name'),
    client.from(imageBuckets.grinders.table).select('id, name, detail, image').order('name'),
    client.from(imageBuckets.machines.table).select('id, name, detail, image').order('name'),
  ]);

  if (beansResult.error) throw beansResult.error;
  if (grindersResult.error) throw grindersResult.error;
  if (machinesResult.error) throw machinesResult.error;

  const [beans, grinders, machines] = await Promise.all([
    normalize(beansResult.data, imageBuckets.beans.bucket, imageBuckets.beans.folder),
    normalize(grindersResult.data, imageBuckets.grinders.bucket, imageBuckets.grinders.folder),
    normalize(machinesResult.data, imageBuckets.machines.bucket, imageBuckets.machines.folder),
  ]);

  return { beans, grinders, machines };
}

export async function createCatalogItem(
  kind: CatalogKind,
  draft: CatalogItemDraft,
  userId: string,
): Promise<CatalogItem> {
  const name = draft.name.trim();
  if (!name) throw new Error('Enter a name for this catalog item.');
  if (!userId) throw new Error('Sign in before adding to the catalog.');

  const client = getSupabaseClient();
  const { table, bucket, folder } = imageBuckets[kind];
  let imagePath: string | null = null;

  if (draft.image) {
    if (!draft.image.base64) throw new Error('The selected image could not be read. Choose another image.');
    imagePath = `${folder}/${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(imagePath, decode(draft.image.base64), {
        cacheControl: '3600',
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (uploadError) throw uploadError;
  }

  const { data, error } = await client
    .from(table)
    .insert({
      name,
      detail: draft.detail.trim() || null,
      image: imagePath,
    })
    .select('id, name, detail, image')
    .single();

  if (error) {
    if (imagePath) {
      const { error: cleanupError } = await client.storage.from(bucket).remove([imagePath]);
      if (cleanupError) {
        throw new Error(`${error.message} The uploaded image could not be removed: ${cleanupError.message}`);
      }
    }
    throw error;
  }

  return {
    id: String(data.id),
    name: data.name,
    detail: data.detail ?? undefined,
    image: draft.image?.uri,
  };
}
