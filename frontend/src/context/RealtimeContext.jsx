import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';

const RealtimeContext = createContext(null);

export function RealtimeProvider({ children }) {
  const [connected, setConnected] = useState(false);
  const [liveRiders, setLiveRiders] = useState([]);
  const [lastEvent, setLastEvent] = useState(null);
  const [trackingMode, setTrackingMode] = useState('simulated');
  const [toasts, setToasts] = useState([]);
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);

  const pushToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    let isMounted = true;

    const connect = () => {
      const apiBase = import.meta.env.VITE_API_URL || window.location.origin;
       const wsBase = apiBase.replace(/^http/, 'ws').replace(/\/$/, '');
       const wsUrl = `${wsBase}/ws/live`;
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isMounted) return;
          setConnected(true);
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const payload = JSON.parse(event.data);
            if (payload.event === 'rider_locations' && payload.data?.riders) {
              setLiveRiders(payload.data.riders);
              setTrackingMode(payload.data.tracking_mode || 'simulated');
            } else {
              setLastEvent({ ...payload, ts: Date.now() });
            }
          } catch {
            // ignore malformed frame
          }
        };

        ws.onclose = () => {
          if (!isMounted) return;
          setConnected(false);
          reconnectTimer.current = setTimeout(connect, 4000);
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        reconnectTimer.current = setTimeout(connect, 5000);
      }
    };

    connect();
    return () => {
      isMounted = false;
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  return (
    <RealtimeContext.Provider
      value={{ connected, liveRiders, lastEvent, trackingMode, toasts, pushToast, dismissToast }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
