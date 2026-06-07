import { supabase } from './supabase';

export interface StoredMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Load the full conversation for a user, oldest first.
 */
export async function fetchMessages(userId: string): Promise<StoredMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('role, content')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) {
    console.error('[messages] fetch failed:', error.message);
    return [];
  }
  return (data ?? []) as StoredMessage[];
}

/**
 * Persist one or more messages for a user. Fire-and-forget friendly.
 */
export async function saveMessages(userId: string, msgs: StoredMessage[]): Promise<void> {
  if (msgs.length === 0) return;
  const rows = msgs.map((m) => ({ user_id: userId, role: m.role, content: m.content }));
  const { error } = await supabase.from('messages').insert(rows);
  if (error) console.error('[messages] save failed:', error.message);
}

/**
 * Delete the whole conversation for a user (used by "clear chat").
 */
export async function clearMessages(userId: string): Promise<void> {
  const { error } = await supabase.from('messages').delete().eq('user_id', userId);
  if (error) console.error('[messages] clear failed:', error.message);
}
