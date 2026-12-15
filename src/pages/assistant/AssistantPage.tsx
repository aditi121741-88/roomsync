import { Info, RotateCcw } from 'lucide-react';
import { AssistantMessageList, AssistantPromptInput } from '@/components/ai/AssistantShell';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { useAssistantShell } from '@/features/chatbot/useAssistantShell';

export default function AssistantPage() {
  const {
    messages,
    inputValue,
    setInputValue,
    isPending,
    sendPrompt,
    resetConversation,
  } = useAssistantShell();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    sendPrompt(inputValue);
  };

  return (
    <DashboardLayout
      title="AI Assistant Shell"
      subtitle="Conversational discovery interface prepared for Phase 2 FastAPI + Google Gemini integration."
      breadcrumbCurrent="AI Assistant"
      headerAction={
        messages.length > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={resetConversation}
            disabled={isPending}
          >
            <RotateCcw className="h-4 w-4" />
            New conversation
          </Button>
        ) : undefined
      }
    >
      <div className="flex min-h-[540px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-start gap-2.5 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-800" />
          <p>
            <strong className="font-semibold text-slate-900">Phase 1 UI Shell:</strong> Gemini API
            calls are strictly server-side via Python FastAPI in Phase 2. Messages sent here
            demonstrate layout and loading states only.
          </p>
        </div>

        <AssistantMessageList
          messages={messages}
          isPending={isPending}
          onSelectSuggestion={sendPrompt}
        />

        <AssistantPromptInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmit}
          isPending={isPending}
        />
      </div>
    </DashboardLayout>
  );
}
