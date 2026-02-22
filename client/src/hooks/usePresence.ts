import { useEffect, useState, useCallback } from 'react';
import { io as ioClient, Socket } from 'socket.io-client';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

let socket: Socket | null = null;

export const usePresence = () => {
    const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
    const user = useSelector((state: RootState) => state.auth.user);

    useEffect(() => {
        if (!user?.id) return;

        // Create socket connection if not exists
        if (!socket) {
            socket = ioClient(SOCKET_URL, {
                transports: ['websocket', 'polling'],
                withCredentials: true,
            });
        }

        // Tell server this user is online
        socket.emit('user:online', user.id);

        // Request current presence
        socket.emit('presence:get');

        // Listen for presence updates
        const handlePresenceUpdate = (users: string[]) => {
            setOnlineUsers(users);
        };

        socket.on('presence:update', handlePresenceUpdate);

        return () => {
            socket?.off('presence:update', handlePresenceUpdate);
        };
    }, [user?.id]);

    const isOnline = useCallback(
        (userId: string) => onlineUsers.includes(userId),
        [onlineUsers]
    );

    return { onlineUsers, isOnline };
};

export default usePresence;
