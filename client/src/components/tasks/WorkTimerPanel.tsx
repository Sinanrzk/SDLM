import React, { useState, useEffect, useCallback } from 'react';
import {
    Box, Typography, Button, Paper, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow,
    Skeleton, CircularProgress
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StopIcon from '@mui/icons-material/Stop';
import api from '../../services/api';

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
    taskId: string;
    startTime: string;
}

interface WorkTimerPanelProps {
    taskId: string;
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

const WorkTimerPanel: React.FC<WorkTimerPanelProps> = ({ taskId }) => {
    const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
    const [workLogs, setWorkLogs] = useState<WorkLog[]>([]);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const fetchTimerData = useCallback(async () => {
        try {
            setLoading(true);
            // Fetch logs history for this task
            const logsRes = await api.get(`/tasks/${taskId}/worklogs`);
            setWorkLogs(logsRes.data);

            // Fetch any currently active timer for the user
            const activeRes = await api.get('/timer/active');
            if (activeRes.data && activeRes.data.task.id === taskId) {
                // Timer belongs to this specific task
                setActiveTimer(activeRes.data);
                const start = new Date(activeRes.data.startTime).getTime();
                const now = new Date().getTime();
                setElapsedSeconds(Math.floor((now - start) / 1000));
            } else if (activeRes.data) {
                // Active timer belongs to a diff task, we track it mostly to block the "Start" button
                setActiveTimer({ id: activeRes.data.id, taskId: activeRes.data.task.id, startTime: activeRes.data.startTime });
            } else {
                setActiveTimer(null);
            }
        } catch (error) {
            console.error('Error fetching timer data:', error);
        } finally {
            setLoading(false);
        }
    }, [taskId]);

    useEffect(() => {
        fetchTimerData();
    }, [fetchTimerData]);

    useEffect(() => {
        let interval: number;
        if (activeTimer && activeTimer.taskId === taskId) {
            interval = window.setInterval(() => {
                setElapsedSeconds(prev => prev + 1);
            }, 1000);
        }
        return () => window.clearInterval(interval);
    }, [activeTimer, taskId]);

    const handleStartTimer = async () => {
        try {
            setActionLoading(true);
            await api.post('/timer/start', { taskId });
            await fetchTimerData();
        } catch (error: any) {
            console.error('Error starting timer', error);
            alert(error.response?.data?.message || 'Error starting timer');
        } finally {
            setActionLoading(false);
        }
    };

    const handleStopTimer = async () => {
        if (!activeTimer) return;
        try {
            setActionLoading(true);
            await api.post('/timer/stop', { timerId: activeTimer.id });
            await fetchTimerData();
        } catch (error: any) {
            console.error('Error stopping timer', error);
            alert(error.response?.data?.message || 'Error stopping timer');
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

    const isTimerRunningForThisTask = activeTimer?.taskId === taskId;
    const isTimerRunningForAnotherTask = activeTimer && activeTimer.taskId !== taskId;

    return (
        <Box mt={2}>
            <Paper variant="outlined" sx={{ p: 2, mb: 3, bgcolor: '#f8fafc' }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Box>
                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                            Time Tracker
                        </Typography>
                        <Typography variant="h4" fontWeight="bold" color={isTimerRunningForThisTask ? 'primary' : 'text.primary'}>
                            {isTimerRunningForThisTask ? formatElapsed(elapsedSeconds) : '00:00:00'}
                        </Typography>
                    </Box>
                    <Box>
                        {isTimerRunningForThisTask ? (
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
                                disabled={actionLoading || !!isTimerRunningForAnotherTask}
                            >
                                Start Timer
                            </Button>
                        )}
                        {isTimerRunningForAnotherTask && (
                            <Typography variant="caption" color="error" display="block" mt={1}>
                                Another task timer is currently active.
                            </Typography>
                        )}
                    </Box>
                </Box>
            </Paper>

            <Typography variant="subtitle1" fontWeight="600" mb={1}>
                Work Log History
            </Typography>

            {workLogs.length === 0 ? (
                <Typography variant="body2" color="text.secondary" fontStyle="italic">
                    No time logged for this task yet.
                </Typography>
            ) : (
                <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 250 }}>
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
                                    <TableCell sx={{ fontWeight: 600 }}>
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
