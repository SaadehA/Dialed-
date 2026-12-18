import { User } from '@supabase/supabase-js';
import { CoffeeEntry, RoastLevel } from '../types';
import { getSupabaseClient } from '../lib/supabase';

type SharedDialSearchResult = {
  id: string;
  author_name: string;
  bean: string;
  roast: RoastLevel;
  grinder: string;
  machine: string;
  grind_size: string;
  input: number;
  output: number;
  notes: string;
  dial_date: string;
  created_at: string;
};

function toCoffeeEntry(row: SharedDialSearchResult): CoffeeEntry {
  return {
    id: row.id,
    bean: row.bean,
    roast: row.roast,
    grinder: row.grinder,
    machine: row.machine,
    grindSize: row.grind_size,
    input: String(row.input),
    output: String(row.output),
    notes: row.notes,
    date: row.dial_date,
    shared: true,
    authorName: row.author_name,
  };
}

export async function searchSharedDials(
  searchTerm: string,
  filters: { machine?: string; grinder?: string; roast?: RoastLevel } = {},
): Promise<CoffeeEntry[]> {
  const { data, error } = await getSupabaseClient()
    .rpc('search_shared_dials', {
      p_search_term: searchTerm.trim(),
      p_machine: filters.machine || '',
      p_grinder: filters.grinder || '',
      p_roast: filters.roast || '',
    });

  if (error) throw error;
  return data.map(toCoffeeEntry);
}

export async function publishSharedDial(entry: CoffeeEntry, user: User): Promise<void> {
  const authorName = typeof user.user_metadata.name === 'string'
    ? user.user_metadata.name.trim()
    : user.email?.split('@')[0] || 'Coffee brewer';

  const { error } = await getSupabaseClient()
    .from('shared_dials')
    .upsert({
      author_id: user.id,
      client_entry_id: entry.id,
      author_name: authorName || user.email?.split('@')[0] || 'Coffee brewer',
      bean: entry.bean,
      roast: entry.roast,
      grinder: entry.grinder,
      machine: entry.machine,
      grind_size: entry.grindSize,
      input: Number(entry.input),
      output: Number(entry.output),
      notes: entry.notes,
      dial_date: entry.date,
    }, { onConflict: 'author_id,client_entry_id' });

  if (error) throw error;
}

export async function unpublishSharedDial(entryId: string, user: User): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('shared_dials')
    .delete()
    .eq('author_id', user.id)
    .eq('client_entry_id', entryId);

  if (error) throw error;
}
