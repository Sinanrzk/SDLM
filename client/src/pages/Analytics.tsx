import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Paper, Grid, CircularProgress, useTheme,
    Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    LinearProgress, Chip,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import BugReportIcon from '@mui/icons-material/BugReport';
import GroupIcon from '@mui/icons-material/Group';
import AssessmentIcon from '@mui/icons-material/Assessment';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell,
    BarChart, Bar,
} from 'recharts';
import api from '../services/api';

interface OverviewData {
    totalProjects: number;
    activeProjects: number;
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    totalBugs: number;
    openBugs: number;
    activeDevs: number;
}

interface TaskOverTime { week: string; created: number; completed: number; }
interface BugBySeverity { severity: string; count: number; }
interface ProjectProgress {
    id: string; name: string; projectCode: string; status: string;
    progressPercent: number; budget: string | null; spentAmount: string;
    _count: { tasks: number; bugs: number; members: number; };
}
interface DevWorkload {
    name: string; total: number; completed: number; inProgress: number; completionRate: number;
}

const SEVERITY_COLORS: Record<string, string> = {
    CRITICAL: '#ef4444',
    HIGH: '#f97316',
    MEDIUM: '#eab308',
    LOW: '#22c55e',
};

const STATUS_COLORS: Record<string, string> = {
    PLANNING: '#8b5cf6',
    ACTIVE: '#3b82f6',
    ON_HOLD: '#f59e0b',
    COMPLETED: '#22c55e',
    CANCELLED: '#6b7280',
};

