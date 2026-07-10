import { useEffect, useRef } from 'react';
import { useCheckoutStore } from '../context/CheckoutContext';

export const useRealtimeService = (sessionId) => {
  const store = useCheckoutStore();
  const setSessionData = store.setSessionData;
  const payment = store((state) => state.payment);
  const wsRef = useRef(null);
  const pollIntervalRef = useRef(null);

  const startRealtimeTracking = () => {
    // Try WebSocket first
    if (typeof WebSocket !== 'undefined') {
      const wsUrl = `wss://api.example.com/session/${sessionId}`;
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('WebSocket connected for payment tracking');
      };

      wsRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.event === 'PAYMENT_STATUS') {
          handlePaymentStatusUpdate(data.status, data.details);
        }
      };

      wsRef.current.onclose = () => {
        console.log('WebSocket closed, falling back to polling');
        startPolling();
      };

      wsRef.current.onerror = () => {
        console.log('WebSocket error, falling back to polling');
        startPolling();
      };
    } else {
      startPolling();
    }
  };

  const startPolling = () => {
    pollIntervalRef.current = setInterval(async () => {
      try {
        // Mock polling - in real app, this would be an API call
        const response = await fetch(`/api/session/${sessionId}/status`);
        const data = await response.json();
        if (data.status !== payment.status) {
          handlePaymentStatusUpdate(data.status, data);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 3000);
  };

  const handlePaymentStatusUpdate = (status, details) => {
    store.setSessionData({
      ...store.getState().sessionData,
      state: status === 'SUCCESS' ? 'SUCCESS' : status === 'FAILURE' ? 'FAILURE' : 'PROCESSING',
      payment: { ...payment, status, ...details }
    });
  };

  const stopRealtimeTracking = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopRealtimeTracking();
    };
  }, []);

  return {
    startRealtimeTracking,
    stopRealtimeTracking
  };
};