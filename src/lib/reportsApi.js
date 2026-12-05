import { supabase } from './supabase.js'

export const REPORT_REASONS = [
  'Prohibited item',
  'Scam or misleading',
  'Harassment or abuse',
  'Spam',
  'Other',
]

export async function submitReport({
  targetType,
  targetId,
  reason,
  details = '',
  conversationId = null,
}) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { data, error } = await supabase.rpc('submit_report', {
    p_target_type: targetType,
    p_target_id: targetId,
    p_reason: reason,
    p_details: details,
    p_conversation_id: conversationId,
  })
  if (error) throw new Error(error.message || 'Could not submit report.')
  return data
}
