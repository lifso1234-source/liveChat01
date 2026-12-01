import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../api/axios';

export function useSocket(socketToken: string | null) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState<boolean>(false);
  const [socketError, setSocketError] = useState<string | null>(null);

  useEffect(() => {
    if (!socketToken) {
      setSocket(null);
      setConnected(false);
      setSocketError('Missing socketToken');
      return;
    }

    const instance = io(API_BASE_URL, {
      withCredentials: true,
      auth: { token: socketToken },
      transports: ['polling', 'websocket'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    const onConnect = () => {
      setConnected(true);
      setSocketError(null);
    };
    const onDisconnect = (reason: string) => {
      setConnected(false);
      setSocketError(reason);
    };
    const onConnectError = (err: Error) => {
      setConnected(false);
      setSocketError(err.message);
      console.error('[SocketIO connect_error]', err.message);
    };

    instance.on('connect', onConnect);
    instance.on('disconnect', onDisconnect);
    instance.on('connect_error', onConnectError);
    setSocket(instance);

    return () => {
      instance.off('connect', onConnect);
      instance.off('disconnect', onDisconnect);
      instance.off('connect_error', onConnectError);
      instance.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [socketToken]);

  return { socket, connected, socketError };
}