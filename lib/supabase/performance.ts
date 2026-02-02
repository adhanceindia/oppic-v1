/**
 * Supabase Performance Monitoring
 * 
 * Wraps Supabase queries with performance monitoring to track database query times
 * and ensure they meet the <150ms P95 requirement.
 */

import { SupabaseClient } from '@supabase/supabase-js'
import { monitorDatabaseQuery } from '../performance-monitor'

/**
 * Wrap a Supabase query with performance monitoring
 * 
 * @example
 * const users = await monitorQuery(
 *   'fetch_users',
 *   supabase.from('users').select('*').eq('id', userId)
 * )
 */
export async function monitorQuery<T>(
  queryName: string,
  query: Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  return monitorDatabaseQuery(queryName, () => query, metadata)
}

/**
 * Create a monitored Supabase client that automatically tracks query performance
 * 
 * This is a lightweight wrapper that adds performance monitoring to common operations.
 */
export function createMonitoredSupabaseClient(client: SupabaseClient) {
  return {
    /**
     * Monitor a SELECT query
     */
    async select<T>(
      table: string,
      query: any,
      queryName?: string
    ): Promise<T> {
      const name = queryName || `select_${table}`
      return monitorQuery(name, query, { table, operation: 'select' })
    },

    /**
     * Monitor an INSERT query
     */
    async insert<T>(
      table: string,
      query: any,
      queryName?: string
    ): Promise<T> {
      const name = queryName || `insert_${table}`
      return monitorQuery(name, query, { table, operation: 'insert' })
    },

    /**
     * Monitor an UPDATE query
     */
    async update<T>(
      table: string,
      query: any,
      queryName?: string
    ): Promise<T> {
      const name = queryName || `update_${table}`
      return monitorQuery(name, query, { table, operation: 'update' })
    },

    /**
     * Monitor a DELETE query
     */
    async delete<T>(
      table: string,
      query: any,
      queryName?: string
    ): Promise<T> {
      const name = queryName || `delete_${table}`
      return monitorQuery(name, query, { table, operation: 'delete' })
    },

    /**
     * Monitor an RPC call
     */
    async rpc<T>(
      functionName: string,
      query: any,
      queryName?: string
    ): Promise<T> {
      const name = queryName || `rpc_${functionName}`
      return monitorQuery(name, query, {
        function: functionName,
        operation: 'rpc',
      })
    },

    /**
     * Access the underlying client for operations that don't need monitoring
     */
    client,
  }
}

/**
 * Helper to extract query metadata from Supabase query builder
 */
export function extractQueryMetadata(query: any): Record<string, any> {
  const metadata: Record<string, any> = {}

  // Try to extract table name
  if (query.url) {
    const urlParts = query.url.pathname?.split('/') || []
    if (urlParts.length > 0) {
      metadata.table = urlParts[urlParts.length - 1]
    }
  }

  // Try to extract method
  if (query.method) {
    metadata.method = query.method
  }

  return metadata
}
