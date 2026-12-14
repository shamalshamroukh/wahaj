import {
  validateGoldWealthFile,
  type GoldWealthFormValues,
} from "./gold-wealth";
import {
  getSupabase,
  type GoldWealthItemRow,
} from "./supabase";

export const GOLD_WEALTH_PHOTO_BUCKET = "wahaj-gold-wealth-photos";
export const GOLD_WEALTH_RECEIPT_BUCKET = "wahaj-gold-wealth-receipts";
const SIGNED_URL_TTL_SECONDS = 60 * 60;

export interface GoldWealthItemView extends GoldWealthItemRow {
  photoUrl: string | null;
  receiptUrl: string | null;
  fileAccessIssue: boolean;
}

export interface GoldWealthAttachments {
  photoFile: File | null;
  receiptFile: File | null;
  removePhoto: boolean;
  removeReceipt: boolean;
}

export interface GoldWealthMutationResult {
  item: GoldWealthItemView;
  cleanupWarning: boolean;
}

type StoredFile = {
  bucket: typeof GOLD_WEALTH_PHOTO_BUCKET | typeof GOLD_WEALTH_RECEIPT_BUCKET;
  path: string;
};

const MIME_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function toItemPayload(values: GoldWealthFormValues) {
  return {
    name: values.name.trim(),
    category: values.category,
    net_weight_grams: Number(values.netWeightGrams),
    karat: Number(values.karat) as GoldWealthItemRow["karat"],
    purchase_price_kwd: Number(values.purchasePriceKwd),
    purchase_date: values.purchaseDate,
    shop_name: values.shopName.trim() || null,
    notes: values.notes.trim() || null,
  };
}

function assertValidFile(file: File, kind: "photo" | "receipt") {
  const error = validateGoldWealthFile(file, kind, {
    fileTypeError: "Unsupported file type.",
    fileSizeError: "File exceeds the allowed size.",
    fileEmptyError: "File is empty.",
  });
  if (error) throw new Error(error);
}

function createFilePath(userId: string, itemId: string, file: File) {
  const extension = MIME_EXTENSION[file.type];
  if (!extension) throw new Error("Unsupported file type.");
  return `${userId}/${itemId}/${crypto.randomUUID()}.${extension}`;
}

async function uploadFile(
  userId: string,
  itemId: string,
  file: File,
  kind: "photo" | "receipt",
): Promise<StoredFile> {
  assertValidFile(file, kind);
  const bucket = kind === "photo" ? GOLD_WEALTH_PHOTO_BUCKET : GOLD_WEALTH_RECEIPT_BUCKET;
  const path = createFilePath(userId, itemId, file);
  const { error } = await getSupabase().storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return { bucket, path };
}

async function removeFiles(files: StoredFile[]) {
  if (files.length === 0) return true;
  const results = await Promise.all(
    files.map(async ({ bucket, path }) => {
      try {
        const { error } = await getSupabase().storage.from(bucket).remove([path]);
        return !error;
      } catch {
        return false;
      }
    }),
  );
  return results.every(Boolean);
}

async function signFile(bucket: StoredFile["bucket"], path: string | null) {
  if (!path) return null;
  try {
    const { data, error } = await getSupabase()
      .storage
      .from(bucket)
      .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
    return error ? null : data.signedUrl;
  } catch {
    return null;
  }
}

async function toView(item: GoldWealthItemRow): Promise<GoldWealthItemView> {
  const [photoUrl, receiptUrl] = await Promise.all([
    signFile(GOLD_WEALTH_PHOTO_BUCKET, item.photo_path),
    signFile(GOLD_WEALTH_RECEIPT_BUCKET, item.receipt_path),
  ]);
  return {
    ...item,
    photoUrl,
    receiptUrl,
    fileAccessIssue: Boolean((item.photo_path && !photoUrl) || (item.receipt_path && !receiptUrl)),
  };
}

async function updateFilePaths(
  userId: string,
  itemId: string,
  photoPath: string | null,
  receiptPath: string | null,
) {
  const { data, error } = await getSupabase()
    .from("gold_wealth_items")
    .update({ photo_path: photoPath, receipt_path: receiptPath })
    .eq("id", itemId)
    .eq("user_id", userId)
    .select("*")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Portfolio item was not found or access was denied.");
  return data;
}

