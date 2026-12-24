import type { ReactNode } from 'react'

/** Line icons for the built-in categories (any other id, e.g. a custom budget category, gets the tag). */
const icons: Record<string, ReactNode> = {
  // expenses
  groceries: <><path d="M3 4h2.500l2.200 10.500h9.600L19.500 8H6.200" /><circle cx="9" cy="19" r="1.300" /><circle cx="17" cy="19" r="1.300" /></>,
  restaurants: <><path d="M7 3v8M4.500 3v5a2.500 2.500 0 0 0 5 0V3M7 11v10" /><path d="M17 21V3c-2.500 1.500-3.500 4-3.500 7v3H17" /></>,
  transport: <><rect x="4" y="3.500" width="16" height="13" rx="3" /><path d="M4 10.500h16M8 20l1-3.500M16 20l-1-3.500" /><circle cx="8" cy="13.500" r=".6" /><circle cx="16" cy="13.500" r=".6" /></>,
  home: <><path d="M4 11.500 12 4l8 7.500V20H4z" /><path d="M10 20v-5h4v5" /></>,
  health: <path d="M12 20s-7.500-4.500-7.500-10A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10z" />,
  leisure: <><path d="M3 9a2 2 0 0 0 0 4v3.500h18V13a2 2 0 0 0 0-4V6.500H3z" /><path d="M14 6.500v10" strokeDasharray="2 2.500" /></>,
  shopping: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6.500a3 3 0 0 1 6 0V8" /></>,
  // movements that are not a transaction (bill payments, goal deposits)
  bill: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>,
  goal: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  // income
  salary: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.500" /><path d="M6.500 12h.01M17.500 12h.01" /></>,
  subsidy: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  refund: <><path d="M4 12a8 8 0 1 0 2.500-5.800" /><path d="M4 4v4.500h4.500" /></>,
  sale: <><path d="M3 12.500V4h8.500l9 9-8 8z" /><circle cx="7.500" cy="8.500" r="1.200" /></>,
  gift: <><rect x="4" y="9" width="16" height="11" rx="1.500" /><path d="M3 9h18M12 9v11M12 9c-2.500 0-4.500-1-4.500-2.800S10 3.500 12 9c2-5.500 4.500-3.500 4.500-1.800S14.500 9 12 9z" /></>,
  other: <><circle cx="6" cy="12" r="1.300" /><circle cx="12" cy="12" r="1.300" /><circle cx="18" cy="12" r="1.300" /></>,
}

const fallback = <><path d="M3 12.500V4h8.500l9 9-8 8z" /><circle cx="7.500" cy="8.500" r="1.200" /></>

export default function CategoryIcon({ id, size = 22 }: { id: string | undefined; size?: number }) {
  return (
    <svg
      className="category-icon"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {(id !== undefined && icons[id]) || fallback}
    </svg>
  )
}
