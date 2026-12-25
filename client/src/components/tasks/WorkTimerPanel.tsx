import React, { useState, useEffect, useCallback } from 'react';
import {
    Box, Typography, Button, Paper, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow,
    Skeleton, CircularProgress, useTheme
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StopIcon from '@mui/icons-material/Stop';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store/store';
import { isContributorRole } from '../../constants/roles';

interface WorkLog {
    id: string;
    startTime: string;
    endTime: string | null;
    durationMinutes: number | null;
    user: {
        id: string;
        firstName: string;
        lastName: string;
    };
    createdAt: string;
}

interface ActiveTimer {
    id: string;
    taskId?: string;
    bugId?: string;
    startTime: string;
    timerType?: 'task' | 'bug';
    task?: { id: string };
    bug?: { id: string };
}

interface WorkTimerPanelProps {
    taskId?: string;
    bugId?: string;
    assignedToId?: string | null;
}

const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours > 0 ? `${hours}h ` : ''}${mins}m`;
};

const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const WorkTimerPanel: React.FC<WorkTimerPanelProps> = ({ taskId, bugId, assignedToId }) => {
    const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
    const [workLogs, setWorkLogs] = useState<WorkLog[]>([]);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const user = useSelector((state: RootState) => state.auth.user);
    const entityId = taskId || bugId;
    const entityType = taskId ? 'task' : 'bug';

    const fetchTimerData = useCallback(async (showLoading = true) => {
        try {
            if (showLoading) setLoading(true);
            const logsUrl = taskId ? `/tasks/${taskId}/worklogs` : `/bugs/${bugId}/worklogs`;
            
            const [logsRes, activeRes] = await Promise.all([
                api.get(logsUrl),
                api.get('/timer/active')
            ]);
            
            setWorkLogs(logsRes.data);

            if (activeRes.data) {
                const timerType = activeRes.data.timerType || 'task';
                const timerId = activeRes.data.id;
                const timerEntityId = timerType === 'task' ? activeRes.data.task?.id : activeRes.data.bug?.id;

                if (timerEntityId === entityId) {
                    setActiveTimer({ ...activeRes.data, timerType });
                    const start = new Date(activeRes.data.startTime).getTime();
                    const now = new Date().getTime();
                    setElapsedSeconds(Math.floor((now - start) / 1000));
                } else {
                    setActiveTimer({ id: timerId, startTime: activeRes.data.startTime, timerType, task: activeRes.data.task, bug: activeRes.data.bug });
                }
            } else {
                setActiveTimer(null);
            }
        } catch (error) {
            console.error('Error fetching timer data:', error);
        } finally {
            if (showLoading) setLoading(false);
        }
    }, [taskId, bugId, entityId]);

    useEffect(() => {
        fetchTimerData(true);
    }, [fetchTimerData]);

    useEffect(() => {
        let interval: number;
        const isTimerForThisEntity = activeTimer && (
            (activeTimer.timerType === 'task' && activeTimer.task?.id === entityId) ||
            (activeTimer.timerType === 'bug' && activeTimer.bug?.id === entityId) ||
            (!activeTimer.timerType && activeTimer.task?.id === entityId)
        );
        if (isTimerForThisEntity && activeTimer?.startTime) {
            interval = window.setInterval(() => {
                const start = new Date(activeTimer.startTime).getTime();
                const now = new Date().getTime();
                setElapsedSeconds(Math.floor((now - start) / 1000));
            }, 1000);
        }
        return () => window.clearInterval(interval);
    }, [activeTimer, entityId]);

    const handleStartTimer = async () => {
        try {
            setActionLoading(true);
            const body = taskId ? { taskId } : { bugId };
            await api.post('/timer/start', body);
            await fetchTimerData(false);
            window.dispatchEvent(new Event('timer-sync'));
        } catch (error: unknown) {
            console.error('Error starting timer', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error starting timer';
            alert(msg);
        } finally {
            setActionLoading(false);
        }
    };

    const handleStopTimer = async () => {
        if (!activeTimer) return;
        try {
            setActionLoading(true);
            await api.post('/timer/stop', { timerId: activeTimer.id, type: entityType });
            await fetchTimerData(false);
            window.dispatchEvent(new Event('timer-sync'));
        } catch (error: unknown) {
            console.error('Error stopping timer', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error stopping timer';
            alert(msg);
        } finally {
            setActionLoading(false);
        }
    };

    const formatElapsed = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    if (loading) {
        return <Skeleton variant="rectangular" height={200} />;
    }

    const isTimerRunningForThisEntity = activeTimer && (
        (activeTimer.timerType === 'task' && activeTimer.task?.id === entityId) ||
        (activeTimer.timerType === 'bug' && activeTimer.bug?.id === entityId)
    );
    const isTimerRunningForAnother = activeTimer && !isTimerRunningForThisEntity;
    const isAssignedToMe = assignedToId === user?.id;
    const canTrackTime = isContributorRole(user?.globalRole);

    return (
        <Box mt={2}>
            {canTrackTime && (
                <Paper
                    variant="outlined"
                    sx={{
                        p: 2, mb: 3,
                        bgcolor: isDark ? 'rgba(59, 130, 246, 0.06)' : '#f8fafc',
                        borderColor: isDark ? 'rgba(59, 130, 246, 0.2)' : undefined,
                    }}
                >
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Box>
                            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                Time Tracker
                            </Typography>
                            <Typography
                                variant="h4"
                                fontWeight="bold"
                                color={isTimerRunningForThisEntity ? 'primary' : 'text.primary'}
                                sx={isTimerRunningForThisEntity && isDark ? { color: '#60a5fa' } : {}}
                            >
                                {isTimerRunningForThisEntity ? formatElapsed(elapsedSeconds) : '00:00:00'}
                            </Typography>
                        </Box>
                        <Box>
                            {isTimerRunningForThisEntity ? (
                                <Button
                                    variant="contained"
                                    color="error"
                                    startIcon={actionLoading ? <CircularProgress size={20} color="inherit" /> : <StopIcon />}
                                    onClick={handleStopTimer}
                                    disabled={actionLoading}
                                >
                                    Stop Timer
                                </Button>
                            ) : (
                                <Button
                                    variant="contained"
                                    color="success"
                                    startIcon={actionLoading ? <CircularProgress size={20} color="inherit" /> : <PlayArrowIcon />}
                                    onClick={handleStartTimer}
                                    disabled={actionLoading || !!isTimerRunningForAnother || !isAssignedToMe}
                                >
                                    Start Timer
                                </Button>
                            )}
                            {isTimerRunningForAnother && (
                                <Typography variant="caption" color="error" display="block" mt={1}>
                                    Another timer is currently active.
                                </Typography>
                            )}
                            {!isTimerRunningForThisEntity && !isAssignedToMe && !isTimerRunningForAnother && (
                                <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                                    Only the assigned user can track time.
                                </Typography>
                            )}
                        </Box>
                    </Box>
                </Paper>
            )}

            <Typography variant="subtitle1" fontWeight="600" mb={1}>
                Work Log History
            </Typography>

            {workLogs.length === 0 ? (
                <Typography variant="body2" color="text.secondary" fontStyle="italic">
                    No time logged yet.
                </Typography>
            ) : (
                <TableContainer
                    component={Paper}
                    variant="outlined"
                    sx={{
                        maxHeight: 250,
                        borderColor: isDark ? 'rgba(59, 130, 246, 0.15)' : undefined,
                    }}
                >
                    <Table size="small" stickyHeader>
                        <TableHead>
                            <TableRow>
                                <TableCell>Date</TableCell>
                                <TableCell>User</TableCell>
                                <TableCell>Duration</TableCell>
                                <TableCell>Start - End</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {workLogs.map(log => (
                                <TableRow key={log.id}>
                                    <TableCell>{formatDate(log.createdAt)}</TableCell>
                                    <TableCell>{`${log.user.firstName} ${log.user.lastName}`}</TableCell>
                                    <TableCell sx={{ fontWeight: 600, color: isDark ? '#60a5fa' : undefined }}>
                                        {log.durationMinutes ? formatDuration(log.durationMinutes) : 'In Progress...'}
                                    </TableCell>
                                    <TableCell>
                                        {formatTime(log.startTime)} - {log.endTime ? formatTime(log.endTime) : 'Now'}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </Box>
    );
};

export default WorkTimerPanel;
