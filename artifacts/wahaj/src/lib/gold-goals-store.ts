import type { GoldGoalFormValues } from "./gold-goals";
import { getSupabase, type GoldGoalContributionRow, type GoldGoalRow } from "./supabase";

function toGoalPayload(values: GoldGoalFormValues) {
  return {
    monthly_income_kwd: Number(values.monthlyIncomeKwd),
    monthly_obligations_kwd: Number(values.monthlyObligationsKwd),
    target_weight_grams: Number(values.targetWeightGrams),
    target_karat: Number(values.targetKarat) as GoldGoalRow["target_karat"],
    duration_months: Number(values.durationMonths),
  };
}

export async function listGoldGoals(userId: string): Promise<GoldGoalRow[]> {
  const { data, error } = await getSupabase()
    .from("gold_goals")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function listGoldGoalContributions(
  userId: string,
  goalIds: string[],
): Promise<GoldGoalContributionRow[]> {
  if (goalIds.length === 0) return [];
  const { data, error } = await getSupabase()
    .from("gold_goal_contributions")
    .select("*")
    .eq("user_id", userId)
    .in("goal_id", goalIds)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function createGoldGoal(values: GoldGoalFormValues): Promise<GoldGoalRow> {
  const { data, error } = await getSupabase()
    .from("gold_goals")
    .insert(toGoalPayload(values))
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function updateGoldGoal(
  id: string,
  values: GoldGoalFormValues,
): Promise<GoldGoalRow> {
  const { data, error } = await getSupabase()
    .from("gold_goals")
    .update(toGoalPayload(values))
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Gold goal was not found or access was denied.");
  return data;
}

export async function deleteGoldGoal(id: string): Promise<void> {
  const { data, error } = await getSupabase()
    .from("gold_goals")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Gold goal was not found or access was denied.");
}

export async function addGoldGoalContribution(
  goalId: string,
  amountKwd: number,
): Promise<GoldGoalContributionRow> {
  const { data, error } = await getSupabase()
    .from("gold_goal_contributions")
    .insert({ goal_id: goalId, amount_kwd: amountKwd })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}
