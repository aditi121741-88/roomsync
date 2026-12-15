import { useCallback, useState } from 'react';
import type { AssistantMessage } from '@/types/domain';

export function useAssistantShell() {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isPending, setIsPending] = useState(false);

  const sendPrompt = useCallback(
    (promptText: string) => {
      const trimmed = promptText.trim();
      if (!trimmed || isPending) return;

      const userMsg: AssistantMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: 'Now',
      };

      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
      setIsPending(true);

      globalThis.setTimeout(() => {
        const placeholderReply: AssistantMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content:
            'Phase 1 Shell Notice: Google Gemini is not connected in the browser. In Phase 2, this query will be routed through FastAPI (/api/v1/assistant/query) to search Supabase PostgreSQL listings and generate grounded accommodation advice.',
          timestamp: 'Phase 1 Placeholder',
          isPlaceholderNotice: true,
        };
        setMessages((prev) => [...prev, placeholderReply]);
        setIsPending(false);
      }, 450);
    },
    [isPending],
  );

  const resetConversation = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    inputValue,
    setInputValue,
    isPending,
    sendPrompt,
    resetConversation,
  };
}
