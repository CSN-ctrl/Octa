import type { SupabaseClient } from "@supabase/supabase-js";

export async function fetchCurrentActivationTermsVersion(
  admin: SupabaseClient,
): Promise<string | null> {
  const { data, error } = await admin.rpc("current_activation_terms_version");
  if (error || typeof data !== "string") return null;
  return data;
}

export async function fetchCurrentSaleTermsVersion(admin: SupabaseClient): Promise<string | null> {
  const { data, error } = await admin.rpc("current_sale_terms_version");
  if (error || typeof data !== "string") return null;
  return data;
}