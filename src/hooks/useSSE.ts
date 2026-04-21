import { useState, useEffect } from 'react';

export function useSSE(onMessage: (data: any) => void) {
  useEffect(() => {
    const eventSource = new EventSource('/api/events');
    
    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      onMessage(data);
    };

    return () => {
      eventSource.close();
    };
  }, [onMessage]);
}
