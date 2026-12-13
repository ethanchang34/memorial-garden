import { thumbKeyFor, type Rpc } from '../../media';

const KEY = /^(photos\/[0-9a-f-]{36}\.jpg|memos\/[0-9a-f-]{36}\.(webm|m4a))$/;

export async function emptyTrash(bucket: R2Bucket, rpc: Rpc): Promise<void> {
  const response = await rpc('take_media_trash', { max_items: 20 });
  if (!response.ok) return;
  const rows = (await response.json()) as { storage_key: string }[];
  const keys = rows.map((row) => row.storage_key).filter((key) => KEY.test(key));
  const thumbs = keys.flatMap((key) => {
    const thumb = thumbKeyFor(key);
    return thumb ? [thumb] : [];
  });
  if (keys.length > 0) await bucket.delete([...keys, ...thumbs]);
}
