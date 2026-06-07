import { supabase } from './supabase';

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

/** List a user's conversations, most recently updated first. */
export async function fetchConversations(userId: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('id, title, created_at, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) {
    console.error('[conversations] fetch failed:', error.message);
    return [];
  }
  return (data ?? []) as Conversation[];
}

/** Create a new conversation and return it. */
export async function createConversation(userId: string, title: string): Promise<Conversation | null> {
  const clean = (title.trim() || 'New chat').slice(0, 60);
  const { data, error } = await supabase
    .from('conversations')
    .insert({ user_id: userId, title: clean })
    .select('id, title, created_at, updated_at')
    .single();
  if (error) {
    console.error('[conversations] create failed:', error.message);
    return null;
  }
  return data as Conversation;
}

/** Touch updated_at so the conversation floats to the top of the list. */
export async function touchConversation(conversationId: string): Promise<void> {
  const { error } = await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId);
  if (error) console.error('[conversations] touch failed:', error.message);
}

export async function renameConversation(conversationId: string, title: string): Promise<void> {
  const { error } = await supabase
    .from('conversations')
    .update({ title: title.trim().slice(0, 60) || 'New chat' })
    .eq('id', conversationId);
  if (error) console.error('[conversations] rename failed:', error.message);
}

export async function deleteConversation(conversationId: string): Promise<void> {
  const { error } = await supabase.from('conversations').delete().eq('id', conversationId);
  if (error) console.error('[conversations] delete failed:', error.message);
}
