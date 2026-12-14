# Gold Wealth Supabase setup

Gold Wealth stores portfolio item details in `public.gold_wealth_items`. Item photos and receipts stay in two private Supabase Storage buckets. The database table, storage object policies, and storage paths all enforce per-user ownership. The browser uses the existing Supabase auth session and publishable key; no service-role key is required by the app.

## Apply the migration

1. Open the Supabase project used by WAHAJ.
2. Open **SQL Editor** and create a new query.
3. Paste the complete contents of [`supabase/migrations/20261214_gold_wealth.sql`](../supabase/migrations/20261214_gold_wealth.sql).
4. Run the query.
   If you already ran an earlier copy, update the Storage upload and private-file read policies so they reference the Storage object row. The migration recreates these policies safely and does not change Storage's RLS ownership setting.
5. In **Table Editor**, confirm that `gold_wealth_items` exists and row-level security is enabled.
6. In **Storage**, confirm these buckets exist and both are private:
   - `wahaj-gold-wealth-photos` — JPEG, PNG, or WebP; up to 8 MiB per file.
   - `wahaj-gold-wealth-receipts` — PDF, JPEG, PNG, or WebP; up to 15 MiB per file.
7. In **Authentication → Policies** or the policy views, confirm that the table and storage object policies for `gold_wealth_*` exist.

The app stores only a private object path in the portfolio row. It requests short-lived signed URLs when showing an item's photo or receipt. Uploads use a path shaped like `user-id/item-id/random-file-id.ext`; the Storage policies require the authenticated user to own both the path and the portfolio item. Read access is limited to files currently referenced by that user's item. Deletion is limited to objects under the same user's path.

Do not make either bucket public, disable row-level security, or grant these tables or buckets to the `anon` role.

## Verify in WAHAJ

After applying the migration, sign in and open **Gold Wealth**. Add an item with a photo and receipt, reload the page, replace each attachment, remove an attachment, edit the item, and delete it. Test with a second account and confirm the first account's portfolio records and private files are not visible. The app tracks and estimates holdings only; it does not trade gold or execute financial transactions.
