import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase configuration. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export async function getAllRows(table: string): Promise<Array<Record<string, unknown>>> {
  const result = await supabase
    .from(table)
    .select('*')
  if (result.error) {
    throw new Error(`Supabase error fetching ${table}: ${result.error.message}`)
  }
  return result.data ?? []
}

export async function moveToApproved(id: string): Promise<void> {
  const { data: pending, error: pendingError } = await supabase
    .from('fresh_quotes')
    .select('*')
    .eq('id', id)
    .single()

  if (pendingError) throw pendingError
  if (!pending) throw new Error('Pending quote not found.')

  const sourcePayload =
    pending.payload && typeof pending.payload === 'object'
      ? pending.payload as Record<string, unknown>
      : {}
  const approvedPayload = { ...sourcePayload, status: 'approved' }

  const { data: existing } = await supabase
    .from('quotes')
    .select('id')
    .eq('id', id)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('quotes')
      .update({ payload: approvedPayload })
      .eq('id', id)
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('quotes')
      .insert({ id, payload: approvedPayload })
    if (error) throw error
  }

  const { error: deleteError } = await supabase
    .from('fresh_quotes')
    .delete()
    .eq('id', id)
  if (deleteError) throw deleteError
}

export async function deletePendingQuote(id: string): Promise<void> {
  const { error } = await supabase
    .from('fresh_quotes')
    .delete()
    .eq('id', id)

  if (error) {
    throw new Error(`Supabase error deleting fresh_quotes row ${id}: ${error.message}`)
  }
}
