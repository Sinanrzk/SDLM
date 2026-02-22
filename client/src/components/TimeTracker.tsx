import React, { useState, useEffect, useRef } from 'react';
import { IconButton, Typography, Box, Tooltip } from '@mui/material';
import StopIcon from '@mui/icons-material/Stop';
import TimerIcon from '@mui/icons-material/Timer';
import api from '../services/api';

interface TimeTrackerProps {
    taskId: string;
    taskTitle: string;
}

interface ActiveTimer {
    taskId: string;
    taskTitle: string;
    startTime: number; // Unix timestamp ms
}

const STORAGE_KEY = 'sdlm_active_timer';

const getActiveTimer = (): ActiveTimer | null => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    } catch {
        return null;
    }
};

const setActiveTimer = (timer: ActiveTimer | null) => {
    if (timer) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(timer));
    } else {
        localStorage.removeItem(STORAGE_KEY);
    }
};

const formatElapsed = (ms: number): string => {
    const totalSec = Math.floor(ms / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const TimeTracker: React.FC<TimeTrackerProps> = ({ taskId, taskTitle }) => {
    const [isRunning, setIsRunning] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        const timer = getActiveTimer();
        if (timer && timer.taskId === taskId) {
            setIsRunning(true);
            setElapsed(Date.now() - timer.startTime);
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [taskId]);

    useEffect(() => {
        if (isRunning) {
            intervalRef.current = setInterval(() => {
                const timer = getActiveTimer();
                if (timer && timer.taskId === taskId) {
                    setElapsed(Date.now() - timer.startTime);
                }
            }, 1000);
        } else {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isRunning, taskId]);

    const handleStart = (e: React.MouseEvent) => {
        e.stopPropagation();
        const existing = getActiveTimer();
        if (existing && existing.taskId !== taskId) {
            alert(`Timer already running on "${existing.taskTitle}". Stop it first.`);
            return;
        }
        const timer: ActiveTimer = { taskId, taskTitle, startTime: Date.now() };
        setActiveTimer(timer);
        setIsRunning(true);
        setElapsed(0);
    };

    const handleStop = async (e: React.MouseEvent) => {
        e.stopPropagation();
        const timer = getActiveTimer();
        if (!timer || timer.taskId !== taskId) return;

        const elapsedMs = Date.now() - timer.startTime;
        const hours = parseFloat((elapsedMs / 3600000).toFixed(2));

        setActiveTimer(null);
        setIsRunning(false);
        setElapsed(0);

        if (hours < 0.01) return; // Skip if less than ~36 seconds

        try {
            await api.post(`/time-logs`, {
                taskId,
                hours,
                description: `Tracked time for: ${taskTitle}`,
                billable: true,
            });
        } catch (error) {
            console.error('Failed to log time:', error);
        }
    };

    return (
        <Box display="flex" alignItems="center" gap={0.5}>
            {isRunning ? (
                <>
                    <Typography
                        variant="caption"
                        sx={{
                            fontFamily: 'monospace',
                            color: '#ef4444',
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            animation: 'pulse 1.5s infinite',
                            '@keyframes pulse': {
                                '0%, 100%': { opacity: 1 },
                                '50%': { opacity: 0.5 },
                            },
                        }}
                    >
                        {formatElapsed(elapsed)}
                    </Typography>
                    <Tooltip title="Stop timer">
                        <IconButton
                            size="small"
                            onClick={handleStop}
                            sx={{ color: '#ef4444', p: 0.25 }}
                        >
                            <StopIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                    </Tooltip>
                </>
            ) : (
                <Tooltip title="Start timer">
                    <IconButton
                        size="small"
                        onClick={handleStart}
                        sx={{ color: '#10b981', p: 0.25 }}
                    >
                        <TimerIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                </Tooltip>
            )}
        </Box>
    );
};

export default TimeTracker;
