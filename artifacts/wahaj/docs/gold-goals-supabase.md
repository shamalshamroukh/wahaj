# Gold Goals Supabase setup

Gold Goals stores private plan inputs and contribution records in Supabase. The migration enables row-level security on both tables. Every row receives its owner from `auth.uid()`, and the composite contribution foreign key prevents attaching a contribution to another user's goal.

## Apply the migration

1. Open the Supabase project used by WAHAJ.
2. Open **SQL Editor** and create a new query.
3. Paste the complete contents of [`supabase/migrations/20261214_gold_goals.sql`](../supabase/migrations/20261214_gold_goals.sql).
4. Run the query.
5. In **Table Editor**, confirm that `gold_goals` and `gold_goal_contributions` exist and that row-level security is enabled on both.
6. In **Authentication → Policies** (or the table's policy view), confirm that each table has the `*_own_access` policy for the `authenticated` role.

Do not disable row-level security or grant these tables to the `anon` role. The app uses the existing Supabase session and publishable key; it does not need a service-role key.

You can also verify the table flags and policies in the SQL Editor:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('gold_goals', 'gold_goal_contributions');

select tablename, policyname, roles, cmd
from pg_policies
where schemaname = 'public'
  and tablename in ('gold_goals', 'gold_goal_contributions');
```

## Verify in WAHAJ

After applying the migration, sign in to WAHAJ and open **Gold Goals** from the home page or dashboard. Create a goal, record a contribution, reload the page, then edit and delete the goal. Sign in with a different account and confirm the first account's goals do not appear. The app does not hold, receive, or transfer money; it only records the user's own savings entries.
