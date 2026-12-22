import { isValidISODate } from './dates'

/** The backup file: everything the app stores, as plain JSON. */
export interface BackupTransaction {
  type: 'expense' | 'income'
  amount: number // cents
  date: string // YYYY-MM-DD
  category?: string
  note?: string
}

export interface Backup {
  app: 'poupa'
  version: 1
  exportedAt: string // ISO timestamp
  setup: { income: number; startDate: string }
  transactions: BackupTransaction[]
}

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024
const MAX_TRANSACTIONS = 100_000

export function buildBackup(
  setup: Backup['setup'],
  transactions: BackupTransaction[],
  now: Date,
): Backup {
  return {
    app: 'poupa',
    version: 1,
    exportedAt: now.toISOString(),
    setup: { income: setup.income, startDate: setup.startDate },
    transactions: transactions.map((t) => ({
      type: t.type,
      amount: t.amount,
      date: t.date,
      ...(t.category ? { category: t.category } : {}),
      ...(t.note ? { note: t.note } : {}),
    })),
  }
}

export function backupFileName(isoDate: string): string {
  return `poupa-copia-${isoDate}.json`
}

export type BackupError = 'too-large' | 'not-json' | 'not-poupa' | 'version' | 'setup' | 'transactions'
export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: BackupError }

const isCents = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 1e11
const optionalText = (v: unknown, max: number) => v === undefined || (typeof v === 'string' && v.length <= max)

/**
 * Reads a backup file's text and checks everything before the app touches its own data.
 * Only known fields are kept, so a hand-edited file cannot smuggle anything else in.
 */
export function parseBackup(text: string): ParseResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, error: 'too-large' }

  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'not-json' }
  }
  if (typeof data !== 'object' || data === null) return { ok: false, error: 'not-poupa' }
  const file = data as Record<string, unknown>
  if (file.app !== 'poupa') return { ok: false, error: 'not-poupa' }
  if (file.version !== 1) return { ok: false, error: 'version' }

  const setup = file.setup as Record<string, unknown> | undefined
  if (!setup || !isCents(setup.income) || !isValidISODate(setup.startDate)) return { ok: false, error: 'setup' }

  const list = file.transactions
  if (!Array.isArray(list) || list.length > MAX_TRANSACTIONS) return { ok: false, error: 'transactions' }
  const transactions: BackupTransaction[] = []
  for (const raw of list) {
    const t = raw as Record<string, unknown> | null
    if (
      typeof t !== 'object' || t === null ||
      (t.type !== 'expense' && t.type !== 'income') ||
      !isCents(t.amount) ||
      !isValidISODate(t.date) ||
      !optionalText(t.category, 40) ||
      !optionalText(t.note, 200)
    ) {
      return { ok: false, error: 'transactions' }
    }
    transactions.push({
      type: t.type,
      amount: t.amount,
      date: t.date,
      ...(t.category ? { category: t.category as string } : {}),
      ...(t.note ? { note: t.note as string } : {}),
    })
  }

  return {
    ok: true,
    backup: {
      app: 'poupa',
      version: 1,
      exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt : '',
      setup: { income: setup.income, startDate: setup.startDate },
      transactions,
    },
  }
}
