import { Loader2, MessageSquare, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ASSISTANT_SUGGESTED_QUERIES } from '@/services/api/fixtures';
import type { AssistantMessage } from '@/types/domain';

interface AssistantMessageListProps {
  messages: AssistantMessage[];
  isPending: boolean;
  onSelectSuggestion: (prompt: string) => void;
}

export function AssistantMessageList({
  messages,
  isPending,
  onSelectSuggestion,
}: AssistantMessageListProps) {
  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
      {messages.length === 0 ? (
        <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-10 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-blue-900">
            <MessageSquare className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">Start a sample conversation</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Select a suggested prompt below or type a housing question to preview the chat
            experience.
          </p>

          <div className="mt-6 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
            {ASSISTANT_SUGGESTED_QUERIES.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSelectSuggestion(suggestion)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : (
        messages.map((msg) => (
          <div
            key={msg.id}
            className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
          >
            <div
              className={
                msg.role === 'user'
                  ? 'max-w-[85%] rounded-xl bg-slate-900 px-4 py-3 text-sm text-white sm:max-w-lg'
                  : 'max-w-[85%] rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 sm:max-w-lg'
              }
            >
              <p className="leading-relaxed">{msg.content}</p>
              <p
                className={
                  msg.role === 'user'
                    ? 'mt-1.5 text-[11px] text-slate-300'
                    : 'mt-1.5 text-[11px] text-slate-500'
                }
              >
                {msg.timestamp}
              </p>
            </div>
          </div>
        ))
      )}

      {isPending ? (
        <div className="flex justify-start">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-800" />
            <span>Simulating Phase 1 placeholder response...</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface AssistantPromptInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: React.FormEvent) => void;
  isPending: boolean;
}

export function AssistantPromptInput({
  value,
  onChange,
  onSubmit,
  isPending,
}: AssistantPromptInputProps) {
  return (
    <form onSubmit={onSubmit} className="flex items-center gap-3 border-t border-slate-200 bg-white p-4">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ask about localities, budgets, or flatmate preferences..."
        aria-label="Assistant message input"
        disabled={isPending}
      />
      <Button type="submit" variant="primary" disabled={!value.trim() || isPending}>
        <Send className="h-4 w-4" />
        <span className="hidden sm:inline">Send</span>
      </Button>
    </form>
  );
}
