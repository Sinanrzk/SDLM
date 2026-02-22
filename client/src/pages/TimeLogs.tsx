import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Avatar, Chip, FormControl, InputLabel, Select, MenuItem,
    LinearProgress
} from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import api from '../services/api';

interface TimeLogEntry {
    id: string;
    title: string;
    actualHours: number;
    estimatedHours: number | null;
    status: string;
    priority: string;
    assignedTo: { id: string; firstName: string; lastName: string; avatarUrl: string | null } | null;
    project: { id: string; name: string };
    updatedAt: string;
}

interface Project {
    id: string;
    name: string;
}

const statusColors: Record<string, string> = {
    TODO: '#667eea',
    IN_PROGRESS: '#f5576c',
    IN_REVIEW: '#4facfe',
    COMPLETED: '#11998e',
    BLOCKED: '#ef4444',
};

const TimeLogs: React.FC = () => {
    const [entries, setEntries] = useState<TimeLogEntry[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [filterProject, setFilterProject] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchProjects();
    }, []);

    useEffect(() => {
        fetchTimeLogs();
    }, [filterProject]);

    const fetchProjects = async () => {
        try {
            const response = await api.get('/projects');
            setProjects(response.data);
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    };

    const fetchTimeLogs = async () => {
        setLoading(true);
        try {
            const params = filterProject ? `?projectId=${filterProject}` : '';
            const response = await api.get(`/time-logs${params}`);
            setEntries(response.data);
        } catch (error) {
            console.error('Error fetching time logs:', error);
        } finally {
            setLoading(false);
        }
    };

    const totalActual = entries.reduce((sum, e) => sum + Number(e.actualHours), 0);
    const totalEstimated = entries.reduce((sum, e) => sum + (Number(e.estimatedHours) || 0), 0);

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                <Box display="flex" alignItems="center" gap={1}>
                    <AccessTimeIcon color="primary" />
                    <Typography variant="h4" fontWeight="bold" color="primary" sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}>
                        Time Logs
                    </Typography>
                </Box>
                <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel>Filter by Project</InputLabel>
                    <Select
                        value={filterProject}
                        onChange={(e) => setFilterProject(e.target.value)}
                        label="Filter by Project"
                    >
                        <MenuItem value="">All Projects</MenuItem>
                        {projects.map((p) => (
                            <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </Box>

            {/* Summary Cards */}
            <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: 'repeat(3, 1fr)' }} gap={2} mb={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="overline" color="text.secondary">Total Logged</Typography>
                    <Typography variant="h4" fontWeight="bold" color="primary">{totalActual.toFixed(1)}h</Typography>
                </Paper>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="overline" color="text.secondary">Total Estimated</Typography>
                    <Typography variant="h4" fontWeight="bold" color="text.primary">{totalEstimated.toFixed(1)}h</Typography>
                </Paper>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="overline" color="text.secondary">Efficiency</Typography>
                    <Typography variant="h4" fontWeight="bold" sx={{
                        color: totalEstimated > 0
                            ? (totalActual / totalEstimated) <= 1 ? '#10b981' : '#ef4444'
                            : 'text.secondary'
                    }}>
                        {totalEstimated > 0 ? `${((totalActual / totalEstimated) * 100).toFixed(0)}%` : 'N/A'}
                    </Typography>
                </Paper>
            </Box>

            {loading ? (
                <LinearProgress />
            ) : entries.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                    <Typography color="text.secondary" variant="h6">
                        No time logs found. Start a timer on a task to begin tracking.
                    </Typography>
                </Paper>
            ) : (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Task</TableCell>
                                <TableCell>Project</TableCell>
                                <TableCell>Assignee</TableCell>
                                <TableCell align="center">Status</TableCell>
                                <TableCell align="right">Estimated</TableCell>
                                <TableCell align="right">Actual</TableCell>
                                <TableCell align="center">Progress</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {entries.map((entry) => {
                                const progress = entry.estimatedHours
                                    ? Math.min((Number(entry.actualHours) / Number(entry.estimatedHours)) * 100, 150)
                                    : 0;
                                const isOver = entry.estimatedHours && Number(entry.actualHours) > Number(entry.estimatedHours);

                                return (
                                    <TableRow key={entry.id} hover>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight="600">{entry.title}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" color="text.secondary">{entry.project.name}</Typography>
                                        </TableCell>
                                        <TableCell>
                                            {entry.assignedTo ? (
                                                <Box display="flex" alignItems="center" gap={1}>
                                                    <Avatar
                                                        src={entry.assignedTo.avatarUrl || undefined}
                                                        sx={{ width: 24, height: 24, fontSize: '0.7rem' }}
                                                    >
                                                        {entry.assignedTo.firstName[0]}
                                                    </Avatar>
                                                    <Typography variant="body2">
                                                        {entry.assignedTo.firstName} {entry.assignedTo.lastName}
                                                    </Typography>
                                                </Box>
                                            ) : (
                                                <Typography variant="body2" color="text.secondary">Unassigned</Typography>
                                            )}
                                        </TableCell>
                                        <TableCell align="center">
                                            <Chip
                                                label={entry.status.replace('_', ' ')}
                                                size="small"
                                                sx={{
                                                    bgcolor: statusColors[entry.status] || '#64748b',
                                                    color: 'white',
                                                    fontSize: '0.65rem',
                                                    height: 22,
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell align="right">
                                            {entry.estimatedHours ? `${Number(entry.estimatedHours).toFixed(1)}h` : '-'}
                                        </TableCell>
                                        <TableCell align="right">
                                            <Typography fontWeight="600" color={isOver ? 'error' : 'inherit'}>
                                                {Number(entry.actualHours).toFixed(1)}h
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="center" sx={{ minWidth: 120 }}>
                                            {entry.estimatedHours ? (
                                                <Box display="flex" alignItems="center" gap={1}>
                                                    <LinearProgress
                                                        variant="determinate"
                                                        value={Math.min(progress, 100)}
                                                        sx={{
                                                            flex: 1,
                                                            height: 6,
                                                            borderRadius: 3,
                                                            bgcolor: 'rgba(0,0,0,0.1)',
                                                            '& .MuiLinearProgress-bar': {
                                                                bgcolor: isOver ? '#ef4444' : '#10b981',
                                                                borderRadius: 3,
                                                            },
                                                        }}
                                                    />
                                                    <Typography variant="caption" sx={{ minWidth: 35 }}>
                                                        {progress.toFixed(0)}%
                                                    </Typography>
                                                </Box>
                                            ) : (
                                                <Typography variant="caption" color="text.secondary">-</Typography>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </Box>
    );
};

export default TimeLogs;
