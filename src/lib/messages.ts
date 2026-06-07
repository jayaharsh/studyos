import { supabase } from './supabase';

export interface StoredMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Load the messages for one conversation, oldest first.
 */
export async function fetchMessages(conversationId: string): Promise<StoredMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('role, content')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) {
    console.error('[messages] fetch failed:', error.message);
    return [];
  }
  return (data ?? []) as StoredMessage[];
}

/**
 * Persist one or more messages into a conversation. Fire-and-forget friendly.
 */
export async function saveMessages(
  userId: string,
  conversationId: string,
  msgs: StoredMessage[]
): Promise<void> {
  if (msgs.length === 0) return;
  const rows = msgs.map((m) => ({
    user_id: userId,
    conversation_id: conversationId,
    role: m.role,
    content: m.content,
  }));
  const { error } = await supabase.from('messages').insert(rows);
  if (error) console.error('[messages] save failed:', error.message);
}
