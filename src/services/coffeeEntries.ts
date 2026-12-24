import { getSupabaseClient } from '../lib/supabase';
import { CoffeeEntry, RoastLevel } from '../types';
import type { DialInForm } from '../screens/AddDialInScreen';

type CoffeeEntryRow = {
  id: string;
  user_id: string;
  bean_name: string;
  roast_level: RoastLevel;
  grinder: string;
  grind_size: string | null;
  machine: string;
  input_grams: number;
  output_grams: number;
  tasting_notes: string | null;
  ratio_label: string;
  is_shared: boolean;
  saved_from_community?: boolean;
  shared_at: string | null;
  created_at: string;
};

function mapRowToEntry(row: CoffeeEntryRow): CoffeeEntry {
  return {
    id: row.id,
    userId: row.user_id,
    bean: row.bean_name,
    roast: row.roast_level,
    grinder: row.grinder,
    machine: row.machine,
    grindSize: row.grind_size ?? '',
    input: String(row.input_grams),
    output: String(row.output_grams),
    notes: row.tasting_notes ?? '',
    shared: row.is_shared,
    savedFromCommunity: row.saved_from_community ?? false,
    date: row.created_at.slice(0, 10),
  };
}

export async function fetchMyEntries(userId: string): Promise<CoffeeEntry[]> {
  const { data, error } = await getSupabaseClient()
    .from('coffee_entries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as CoffeeEntryRow[]).map(mapRowToEntry);
}

export async function createCoffeeEntry(
  form: DialInForm,
  userId: string,
  options: { savedFromCommunity?: boolean } = {},
): Promise<CoffeeEntry> {
  const { data, error } = await getSupabaseClient()
    .from('coffee_entries')
    .insert({
      user_id: userId,
      bean_name: form.bean.trim(),
      roast_level: form.roast,
      grinder: form.grinder.trim(),
      grind_size: form.grindSize.trim() || null,
      machine: form.machine.trim(),
      input_grams: Number(form.input),
      output_grams: Number(form.output),
      tasting_notes: form.notes.trim() || null,
      is_shared: form.shared,
      saved_from_community: options.savedFromCommunity ?? false,
    })
    .select()
    .single();

  if (error) throw error;
  return mapRowToEntry(data as CoffeeEntryRow);
}

export async function saveSharedEntryToJournal(entry: CoffeeEntry, userId: string): Promise<CoffeeEntry> {
  return createCoffeeEntry({
    bean: entry.bean,
    roast: entry.roast,
    grinder: entry.grinder,
    machine: entry.machine,
    grindSize: entry.grindSize,
    input: entry.input,
    output: entry.output,
    notes: entry.notes,
    shared: false,
  }, userId, { savedFromCommunity: true });
}

export async function updateCoffeeEntry(id: string, form: DialInForm): Promise<CoffeeEntry> {
  const { data, error } = await getSupabaseClient()
    .from('coffee_entries')
    .update({
      bean_name: form.bean.trim(),
      roast_level: form.roast,
      grinder: form.grinder.trim(),
      grind_size: form.grindSize.trim() || null,
      machine: form.machine.trim(),
      input_grams: Number(form.input),
      output_grams: Number(form.output),
      tasting_notes: form.notes.trim() || null,
      is_shared: form.shared,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return mapRowToEntry(data as CoffeeEntryRow);
}

export async function deleteCoffeeEntry(id: string): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('coffee_entries')
    .delete()
    .eq('id', id);

  if (error) throw error;
}
export async function searchGlobalSharedEntries(
  query: string,
  userId: string,
  filters: { machine?: string; grinder?: string; roast?: RoastLevel } = {},
): Promise<CoffeeEntry[]> {
  let req = getSupabaseClient()
    .from('coffee_entries')
    .select('*')
    .eq('is_shared', true)
    .neq('user_id', userId)
    .order('shared_at', { ascending: false });

  if (filters.machine) req = req.eq('machine', filters.machine);
  if (filters.grinder) req = req.eq('grinder', filters.grinder);
  if (filters.roast) req = req.eq('roast_level', filters.roast);

  const trimmed = query.trim();
  if (trimmed) {
    req = req.ilike('bean_name', `%${trimmed}%`);
  }

  const { data, error } = await req;
  if (error) throw error;
  return (data as CoffeeEntryRow[]).map(mapRowToEntry);
}