const Analytics: React.FC = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    const [loading, setLoading] = useState(true);
    const [overview, setOverview] = useState<OverviewData | null>(null);
    const [tasksOverTime, setTasksOverTime] = useState<TaskOverTime[]>([]);
    const [bugsBySeverity, setBugsBySeverity] = useState<BugBySeverity[]>([]);
    const [projects, setProjects] = useState<ProjectProgress[]>([]);
    const [workload, setWorkload] = useState<DevWorkload[]>([]);

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [overviewRes, tasksRes, bugsRes, projRes, devRes] = await Promise.all([
                    api.get('/analytics/overview'),
                    api.get('/analytics/tasks-over-time'),
                    api.get('/analytics/bugs-by-severity'),
                    api.get('/analytics/project-progress'),
                    api.get('/analytics/developer-workload'),
                ]);
                setOverview(overviewRes.data);
                setTasksOverTime(tasksRes.data);
                setBugsBySeverity(bugsRes.data);
                setProjects(projRes.data);
                setWorkload(devRes.data);
            } catch (err) {
                console.error('Analytics fetch error:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress size={48} />
            </Box>
        );
    }

    const cardSx = {
        p: 3,
        borderRadius: 3,
        background: isDark
            ? 'linear-gradient(135deg, rgba(15,33,55,0.9), rgba(21,42,70,0.9))'
            : '#fff',
        border: isDark ? '1px solid rgba(59,130,246,0.15)' : '1px solid #e2e8f0',
        boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.3)' : '0 1px 8px rgba(0,0,0,0.06)',
    };

    const chartPaperSx = {
        ...cardSx,
        p: 3,
        height: 380,
        display: 'flex',
        flexDirection: 'column' as const,
    };

    const summaryCards = [
        {
            label: 'Total Projects',
            value: overview?.totalProjects ?? 0,
            sub: `${overview?.activeProjects ?? 0} active`,
            icon: <AssessmentIcon sx={{ fontSize: 36 }} />,
            color: '#3b82f6',
        },
        {
            label: 'Completion Rate',
            value: `${overview?.completionRate ?? 0}%`,
            sub: `${overview?.completedTasks ?? 0} / ${overview?.totalTasks ?? 0} tasks`,
            icon: <TrendingUpIcon sx={{ fontSize: 36 }} />,
            color: '#22c55e',
        },
        {
            label: 'Open Bugs',
            value: overview?.openBugs ?? 0,
            sub: `${overview?.totalBugs ?? 0} total`,
            icon: <BugReportIcon sx={{ fontSize: 36 }} />,
            color: '#ef4444',
        },
        {
            label: 'Active Members',
            value: overview?.activeDevs ?? 0,
            sub: 'across projects',
            icon: <GroupIcon sx={{ fontSize: 36 }} />,
            color: '#8b5cf6',
        },
    ];

    const tooltipStyle = {
        backgroundColor: isDark ? '#1e293b' : '#fff',
        border: `1px solid ${isDark ? 'rgba(59,130,246,0.3)' : '#e2e8f0'}`,
        borderRadius: 8,
        color: isDark ? '#e2e8f0' : '#1e293b',
    };

    return (
        <Box>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 3, color: isDark ? '#e2e8f0' : '#1e293b' }}>
                Analytics & Reports
            </Typography>

            {/* Summary Cards */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
                {summaryCards.map((card) => (
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={card.label}>
                        <Paper sx={cardSx}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Box>
                                    <Typography variant="body2" sx={{ opacity: 0.7, mb: 0.5 }}>
                                        {card.label}
                                    </Typography>
                                    <Typography variant="h4" sx={{ fontWeight: 700, color: card.color }}>
                                        {card.value}
                                    </Typography>
                                    <Typography variant="caption" sx={{ opacity: 0.5 }}>
                                        {card.sub}
                                    </Typography>
                                </Box>
                                <Box sx={{ color: card.color, opacity: 0.3 }}>
                                    {card.icon}
                                </Box>
                            </Box>
                        </Paper>
                    </Grid>
                ))}
            </Grid>

            {/* Charts Row */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
                {/* Tasks Over Time */}
                <Grid size={{ xs: 12, md: 8 }}>
                    <Paper sx={chartPaperSx}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                            Tasks Over Time (12 weeks)
                        </Typography>
                        <Box sx={{ flexGrow: 1 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={tasksOverTime}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'} />
                                    <XAxis dataKey="week" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }} />
                                    <YAxis tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }} allowDecimals={false} />
                                    <Tooltip contentStyle={tooltipStyle} />
                                    <Legend />
                                    <Line type="monotone" dataKey="created" stroke="#3b82f6" strokeWidth={2} name="Created" dot={{ r: 4 }} />
                                    <Line type="monotone" dataKey="completed" stroke="#22c55e" strokeWidth={2} name="Completed" dot={{ r: 4 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </Box>
                    </Paper>
                </Grid>

                {/* Bugs by Severity */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Paper sx={chartPaperSx}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                            Bugs by Severity
                        </Typography>
                        <Box sx={{ flexGrow: 1 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={bugsBySeverity}
                                        dataKey="count"
                                        nameKey="severity"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={90}
                                        paddingAngle={5}
                                        label={(entry: any) => `${entry.severity} (${entry.count})`}
                                    >
                                        {bugsBySeverity.map((entry) => (
                                            <Cell key={entry.severity} fill={SEVERITY_COLORS[entry.severity] || '#6b7280'} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={tooltipStyle} />
                                </PieChart>
                            </ResponsiveContainer>
                        </Box>
                    </Paper>
                </Grid>
            </Grid>

            {/* Developer Workload Bar Chart */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12 }}>
                    <Paper sx={{ ...chartPaperSx, height: 400 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                            Developer Workload (Task Distribution)
                        </Typography>
                        <Box sx={{ flexGrow: 1 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={workload.map(d => ({ ...d, todo: d.total - d.completed - d.inProgress }))} layout="vertical" barSize={30}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'} />
                                    <XAxis type="number" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }} allowDecimals={false} />
                                    <YAxis type="category" dataKey="name" width={120} tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }} />
                                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} />
                                    <Legend />
                                    <Bar dataKey="todo" stackId="a" fill="#f59e0b" name="To Do" />
                                    <Bar dataKey="inProgress" stackId="a" fill="#3b82f6" name="In Progress" />
                                    <Bar dataKey="completed" stackId="a" fill="#22c55e" name="Completed" radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </Box>
                    </Paper>
                </Grid>
            </Grid>

            {/* Project Progress Table */}
            <Paper sx={{ ...cardSx, p: 0, overflow: 'hidden' }}>
                <Typography variant="h6" sx={{ fontWeight: 600, p: 3, pb: 1 }}>
                    Project Progress Overview
                </Typography>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 600 }}>Project</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>Progress</TableCell>
                                <TableCell sx={{ fontWeight: 600 }} align="right">Tasks</TableCell>
                                <TableCell sx={{ fontWeight: 600 }} align="right">Bugs</TableCell>
                                <TableCell sx={{ fontWeight: 600 }} align="right">Members</TableCell>
                                <TableCell sx={{ fontWeight: 600 }} align="right">Budget</TableCell>
                                <TableCell sx={{ fontWeight: 600 }} align="right">Spent</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {projects.map((proj) => (
                                <TableRow key={proj.id} hover>
                                    <TableCell>
                                        <Box>
                                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                                {proj.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ opacity: 0.5 }}>
                                                {proj.projectCode}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={proj.status.replace('_', ' ')}
                                            size="small"
                                            sx={{
                                                bgcolor: STATUS_COLORS[proj.status] || '#6b7280',
                                                color: '#fff',
                                                fontWeight: 600,
                                                fontSize: '0.7rem',
                                            }}
                                        />
                                    </TableCell>
                                    <TableCell sx={{ minWidth: 150 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <LinearProgress
                                                variant="determinate"
                                                value={proj.progressPercent}
                                                sx={{
                                                    flexGrow: 1,
                                                    height: 8,
                                                    borderRadius: 4,
                                                    bgcolor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
                                                    '& .MuiLinearProgress-bar': {
                                                        borderRadius: 4,
                                                        background: proj.progressPercent >= 75
                                                            ? '#22c55e'
                                                            : proj.progressPercent >= 40
                                                                ? '#3b82f6'
                                                                : '#f59e0b',
                                                    },
                                                }}
                                            />
                                            <Typography variant="caption" sx={{ minWidth: 35 }}>
                                                {proj.progressPercent}%
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell align="right">{proj._count.tasks}</TableCell>
                                    <TableCell align="right">{proj._count.bugs}</TableCell>
                                    <TableCell align="right">{proj._count.members}</TableCell>
                                    <TableCell align="right">
                                        {proj.budget ? `$${Number(proj.budget).toLocaleString()}` : '—'}
                                    </TableCell>
                                    <TableCell align="right">
                                        ${Number(proj.spentAmount).toLocaleString()}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {projects.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={8} align="center" sx={{ py: 4, opacity: 0.5 }}>
                                        No projects found
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>
        </Box>
    );
};

export default Analytics;
