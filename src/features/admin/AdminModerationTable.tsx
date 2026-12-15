import type { ModerationQueueItem } from '@/types/domain';

interface AdminModerationTableProps {
  items: ModerationQueueItem[];
}

export function AdminModerationTable({ items }: AdminModerationTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
          <tr>
            <th className="px-4 py-3 whitespace-nowrap">ID</th>
            <th className="px-4 py-3 whitespace-nowrap">Subject</th>
            <th className="px-4 py-3 whitespace-nowrap">Submitted By</th>
            <th className="px-4 py-3 whitespace-nowrap">City</th>
            <th className="px-4 py-3 whitespace-nowrap">Status</th>
            <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                No moderation items loaded. Connect FastAPI admin endpoints in Phase 2 or enable
                VITE_DEVELOPMENT_MOCK_MODE=true locally.
              </td>
            </tr>
          ) : (
            items.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {row.id}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">{row.subjectTitle}</td>
                <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{row.submittedBy}</td>
                <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{row.city}</td>
                <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">{row.status}</td>
                <td className="px-4 py-3 text-right text-xs text-slate-400 whitespace-nowrap">
                  Phase 2 action
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
