import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/shared/contexts/AuthContext';
import toast from 'react-hot-toast';
import { translateText } from '@/shared/contexts/LanguageContext';

const RealtimeContext = createContext(null);

export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!user) {
      setSocket(null);
      return undefined;
    }

    let connection;
    let cancelled = false;
    const socketUrl = import.meta.env.VITE_SOCKET_URL?.trim();

    if (!socketUrl) {
      setSocket(null);
      return undefined;
    }

    import('socket.io-client')
      .then(({ io }) => {
        if (cancelled) return;
        connection = io(socketUrl, {
          withCredentials: true,
          reconnection: true,
          reconnectionAttempts: 10,
          reconnectionDelay: 1000
        });
        setSocket(connection);
      })
      .catch(() => {
        if (!cancelled) toast.error(translateText("Real-time features could not be loaded"));
      });

    return () => {
      cancelled = true;
      connection?.disconnect();
      setSocket(null);
    };
  }, [user?._id]);

  return (
    <RealtimeContext.Provider value={socket}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
