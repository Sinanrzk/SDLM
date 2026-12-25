import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { Box, Typography, useTheme, keyframes } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import type { RootState } from '../../store/store';
import { isContributorRole } from '../../constants/roles';

// A subtle pulse animation for the running indicator
const pulse = keyframes`
    0% { transform: scale(0.95); opacity: 0.5; }
    50% { transform: scale(1.05); opacity: 1; }
    100% { transform: scale(0.95); opacity: 0.5; }
`;

interface ActiveTimer {
    id: string;
    startTime: string;
    timerType: 'task' | 'bug';
    task: {
        id: string;
        title: string;
        projectId: string;
    };
}

interface TimerContextType {
    isTimerRunning: boolean;
    elapsedDisplay: string;
    // Internal usage for the visual component
    activeTimer?: ActiveTimer | null;
    handleClick?: () => void;
    canHaveTimer?: boolean;
}

export const TimerContext = createContext<TimerContextType>({
    isTimerRunning: false,
    elapsedDisplay: '00:00',
});

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const navigate = useNavigate();
    const user = useSelector((state: RootState) => state.auth.user);
    const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    // Developers, UI/UX Developers, and QA Engineers have timers
    const canHaveTimer = isContributorRole(user?.globalRole);

    const fetchActiveTimer = useCallback(async () => {
        if (!canHaveTimer) return;
        try {
            const res = await api.get('/timer/active');
            if (res.data && res.data.id) {
                setActiveTimer(current => {
                    if (current?.id === res.data.id) return current;

                    const start = new Date(res.data.startTime).getTime();
                    const now = new Date().getTime();
                    setElapsedSeconds(Math.floor((now - start) / 1000));
                    return res.data;
                });
            } else {
                setActiveTimer(null);
            }
        } catch (error) {
            console.error('Error fetching global timer:', error);
        }
    }, [canHaveTimer]);

    useEffect(() => {
        if (!canHaveTimer) return;

        fetchActiveTimer();

        // Poll every 30 seconds to catch timers started/stopped in other tabs
        const pollInterval = window.setInterval(() => {
            fetchActiveTimer();
        }, 30000);

        // Listen for custom event that standard timer panels trigger to force global sync
        const customSyncListener = () => fetchActiveTimer();
        window.addEventListener('timer-sync', customSyncListener);

        return () => {
            window.clearInterval(pollInterval);
            window.removeEventListener('timer-sync', customSyncListener);
        };
    }, [fetchActiveTimer, canHaveTimer]);

    // Local tick for the running timer
    useEffect(() => {
        let interval: number;
        if (activeTimer) {
            interval = window.setInterval(() => {
                const start = new Date(activeTimer.startTime).getTime();
                const now = new Date().getTime();
                setElapsedSeconds(Math.floor((now - start) / 1000));
            }, 1000);
        }
        return () => window.clearInterval(interval);
    }, [activeTimer]);

    const formatElapsed = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h > 0 ? `${h}:` : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const handleClick = () => {
        if (!activeTimer?.task?.projectId) return;
        const targetTab = activeTimer.timerType === 'bug' ? 'bugs' : 'tasks';
        navigate(`/projects/${activeTimer.task.projectId}/${targetTab}`);
    };

    const contextValue: TimerContextType = {
        isTimerRunning: !!activeTimer,
        elapsedDisplay: formatElapsed(elapsedSeconds),
        activeTimer,
        handleClick,
        canHaveTimer
    };

    return (
        <TimerContext.Provider value={contextValue}>
            {children}
        </TimerContext.Provider>
    );
};

const GlobalTimer: React.FC = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const { isTimerRunning, elapsedDisplay, activeTimer, handleClick, canHaveTimer } = useContext(TimerContext);

    if (!canHaveTimer || !isTimerRunning || !activeTimer) {
        return null;
    }

    return (
        <Box
            onClick={handleClick}
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 1.5,
                py: 0.5,
                mr: 2,
                borderRadius: 2,
                cursor: 'pointer',
                bgcolor: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(37, 99, 235, 0.1)',
                border: `1px solid ${isDark ? 'rgba(59, 130, 246, 0.3)' : 'rgba(37, 99, 235, 0.3)'}`,
                transition: 'all 0.2s',
                '&:hover': {
                    bgcolor: isDark ? 'rgba(59, 130, 246, 0.25)' : 'rgba(37, 99, 235, 0.15)',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.15)'
                }
            }}
        >
            <Box
                sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: '#ef4444',
                    animation: `${pulse} 2s infinite ease-in-out`
                }}
            />
            <AccessTimeIcon sx={{ fontSize: '1rem', color: isDark ? '#93c5fd' : '#1d4ed8' }} />
            <Typography
                variant="body2"
                sx={{
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    letterSpacing: '0.5px',
                    color: isDark ? '#93c5fd' : '#1d4ed8'
                }}
            >
                {elapsedDisplay}
            </Typography>
            <Typography
                variant="caption"
                sx={{
                    ml: 0.5,
                    display: { xs: 'none', lg: 'block' },
                    color: isDark ? '#cbd5e1' : '#475569',
                    maxWidth: 150,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                }}
            >
                {activeTimer.task?.title || 'Unknown item'}
            </Typography>
        </Box>
    );
};

export default GlobalTimer;
