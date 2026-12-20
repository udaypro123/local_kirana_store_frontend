import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { useRealtime } from '@/shared/contexts/RealtimeContext';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { Loader2, MessageCircle, Send, Store, User } from 'lucide-react';

const formatTime = (date) => new Date(date).toLocaleString([], {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

export default function Communications() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const socket = useRealtime();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedThread = searchParams.get('thread');
  const [threads, setThreads] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedId, setSelectedId] = useState(requestedThread || '');
  const [draft, setDraft] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const messageEndRef = useRef(null);
  const isCustomer = user?.role === 'customer';

  const loadThreads = useCallback(async () => {
    try {
      const response = await api.get('/communications/threads');
      const nextThreads = response.data.data || [];
      nextThreads.sort((a, b) => new Date(b.lastMessage?.createdAt || b.updatedAt) - new Date(a.lastMessage?.createdAt || a.updatedAt));
      setThreads(nextThreads);
      setSelectedId((current) => {
        const preferred = requestedThread || current;
        if (preferred && nextThreads.some((thread) => thread._id === preferred)) return preferred;
        return nextThreads[0]?._id || '';
      });
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to load conversations"));
    } finally {
      setLoadingThreads(false);
    }
  }, [requestedThread]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingMessages(true);
    api.get(`/communications/threads/${selectedId}/messages`)
      .then((response) => {
        if (active) setMessages(response.data.data || []);
      })
      .catch((error) => {
        if (active) toast.error(error.response?.data?.message || translateText("Failed to load messages"));
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });
    return () => { active = false; };
  }, [selectedId]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleMessage = (message) => {
      const threadId = message.requirement?.toString();
      setThreads((current) => {
        const index = current.findIndex((thread) => thread._id === threadId);
        if (index === -1) {
          loadThreads();
          return current;
        }
        const next = [...current];
        next[index] = { ...next[index], lastMessage: message, updatedAt: message.createdAt };
        next.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        return next;
      });
      if (threadId === selectedId) {
        setMessages((current) => current.some((item) => item._id === message._id)
          ? current
          : [...current, message]);
      }
    };
    socket.on('communication:message', handleMessage);
    return () => socket.off('communication:message', handleMessage);
  }, [loadThreads, selectedId, socket]);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectedThread = useMemo(
    () => threads.find((thread) => thread._id === selectedId) || null,
    [selectedId, threads]
  );

  const chooseThread = (threadId) => {
    setSelectedId(threadId);
    setSearchParams({ thread: threadId });
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    const message = draft.trim();
    if (!selectedId || !message || sending) return;
    setSending(true);
    try {
      const response = await api.post(
        `/communications/threads/${selectedId}/messages`,
        { message }
      );
      const created = response.data.data;
      setMessages((current) => current.some((item) => item._id === created._id)
        ? current
        : [...current, created]);
      setDraft('');
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Message could not be sent"));
    } finally {
      setSending(false);
    }
  };

  const getThreadTitle = (thread) => isCustomer
    ? thread.shop?.name || 'Shop'
    : thread.user?.name || 'Customer';

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[32rem] flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">{language === 'hi' ? 'बातचीत' : translateText("Communication")}</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {language === 'hi'
            ? 'दुकान और ग्राहक के बीच रियल-टाइम संदेश'
            : translateText("Real-time messages between customers and shops")}
        </p>
      </div>

      <div className="card grid min-h-0 flex-1 grid-cols-1 overflow-hidden p-0 md:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="flex min-h-0 flex-col border-b border-gray-100 dark:border-gray-800 md:border-b-0 md:border-r">
          <h2 className="border-b border-gray-100 px-4 py-3 text-sm font-semibold dark:border-gray-800">
            {language === 'hi' ? 'अनुरोध वाली बातचीत' : translateText("Request conversations")}
          </h2>
          <div className="max-h-52 flex-1 overflow-y-auto md:max-h-none">
            {loadingThreads ? (
              <LoadingIndicator size="small" className="py-4" />
            ) : threads.length ? threads.map((thread) => (
              <button
                key={thread._id}
                type="button"
                onClick={() => chooseThread(thread._id)}
                className={`w-full border-b border-gray-100 px-4 py-3 text-left hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800 ${selectedId === thread._id ? 'bg-primary-50 dark:bg-primary-900/20' : ''}`}
              >
                <span className="flex items-center gap-2">
                  {isCustomer
                    ? <Store className="h-4 w-4 shrink-0 text-primary-600" />
                    : <User className="h-4 w-4 shrink-0 text-primary-600" />}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{getThreadTitle(thread)}</span>
                </span>
                <span className="mt-1 block truncate text-xs text-gray-500">
                  {thread.lastMessage?.message || `${thread.items?.length || 0} ${translateText("items")} · ${translateText(thread.status)}`}
                </span>
              </button>
            )) : (
              <div className="px-4 py-8 text-center text-sm text-gray-500">
                <MessageCircle className="mx-auto mb-2 h-7 w-7 opacity-50" />
                {language === 'hi'
                  ? 'बातचीत शुरू करने के लिए दुकान को अनुरोध भेजें'
                  : translateText("Send a request to a shop to start a conversation")}
              </div>
            )}
          </div>
        </aside>

        <section className="flex min-h-0 flex-col">
          {selectedThread ? (
            <>
              <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <h2 className="text-sm font-semibold">{getThreadTitle(selectedThread)}</h2>
                <p className="text-xs text-gray-500">
                  {language === 'hi' ? 'अनुरोध की स्थिति: ' : translateText("Request status: ")}
                  {translateText(selectedThread.status)}
                </p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50/60 p-4 dark:bg-gray-950/20">
                {loadingMessages ? (
                  <LoadingIndicator size="small" className="py-4" />
                ) : messages.length ? messages.map((message) => {
                  const ownMessage = message.sender?.toString() === user?._id;
                  return (
                    <div key={message._id} className={`flex ${ownMessage ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-2xl px-3 py-2 ${ownMessage ? 'rounded-br-sm bg-primary-600 text-white' : 'rounded-bl-sm bg-white shadow-sm dark:bg-gray-800'}`}>
                        {!ownMessage && <p className="mb-1 text-[11px] font-semibold opacity-70">{message.senderName}</p>}
                        <p className="whitespace-pre-wrap break-words text-sm">{message.message}</p>
                        <p className={`mt-1 text-right text-[10px] ${ownMessage ? 'text-white/70' : 'text-gray-400'}`}>
                          {formatTime(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                }) : (
                  <p className="py-8 text-center text-sm text-gray-500">
                    {language === 'hi' ? 'बातचीत शुरू करने के लिए संदेश भेजें' : translateText("Send a message to start the conversation")}
                  </p>
                )}
                <div ref={messageEndRef} />
              </div>
              <form onSubmit={sendMessage} className="flex gap-2 border-t border-gray-100 p-3 dark:border-gray-800">
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={2000}
                  placeholder={language === 'hi' ? 'संदेश लिखें...' : translateText("Write a message...")}
                  className="input-field min-w-0 flex-1"
                />
                <button type="submit" className="btn-primary flex items-center gap-2" disabled={!draft.trim() || sending}>
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span className="hidden sm:inline">{language === 'hi' ? 'भेजें' : translateText("Send")}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-gray-500">
              <MessageCircle className="mb-3 h-12 w-12 opacity-40" />
              <p>{language === 'hi' ? 'बातचीत देखने के लिए अनुरोध चुनें' : translateText("Select a request to view its conversation")}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
