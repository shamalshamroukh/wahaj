import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { NumericStepper } from "@/components/ui/numeric-stepper";
import { dict, useI18n } from "@/lib/i18n";
import {
  createGoldWealthFormSchema,
  validateGoldWealthFile,
  type GoldWealthFormValues,
} from "@/lib/gold-wealth";
import type { GoldWealthAttachments, GoldWealthItemView } from "@/lib/gold-wealth-store";
import { safeZodResolver } from "@/lib/safe-zod-resolver";

type Copy = { [Key in keyof typeof dict.ar.goldWealth]: string };
type FileErrorKey = "fileTypeError" | "fileSizeError" | "fileEmptyError";

const EMPTY_VALUES: GoldWealthFormValues = {
  name: "",
  category: "bar",
  netWeightGrams: "",
  karat: "24",
  purchasePriceKwd: "",
  purchaseDate: "",
  shopName: "",
  notes: "",
};

function amountClassName() {
  return "font-mono tabular-nums";
}

export function PortfolioItemForm({
  open,
  copy,
  item,
  mutating,
  onClose,
  onSave,
}: {
  open: boolean;
  copy: Copy;
  item: GoldWealthItemView | null;
  mutating: boolean;
  onClose: () => void;
  onSave: (values: GoldWealthFormValues, attachments: GoldWealthAttachments) => Promise<void>;
}) {
  const { t } = useI18n();
  const schema = useMemo(
    () => createGoldWealthFormSchema(copy),
    [copy],
  );
  const resolver = useMemo(() => safeZodResolver(schema), [schema]);
  const form = useForm<z.infer<typeof schema>>({
    resolver,
    mode: "onBlur",
    defaultValues: EMPTY_VALUES,
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [photoErrorKey, setPhotoErrorKey] = useState<FileErrorKey | null>(null);
  const [receiptErrorKey, setReceiptErrorKey] = useState<FileErrorKey | null>(null);

  useEffect(() => {
    if (!open) return;
    form.reset(item ? {
      name: item.name,
      category: item.category,
      netWeightGrams: String(item.net_weight_grams),
      karat: String(item.karat) as GoldWealthFormValues["karat"],
      purchasePriceKwd: String(item.purchase_price_kwd),
      purchaseDate: item.purchase_date,
      shopName: item.shop_name ?? "",
      notes: item.notes ?? "",
    } : EMPTY_VALUES);
    setPhotoFile(null);
    setReceiptFile(null);
    setRemovePhoto(false);
    setRemoveReceipt(false);
    setPhotoErrorKey(null);
    setReceiptErrorKey(null);
  }, [open, item?.id, form]);

  const fileValidationMessages = {
    fileTypeError: "fileTypeError",
    fileSizeError: "fileSizeError",
    fileEmptyError: "fileEmptyError",
  } as const;

  function readFile(
    event: ChangeEvent<HTMLInputElement>,
    kind: "photo" | "receipt",
  ) {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    const errorKey = validateGoldWealthFile(file, kind, fileValidationMessages);
    if (kind === "photo") {
      setPhotoErrorKey(errorKey as FileErrorKey | null);
      if (errorKey) {
        setPhotoFile(null);
        event.target.value = "";
      } else {
        setPhotoFile(file);
        setRemovePhoto(false);
      }
    } else {
      setReceiptErrorKey(errorKey as FileErrorKey | null);
      if (errorKey) {
        setReceiptFile(null);
        event.target.value = "";
      } else {
        setReceiptFile(file);
        setRemoveReceipt(false);
      }
    }
  }

  async function submit(values: GoldWealthFormValues) {
    await onSave(values, { photoFile, receiptFile, removePhoto, removeReceipt });
  }

  if (!open) return null;

  return (
    <section className="rounded-2xl border border-[#D9B971]/40 border-t-2 border-t-[#D9B971] bg-[#FCFBF7] p-5 shadow-[0_18px_45px_-40px_rgba(17,36,31,0.55)] sm:p-6" aria-labelledby="gold-wealth-form-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="gold-wealth-form-title" className="font-display text-2xl text-[#11241F]">
            {item ? copy.editItem : copy.addItem}
          </h2>
          <p className="mt-1 text-sm text-[#222222]/65">{copy.weightExclusion}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={mutating}
          className="rounded-full border border-[#11241F]/15 px-4 py-2 text-sm font-medium text-[#11241F] hover:border-[#D9B971] disabled:opacity-50"
          data-testid="button-close-gold-wealth-form"
        >
          {copy.cancel}
        </button>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="mt-5 space-y-5" noValidate data-testid="form-gold-wealth-item">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="sm:col-span-2 lg:col-span-1">
                  <FormLabel className="text-[#11241F]">{copy.name}</FormLabel>
                  <FormControl>
                    <Input {...field} maxLength={120} placeholder={copy.namePlaceholder} disabled={mutating} data-testid="input-wealth-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#11241F]">{copy.category}</FormLabel>
                  <FormControl>
                    <select
                      {...field}
                      disabled={mutating}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[#D9B971] disabled:cursor-not-allowed disabled:opacity-50"
                      data-testid="select-wealth-category"
                    >
                      <option value="bar">{copy.categoryBar}</option>
                      <option value="coin">{copy.categoryCoin}</option>
                      <option value="necklace">{copy.categoryNecklace}</option>
                      <option value="bracelet">{copy.categoryBracelet}</option>
                      <option value="ring">{copy.categoryRing}</option>
                      <option value="earrings">{copy.categoryEarrings}</option>
                      <option value="other">{copy.categoryOther}</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="netWeightGrams"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#11241F]">{copy.netWeight} ({copy.gram})</FormLabel>
                  <FormControl>
                    <NumericStepper
                      ref={field.ref}
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      step={1}
                      min={0}
                      max={999_999_999.999}
                      maxDecimals={3}
                      inputMode="decimal"
                      placeholder="0.000"
                      unit={copy.gram}
                      fieldLabel={copy.netWeight}
                      disabled={mutating}
                      data-testid="input-wealth-weight"
                      decrementTestId="button-wealth-weight-decrease"
                      incrementTestId="button-wealth-weight-increase"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="karat"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#11241F]">{copy.karat}</FormLabel>
                  <FormControl>
                    <select
                      {...field}
                      disabled={mutating}
                      className="flex h-[52px] w-full rounded-xl border border-[#11241F]/15 bg-[#F7F4ED] px-3 py-2 text-sm text-[#222222] shadow-sm outline-none focus-visible:border-[#B8964A] focus-visible:ring-2 focus-visible:ring-[#D9B971]/25 disabled:cursor-not-allowed disabled:opacity-50"
                      data-testid="select-wealth-karat"
                    >
                      <option value="24">24K</option>
                      <option value="22">22K</option>
                      <option value="21">21K</option>
                      <option value="18">18K</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="purchasePriceKwd"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#11241F]">{copy.purchasePrice}</FormLabel>
                  <FormControl>
                    <NumericStepper
                      ref={field.ref}
                      name={field.name}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      step={1}
                      min={0}
                      max={999_999_999.999}
                      maxDecimals={3}
                      inputMode="decimal"
                      placeholder="0.000"
                      unit={t.goldBalance.currency}
                      fieldLabel={copy.purchasePrice}
                      disabled={mutating}
                      data-testid="input-wealth-purchase-price"
                      decrementTestId="button-wealth-purchase-price-decrease"
                      incrementTestId="button-wealth-purchase-price-increase"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="purchaseDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#11241F]">{copy.purchaseDate}</FormLabel>
                  <FormControl>
                    <Input {...field} type="date" disabled={mutating} data-testid="input-wealth-purchase-date" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="shopName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-[#11241F]">{copy.shopName}</FormLabel>
                  <FormControl>
                    <Input {...field} maxLength={120} disabled={mutating} data-testid="input-wealth-shop" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem className="sm:col-span-2 lg:col-span-3">
                  <FormLabel className="text-[#11241F]">{copy.notes}</FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      maxLength={2000}
                      rows={3}
                      disabled={mutating}
                      className="flex w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[#D9B971] disabled:cursor-not-allowed disabled:opacity-50"
                      data-testid="input-wealth-notes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#11241F]/10 bg-white p-4">
              <label htmlFor="gold-wealth-photo" className="block text-sm font-semibold text-[#11241F]">{copy.photo}</label>
              <p className="mt-1 text-xs text-[#222222]/60">{copy.photoFileHelp}</p>
              <p className="mt-2 text-xs font-medium text-[#765A20]">{item?.photo_path ? copy.replacePhoto : copy.chooseFile}</p>
              {item?.photo_path && (
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  {item.photoUrl ? (
                    <a href={item.photoUrl} target="_blank" rel="noreferrer" className="font-medium text-[#765A20] underline underline-offset-4">{copy.photoAttached}</a>
                  ) : (
                    <span className="text-[#222222]/60">{copy.photoAttached}</span>
                  )}
                  <label className="inline-flex items-center gap-2 text-[#222222]/75">
                    <input
                      type="checkbox"
                      checked={removePhoto}
                      onChange={(event) => setRemovePhoto(event.target.checked)}
                      disabled={mutating || Boolean(photoFile)}
                      className="accent-[#11241F]"
                      data-testid="checkbox-remove-wealth-photo"
                    />
                    {copy.removePhoto}
                  </label>
                </div>
              )}
              <input
                id="gold-wealth-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => readFile(event, "photo")}
                disabled={mutating}
                className="mt-3 block w-full text-sm text-[#222222]/75 file:me-3 file:rounded-full file:border-0 file:bg-[#11241F] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#F7F4ED] hover:file:bg-[#1a352e]"
                data-testid="input-wealth-photo"
              />
              {photoFile && <p className="mt-2 break-all text-xs text-[#11241F]">{photoFile.name}</p>}
              {photoErrorKey && <p className="mt-2 text-xs font-medium text-red-800" role="alert">{copy[photoErrorKey]}</p>}
            </div>

            <div className="rounded-xl border border-[#11241F]/10 bg-white p-4">
              <label htmlFor="gold-wealth-receipt" className="block text-sm font-semibold text-[#11241F]">{copy.receipt}</label>
              <p className="mt-1 text-xs text-[#222222]/60">{copy.receiptFileHelp}</p>
              <p className="mt-2 text-xs font-medium text-[#765A20]">{item?.receipt_path ? copy.replaceReceipt : copy.chooseFile}</p>
              {item?.receipt_path && (
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  {item.receiptUrl ? (
                    <a href={item.receiptUrl} target="_blank" rel="noreferrer" className="font-medium text-[#765A20] underline underline-offset-4">{copy.receiptAttached}</a>
                  ) : (
                    <span className="text-[#222222]/60">{copy.receiptAttached}</span>
                  )}
                  <label className="inline-flex items-center gap-2 text-[#222222]/75">
                    <input
                      type="checkbox"
                      checked={removeReceipt}
                      onChange={(event) => setRemoveReceipt(event.target.checked)}
                      disabled={mutating || Boolean(receiptFile)}
                      className="accent-[#11241F]"
                      data-testid="checkbox-remove-wealth-receipt"
                    />
                    {copy.removeReceipt}
                  </label>
                </div>
              )}
              <input
                id="gold-wealth-receipt"
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={(event) => readFile(event, "receipt")}
                disabled={mutating}
                className="mt-3 block w-full text-sm text-[#222222]/75 file:me-3 file:rounded-full file:border-0 file:bg-[#11241F] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#F7F4ED] hover:file:bg-[#1a352e]"
                data-testid="input-wealth-receipt"
              />
              {receiptFile && <p className="mt-2 break-all text-xs text-[#11241F]">{receiptFile.name}</p>}
              {receiptErrorKey && <p className="mt-2 text-xs font-medium text-red-800" role="alert">{copy[receiptErrorKey]}</p>}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[#11241F]/10 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={mutating}
              className="min-h-11 rounded-full border border-[#11241F]/20 px-6 py-2.5 text-sm font-semibold text-[#11241F] transition-colors hover:border-[#D9B971] disabled:opacity-50"
            >
              {copy.cancel}
            </button>
            <button
              type="submit"
              disabled={mutating}
              className="min-h-11 rounded-full bg-[#11241F] px-6 py-2.5 text-sm font-semibold text-[#F7F4ED] transition-colors hover:bg-[#1a352e] hover:text-[#D9B971] disabled:cursor-wait disabled:opacity-55"
              data-testid="button-save-wealth-item"
            >
              {mutating ? copy.savingItem : copy.saveItem}
            </button>
          </div>
        </form>
      </Form>
    </section>
  );
}

