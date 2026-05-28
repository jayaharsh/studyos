import { supabase } from './supabase';

/**
 * Sign in with email + password.
 * Throws an Error with a user-facing message on failure.
 */
export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);
  return data;
}

/**
 * Create a new account then immediately insert a profiles row.
 * If Supabase requires email confirmation, session will be null —
 * the caller should show a "check your email" message.
 */
export async function signUp(email: string, password: string, name: string) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('Signup failed — please try again.');

  // Insert the profile row so route guards can read onboarding_complete.
  // upsert handles the edge case where a row already exists.
  const { error: profileError } = await supabase.from('profiles').upsert({
    id: data.user.id,
    name: name.trim() || null,
    onboarding_complete: false,
  });
  if (profileError) {
    console.warn('[auth] profile insert failed:', profileError.message);
  }

  return data;
}

/**
 * Sign the current user out and clear the local session.
 */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}