export async function listGoldWealthItems(userId: string): Promise<GoldWealthItemView[]> {
  const { data, error } = await getSupabase()
    .from("gold_wealth_items")
    .select("*")
    .eq("user_id", userId)
    .order("purchase_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return Promise.all(data.map(toView));
}

export async function createGoldWealthItem(
  userId: string,
  values: GoldWealthFormValues,
  attachments: Pick<GoldWealthAttachments, "photoFile" | "receiptFile">,
): Promise<GoldWealthMutationResult> {
  const { data: created, error } = await getSupabase()
    .from("gold_wealth_items")
    .insert({ ...toItemPayload(values), user_id: userId })
    .select("*")
    .single();
  if (error) throw error;

  const uploaded: StoredFile[] = [];
  try {
    const photo = attachments.photoFile
      ? await uploadFile(userId, created.id, attachments.photoFile, "photo")
      : null;
    if (photo) uploaded.push(photo);
    const receipt = attachments.receiptFile
      ? await uploadFile(userId, created.id, attachments.receiptFile, "receipt")
      : null;
    if (receipt) uploaded.push(receipt);

    const saved = await updateFilePaths(userId, created.id, photo?.path ?? null, receipt?.path ?? null);
    return { item: await toView(saved), cleanupWarning: false };
  } catch (error) {
    const filesRemoved = await removeFiles(uploaded);
    let rowRemoved = false;
    try {
      const { error: deleteError } = await getSupabase()
        .from("gold_wealth_items")
        .delete()
        .eq("id", created.id)
        .eq("user_id", userId);
      rowRemoved = !deleteError;
    } catch {
      rowRemoved = false;
    }
    if (!filesRemoved || !rowRemoved) {
      throw new Error("The item could not be fully rolled back after an attachment upload failed.");
    }
    throw error;
  }
}

export async function updateGoldWealthItem(
  userId: string,
  existing: GoldWealthItemRow,
  values: GoldWealthFormValues,
  attachments: GoldWealthAttachments,
): Promise<GoldWealthMutationResult> {
  const uploaded: StoredFile[] = [];
  try {
    const newPhoto = attachments.photoFile
      ? await uploadFile(userId, existing.id, attachments.photoFile, "photo")
      : null;
    if (newPhoto) uploaded.push(newPhoto);
    const newReceipt = attachments.receiptFile
      ? await uploadFile(userId, existing.id, attachments.receiptFile, "receipt")
      : null;
    if (newReceipt) uploaded.push(newReceipt);

    const nextPhotoPath = newPhoto?.path ?? (attachments.removePhoto ? null : existing.photo_path);
    const nextReceiptPath = newReceipt?.path ?? (attachments.removeReceipt ? null : existing.receipt_path);
    const { data, error } = await getSupabase()
      .from("gold_wealth_items")
      .update({ ...toItemPayload(values), photo_path: nextPhotoPath, receipt_path: nextReceiptPath })
      .eq("id", existing.id)
      .eq("user_id", userId)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Portfolio item was not found or access was denied.");

    const oldFiles: StoredFile[] = [];
    if ((newPhoto || attachments.removePhoto) && existing.photo_path) {
      oldFiles.push({ bucket: GOLD_WEALTH_PHOTO_BUCKET, path: existing.photo_path });
    }
    if ((newReceipt || attachments.removeReceipt) && existing.receipt_path) {
      oldFiles.push({ bucket: GOLD_WEALTH_RECEIPT_BUCKET, path: existing.receipt_path });
    }

    return {
      item: await toView(data),
      cleanupWarning: !(await removeFiles(oldFiles)),
    };
  } catch (error) {
    const filesRemoved = await removeFiles(uploaded);
    if (!filesRemoved) {
      throw new Error("The item was not updated, and a replacement file could not be cleaned up.");
    }
    throw error;
  }
}

export async function deleteGoldWealthItem(
  userId: string,
  item: GoldWealthItemRow,
): Promise<{ cleanupWarning: boolean }> {
  const { data, error } = await getSupabase()
    .from("gold_wealth_items")
    .delete()
    .eq("id", item.id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Portfolio item was not found or access was denied.");

  const files: StoredFile[] = [];
  if (item.photo_path) files.push({ bucket: GOLD_WEALTH_PHOTO_BUCKET, path: item.photo_path });
  if (item.receipt_path) files.push({ bucket: GOLD_WEALTH_RECEIPT_BUCKET, path: item.receipt_path });
  return { cleanupWarning: !(await removeFiles(files)) };
}
