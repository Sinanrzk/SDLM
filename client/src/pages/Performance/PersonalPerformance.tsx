import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Grid, Card, CardContent, Avatar, Chip,
    useTheme, alpha, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, List, ListItem, ListItemIcon, ListItemText,
    Fade, Skeleton, Alert, ToggleButtonGroup, ToggleButton
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BugReportIcon from '@mui/icons-material/BugReport';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingIcon from '@mui/icons-material/Pending';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SpeedIcon from '@mui/icons-material/Speed';
import TimerIcon from '@mui/icons-material/Timer';
import HistoryIcon from '@mui/icons-material/History';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
    AreaChart, Area
} from 'recharts';
import api from '../../services/api';
import axios from 'axios';
import { isQARole } from '../../constants/roles';

interface PerformanceData {
    summary: {
        totalTasksAssigned: number;
        tasksCompleted: number;
        openTasks: number;
        bugsFixed: number;
        bugsReported?: number;
        bugsVerified?: number;
        role?: string;
        totalWorkTime: string;
    };
    projectData: { name: string; tasks: number; bugs: number; time: number }[];
    taskData: { id: string; title: string; project: string; priority: string; status: string; time: string }[];
    bugData: { id: string; title: string; project: string; severity: string; status: string; time: string }[];
    workHoursData: { day: string; hours: number }[];
    weekTotalHours: number;
    productivity: {
        completionRate: string;
        avgTaskTime: string;
        avgBugFixTime: string;
    };
    recentActivity: { id: string; action: string; target: string; type: string; time: string }[];
}

// --- HELPER COMPONENTS ---
const StatusBadge = ({ status }: { status: string }) => {
    let color: 'success' | 'warning' | 'info' | 'default' = 'default';
    if (['Completed', 'Fixed', 'Resolved', 'Verified', 'Closed'].includes(status)) color = 'success';
    if (['In Progress', 'In Review', 'Open'].includes(status)) color = 'info';
    if (['Pending', 'Todo'].includes(status)) color = 'warning';
    return <Chip label={status} color={color} size="small" variant="outlined" sx={{ fontWeight: 'bold' }} />;
};

const PriorityBadge = ({ priority }: { priority: string }) => {
    let color: 'error' | 'warning' | 'info' | 'success' | 'default' = 'default';
    if (priority === 'Critical') color = 'error';
    if (priority === 'High') color = 'warning';
    if (priority === 'Medium') color = 'info';
    if (priority === 'Low') color = 'success';
    return <Chip label={priority} color={color} size="small" sx={{ fontWeight: 'bold' }} />;
};

interface PersonalPerformanceProps {
    userId?: string; // If provided, fetches that user's data (for MemberPerformance view)
}

const PersonalPerformance: React.FC<PersonalPerformanceProps> = ({ userId }) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const [data, setData] = useState<PerformanceData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [timeRange, setTimeRange] = useState<'week' | 'month'>('week');

    useEffect(() => {
        const controller = new AbortController();
        const fetchData = async () => {
            try {
                setLoading(true);
                const url = userId
                    ? `/performance/personal?userId=${userId}`
                    : '/performance/personal';
                const res = await api.get(url, { signal: controller.signal });
                setData(res.data);
            } catch (err) {
                if (!axios.isCancel(err)) {
                    setError('Failed to load performance data. Please try again.');
                    console.error('Failed to fetch personal performance:', err);
                }
            } finally {
                setLoading(false);
            }
        };
        fetchData();
        return () => controller.abort();
    }, [userId]);

    const cardStyle = {
        bgcolor: isDark ? alpha(theme.palette.background.paper, 0.4) : alpha('#ffffff', 0.8),
        backdropFilter: 'blur(20px)',
        border: '1px solid',
        borderColor: isDark ? alpha(theme.palette.divider, 0.1) : alpha(theme.palette.divider, 0.4),
        boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.3)' : '0 8px 32px rgba(0,0,0,0.05)',
        borderRadius: 4,
        height: '100%',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        overflow: 'hidden' as const,
        '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary?.main || theme.palette.info.main})`,
            opacity: 0,
            transition: 'opacity 0.3s ease'
        },
        '&:hover': {
            transform: 'translateY(-6px)',
            boxShadow: isDark ? '0 12px 40px rgba(0,0,0,0.4)' : '0 12px 40px rgba(0,0,0,0.1)',
            borderColor: isDark ? alpha(theme.palette.primary.main, 0.3) : alpha(theme.palette.primary.main, 0.2),
            '&::before': { opacity: 1 }
        }
    };

    if (loading) {
        return (
            <Box sx={{ width: '100%', pb: 4 }}>
                <Box
                    sx={{
                        display: 'grid',
                        gap: 2.5,
                        mb: 3,
                        gridTemplateColumns: {
                            xs: '1fr',
                            sm: 'repeat(2, minmax(0, 1fr))',
                            md: 'repeat(3, minmax(0, 1fr))',
                            lg: 'repeat(5, minmax(0, 1fr))',
                        },
                    }}
                >
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} variant="rectangular" height={124} sx={{ borderRadius: 4 }} />
                    ))}
                </Box>
                <Grid container spacing={3} mb={3}>
                    <Grid size={{ xs: 12, lg: 8 }}>
                        <Skeleton variant="rectangular" height={340} sx={{ borderRadius: 4 }} />
                    </Grid>
                    <Grid size={{ xs: 12, lg: 4 }}>
                        <Box display="flex" flexDirection="column" gap={2} height="100%">
                            {[1, 2, 3].map((i) => (
                                <Skeleton key={i} variant="rectangular" height={100} sx={{ borderRadius: 4, flex: 1 }} />
                            ))}
                        </Box>
                    </Grid>
                </Grid>
                <Grid container spacing={3} mb={3}>
                    <Grid size={{ xs: 12, lg: 6 }}>
                        <Skeleton variant="rectangular" height={300} sx={{ borderRadius: 4 }} />
                    </Grid>
                    <Grid size={{ xs: 12, lg: 6 }}>
                        <Skeleton variant="rectangular" height={300} sx={{ borderRadius: 4 }} />
                    </Grid>
                </Grid>
            </Box>
        );
    }

    if (!data) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
                <Typography color="text.secondary">Failed to load performance data.</Typography>
            </Box>
        );
    }

    const { summary, projectData, taskData, bugData, workHoursData, weekTotalHours, productivity, recentActivity } = data;
    const isTester = isQARole(summary.role);

    return (
        <Fade in timeout={500}>
            <Box sx={{ width: '100%', pb: 4 }}>
                {error && (
                    <Alert severity="error" sx={{ mb: 3 }}>
                        {error}
                    </Alert>
                )}
                {/* Header */}
                {!userId && (
                    <Box mb={3}>
                        <Typography
                            variant="h4"
                            fontWeight="800"
                            gutterBottom
                            sx={{
                                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.info.main} 100%)`,
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                display: 'inline-block'
                            }}
                        >
                            My Performance
                        </Typography>
                        <Typography variant="body1" color="text.secondary" fontWeight="400">
                            Track your productivity and contributions across tasks, bugs, and projects.
                        </Typography>
                    </Box>
                )}

                {/* SECTION 1: SUMMARY METRICS */}
                <Box
                    sx={{
                        display: 'grid',
                        gap: 2.5,
                        mb: 3,
                        gridTemplateColumns: {
                            xs: '1fr',
                            sm: 'repeat(2, minmax(0, 1fr))',
                            md: 'repeat(3, minmax(0, 1fr))',
                            lg: 'repeat(5, minmax(0, 1fr))',
                        },
                    }}
                >
                    {(isTester
                        ? [
                            { label: 'Total Tasks Assigned', value: String(summary.totalTasksAssigned), icon: <AssignmentIcon />, color: theme.palette.primary.main, bg: alpha(theme.palette.primary.main, 0.1) },
                            { label: 'Tasks Completed', value: String(summary.tasksCompleted), icon: <CheckCircleIcon />, color: theme.palette.success.main, bg: alpha(theme.palette.success.main, 0.1) },
                            { label: 'Open Tasks', value: String(summary.openTasks), icon: <PendingIcon />, color: theme.palette.warning.main, bg: alpha(theme.palette.warning.main, 0.1) },
                            { label: 'Bugs Reported', value: String(summary.bugsReported ?? 0), icon: <BugReportIcon />, color: theme.palette.error.main, bg: alpha(theme.palette.error.main, 0.1) },
                            { label: 'Bugs Verified', value: String(summary.bugsVerified ?? 0), icon: <CheckCircleIcon />, color: theme.palette.info.main, bg: alpha(theme.palette.info.main, 0.1) },
                        ]
                        : [
                            { label: 'Total Tasks Assigned', value: String(summary.totalTasksAssigned), icon: <AssignmentIcon />, color: theme.palette.primary.main, bg: alpha(theme.palette.primary.main, 0.1) },
                            { label: 'Tasks Completed', value: String(summary.tasksCompleted), icon: <CheckCircleIcon />, color: theme.palette.success.main, bg: alpha(theme.palette.success.main, 0.1) },
                            { label: 'Open Tasks', value: String(summary.openTasks), icon: <PendingIcon />, color: theme.palette.warning.main, bg: alpha(theme.palette.warning.main, 0.1) },
                            { label: 'Bugs Fixed', value: String(summary.bugsFixed), icon: <BugReportIcon />, color: theme.palette.error.main, bg: alpha(theme.palette.error.main, 0.1) },
                            { label: 'Total Work Time', value: summary.totalWorkTime, icon: <AccessTimeIcon />, color: theme.palette.info.main, bg: alpha(theme.palette.info.main, 0.1) },
                        ]
                    ).map((metric, i) => (
                        <Fade in timeout={520 + i * 60} key={i}>
                            <Card sx={{ ...cardStyle, minWidth: 0 }}>
                                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                                        <Avatar sx={{ bgcolor: metric.bg, color: metric.color, width: 40, height: 40, boxShadow: `0 4px 12px ${alpha(metric.color, 0.3)}` }}>
                                            {metric.icon}
                                        </Avatar>
                                    </Box>
                                    <Typography variant="h4" fontWeight="800" mb={1} sx={{ letterSpacing: '-0.5px' }}>
                                        {metric.value}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" fontWeight={600} noWrap>
                                        {metric.label}
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Fade>
                    ))}
                </Box>

                {/* Middle Row: Projects & Productivity Metrics */}
                <Grid container spacing={3} mb={3} alignItems="stretch">
                    {/* SECTION 2: PROJECT CONTRIBUTION */}
                    <Grid size={{ xs: 12, lg: 8 }} sx={{ minWidth: 0 }}>
                        <Fade in timeout={650}>
                            <Card sx={cardStyle}>
                                <CardContent sx={{ p: 3 }}>
                                    <Typography variant="h6" fontWeight="bold" mb={3}>Project Contribution</Typography>
                                    <Grid container spacing={3}>
                                        <Grid size={{ xs: 12, md: 5 }} sx={{ minWidth: 0 }}>
                                            <Box height={300}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={projectData} layout="vertical" margin={{ top: 5, right: 24, left: 10, bottom: 5 }}>
                                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? '#333' : '#eee'} />
                                                        <XAxis type="number" stroke={isDark ? '#888' : '#666'} />
                                                        <YAxis dataKey="name" type="category" width={110} stroke={isDark ? '#888' : '#666'} tick={{ fontSize: 12 }} />
                                                        <RechartsTooltip cursor={{ fill: isDark ? '#333' : '#f5f5f5' }} contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderRadius: 8, border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                                        <Bar dataKey="time" name="Hours Spent" fill={theme.palette.primary.main} radius={[0, 4, 4, 0]} barSize={20} />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </Box>
                                        </Grid>
                                        <Grid size={{ xs: 12, md: 7 }} sx={{ minWidth: 0 }}>
                                            <TableContainer sx={{ overflowX: 'auto' }}>
                                                <Table size="small">
                                                    <TableHead>
                                                        <TableRow>
                                                            <TableCell sx={{ fontWeight: 'bold' }}>Project Name</TableCell>
                                                            <TableCell align="center" sx={{ fontWeight: 'bold' }}>Tasks</TableCell>
                                                            <TableCell align="center" sx={{ fontWeight: 'bold' }}>Bugs</TableCell>
                                                            <TableCell align="right" sx={{ fontWeight: 'bold' }}>Time</TableCell>
                                                        </TableRow>
                                                    </TableHead>
                                                    <TableBody>
                                                        {projectData.map((row) => (
                                                            <TableRow key={row.name} hover>
                                                                <TableCell sx={{ fontWeight: 500 }}>{row.name}</TableCell>
                                                                <TableCell align="center">{row.tasks}</TableCell>
                                                                <TableCell align="center">{row.bugs}</TableCell>
                                                                <TableCell align="right" sx={{ fontWeight: 'bold', color: theme.palette.primary.main }}>{row.time}h</TableCell>
                                                            </TableRow>
                                                        ))}
                                                        {projectData.length === 0 && (
                                                            <TableRow>
                                                                <TableCell colSpan={4} align="center" sx={{ color: 'text.secondary', py: 3 }}>No project data yet</TableCell>
                                                            </TableRow>
                                                        )}
                                                    </TableBody>
                                                </Table>
                                            </TableContainer>
                                        </Grid>
                                    </Grid>
                                </CardContent>
                            </Card>
                        </Fade>
                    </Grid>

                    {/* SECTION 6: PRODUCTIVITY METRICS */}
                    <Grid size={{ xs: 12, lg: 4 }} sx={{ minWidth: 0 }}>
                        <Box display="flex" flexDirection="column" gap={2.5} height="100%">
                            {[
                                { title: 'Task Completion Rate', value: productivity.completionRate, desc: summary.tasksCompleted > 0 ? `${summary.tasksCompleted} of ${summary.totalTasksAssigned} tasks` : 'No tasks yet', icon: <TrendingUpIcon />, color: 'success' },
                                { title: 'Avg Task Time', value: productivity.avgTaskTime, desc: 'Per completed task', icon: <SpeedIcon />, color: 'primary' },
                                ...(isTester ? [] : [{ title: 'Avg Bug Fix Time', value: productivity.avgBugFixTime, desc: 'Per resolved bug', icon: <TimerIcon />, color: 'info' }])
                            ].map((metric, i) => (
                                <Box key={i} sx={{ display: 'flex', flex: 1 }}>
                                    <Fade in timeout={700 + i * 80}>
                                        <Card sx={{ ...cardStyle, width: '100%' }}>
                                            <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', alignItems: 'center', gap: 2 }}>
                                                <Avatar sx={{
                                                    bgcolor: alpha((theme.palette as unknown as Record<string, { main: string }>)[metric.color].main, 0.1),
                                                    color: `${metric.color}.main`,
                                                    width: 44,
                                                    height: 44
                                                }}>
                                                    {metric.icon}
                                                </Avatar>
                                                <Box>
                                                    <Typography variant="body2" color="text.secondary" fontWeight="bold" sx={{ display: 'block', mb: 0.5 }}>{metric.title}</Typography>
                                                    <Box display="flex" alignItems="baseline" gap={1} flexWrap="wrap">
                                                        <Typography variant="h5" fontWeight="800" color={`${metric.color}.main`} sx={{ letterSpacing: '-0.5px' }}>{metric.value}</Typography>
                                                        <Typography variant="caption" color="text.secondary" fontWeight="500">{metric.desc}</Typography>
                                                    </Box>
                                                </Box>
                                            </CardContent>
                                        </Card>
                                    </Fade>
                                </Box>
                            ))}
                        </Box>
                    </Grid>
                </Grid>

                {/* Row 3: Task & Bug Performance evenly side by side */}
                <Grid container spacing={3} mb={3} alignItems="stretch">
                    <Grid size={{ xs: 12, lg: isTester ? 12 : 6 }} sx={{ minWidth: 0 }}>
                        <Fade in timeout={750}>
                            <Card sx={cardStyle}>
                                <CardContent sx={{ p: 3 }}>
                                    <Typography variant="subtitle1" fontWeight="bold" mb={2} display="flex" alignItems="center" gap={1.5}>
                                        <Avatar sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1), color: theme.palette.primary.main, width: 32, height: 32 }}>
                                            <AssignmentIcon fontSize="small" />
                                        </Avatar>
                                        Task Performance
                                    </Typography>
                                    <TableContainer sx={{ overflowX: 'auto' }}>
                                        <Table size="small" sx={{ '& .MuiTableCell-root': { py: 1.5, borderBottom: `1px solid ${isDark ? alpha('#fff', 0.05) : alpha('#000', 0.05)}` } }}>
                                            <TableHead>
                                                <TableRow sx={{ bgcolor: isDark ? alpha(theme.palette.background.default, 0.4) : alpha(theme.palette.primary.light, 0.1) }}>
                                                    <TableCell sx={{ fontWeight: 'bold', borderTopLeftRadius: 8, borderBottomLeftRadius: 8 }}>Title</TableCell>
                                                    <TableCell sx={{ fontWeight: 'bold' }}>Project</TableCell>
                                                    <TableCell sx={{ fontWeight: 'bold' }}>Priority</TableCell>
                                                    <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 'bold', borderTopRightRadius: 8, borderBottomRightRadius: 8 }}>Time Spent</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {taskData.map((task) => (
                                                    <TableRow key={task.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                                                        <TableCell sx={{ fontWeight: 600 }}>{task.title}</TableCell>
                                                        <TableCell sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>{task.project}</TableCell>
                                                        <TableCell><PriorityBadge priority={task.priority} /></TableCell>
                                                        <TableCell><StatusBadge status={task.status} /></TableCell>
                                                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 'bold', fontSize: '0.875rem' }}>{task.time}</TableCell>
                                                    </TableRow>
                                                ))}
                                                {taskData.length === 0 && (
                                                    <TableRow>
                                                        <TableCell colSpan={5}>
                                                            <Box py={5} display="flex" flexDirection="column" alignItems="center" gap={2}>
                                                                <AssignmentIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                                                                <Typography color="text.secondary">No tasks assigned yet</Typography>
                                                            </Box>
                                                        </TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </CardContent>
                            </Card>
                        </Fade>
                    </Grid>

                    {!isTester && (
                        <Grid size={{ xs: 12, lg: 6 }} sx={{ minWidth: 0 }}>
                            <Fade in timeout={820}>
                                <Card sx={cardStyle}>
                                    <CardContent sx={{ p: 3 }}>
                                        <Typography variant="subtitle1" fontWeight="bold" mb={2} display="flex" alignItems="center" gap={1.5}>
                                            <Avatar sx={{ bgcolor: alpha(theme.palette.error.main, 0.1), color: theme.palette.error.main, width: 32, height: 32 }}>
                                                <BugReportIcon fontSize="small" />
                                            </Avatar>
                                            Bug Performance
                                        </Typography>
                                        <TableContainer sx={{ overflowX: 'auto' }}>
                                            <Table size="small" sx={{ '& .MuiTableCell-root': { py: 1.5, borderBottom: `1px solid ${isDark ? alpha('#fff', 0.05) : alpha('#000', 0.05)}` } }}>
                                                <TableHead>
                                                    <TableRow sx={{ bgcolor: isDark ? alpha(theme.palette.background.default, 0.4) : alpha(theme.palette.error.light, 0.1) }}>
                                                        <TableCell sx={{ fontWeight: 'bold', borderTopLeftRadius: 8, borderBottomLeftRadius: 8 }}>Bug Title</TableCell>
                                                        <TableCell sx={{ fontWeight: 'bold' }}>Project</TableCell>
                                                        <TableCell sx={{ fontWeight: 'bold' }}>Severity</TableCell>
                                                        <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                                                        <TableCell align="right" sx={{ fontWeight: 'bold', borderTopRightRadius: 8, borderBottomRightRadius: 8 }}>Time Spent</TableCell>
                                                    </TableRow>
                                                </TableHead>
                                                <TableBody>
                                                    {bugData.map((bug) => (
                                                        <TableRow key={bug.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                                                            <TableCell sx={{ fontWeight: 600 }}>{bug.title}</TableCell>
                                                            <TableCell sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>{bug.project}</TableCell>
                                                            <TableCell><PriorityBadge priority={bug.severity} /></TableCell>
                                                            <TableCell><StatusBadge status={bug.status} /></TableCell>
                                                            <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 'bold', fontSize: '0.875rem' }}>{bug.time}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                    {bugData.length === 0 && (
                                                        <TableRow>
                                                            <TableCell colSpan={5}>
                                                                <Box py={5} display="flex" flexDirection="column" alignItems="center" gap={2}>
                                                                    <BugReportIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                                                                    <Typography color="text.secondary">No bugs assigned yet</Typography>
                                                                </Box>
                                                            </TableCell>
                                                        </TableRow>
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </TableContainer>
                                    </CardContent>
                                </Card>
                            </Fade>
                        </Grid>
                    )}
                </Grid>

                {/* Row 4: Work Hours Over Time & Recent Activity evenly side by side */}
                <Grid container spacing={3} alignItems="stretch">
                    <Grid size={{ xs: 12, lg: 6 }} sx={{ minWidth: 0 }}>
                        <Fade in timeout={780}>
                            <Card sx={cardStyle}>
                                <CardContent sx={{ p: 3 }}>
                                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={1.5} mb={2}>
                                        <Box>
                                            <Typography variant="h6" fontWeight="bold" mb={0.5}>Work Hours Over Time</Typography>
                                            <Typography variant="body2" color="text.secondary">Total hours logged this {timeRange}: <strong>{timeRange === 'week' ? weekTotalHours : 0}h</strong></Typography>
                                        </Box>
                                        <ToggleButtonGroup
                                            size="small"
                                            value={timeRange}
                                            exclusive
                                            onChange={(_, newValue) => newValue && setTimeRange(newValue)}
                                        >
                                            <ToggleButton value="week">This Week</ToggleButton>
                                            <ToggleButton value="month">This Month</ToggleButton>
                                        </ToggleButtonGroup>
                                    </Box>
                                    <Box height={280}>
                                        {timeRange === 'month' ? (
                                            <Box height="100%" display="flex" alignItems="center" justifyContent="center">
                                                <Typography color="text.secondary">Monthly view coming soon</Typography>
                                            </Box>
                                        ) : (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={workHoursData} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
                                                    <defs>
                                                        <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor={theme.palette.primary.main} stopOpacity={0.3} />
                                                            <stop offset="95%" stopColor={theme.palette.primary.main} stopOpacity={0} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#333' : '#eee'} />
                                                    <XAxis dataKey="day" stroke={isDark ? '#888' : '#666'} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                                                    <YAxis stroke={isDark ? '#888' : '#666'} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                                                    <RechartsTooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderRadius: 8, border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                                    <Area type="monotone" dataKey="hours" stroke={theme.palette.primary.main} strokeWidth={3} fillOpacity={1} fill="url(#colorHours)" />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        )}
                                    </Box>
                                </CardContent>
                            </Card>
                        </Fade>
                    </Grid>

                    <Grid size={{ xs: 12, lg: 6 }} sx={{ minWidth: 0 }}>
                        <Fade in timeout={840}>
                            <Card sx={cardStyle}>
                                <CardContent sx={{ p: 3 }}>
                                    <Typography variant="h6" fontWeight="bold" mb={2} display="flex" alignItems="center" gap={1}>
                                        <HistoryIcon /> Recent Work Activity
                                    </Typography>
                                    <List disablePadding>
                                        {recentActivity.map((activity, index) => (
                                            <ListItem key={activity.id} disableGutters sx={{ py: 2, borderBottom: index < recentActivity.length - 1 ? `1px dashed ${isDark ? '#333' : '#eee'}` : 'none' }}>
                                                <ListItemIcon sx={{ minWidth: 40 }}>
                                                    <Avatar sx={{
                                                        width: 32, height: 32,
                                                        bgcolor: activity.type === 'time' ? alpha(theme.palette.info.main, 0.1) : activity.type === 'bug' ? alpha(theme.palette.error.main, 0.1) : alpha(theme.palette.success.main, 0.1),
                                                        color: activity.type === 'time' ? theme.palette.info.main : activity.type === 'bug' ? theme.palette.error.main : theme.palette.success.main
                                                    }}>
                                                        {activity.type === 'time' ? <AccessTimeIcon fontSize="small" /> : activity.type === 'bug' ? <BugReportIcon fontSize="small" /> : <CheckCircleIcon fontSize="small" />}
                                                    </Avatar>
                                                </ListItemIcon>
                                                <ListItemText
                                                    primary={
                                                        <Typography variant="body2">
                                                            {activity.action}{activity.target ? ` on ${activity.target}` : ''}
                                                        </Typography>
                                                    }
                                                    secondary={activity.time}
                                                    secondaryTypographyProps={{ fontSize: '0.75rem', mt: 0.5 }}
                                                />
                                            </ListItem>
                                        ))}
                                        {recentActivity.length === 0 && (
                                            <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>No recent activity</Typography>
                                        )}
                                    </List>
                                </CardContent>
                            </Card>
                        </Fade>
                    </Grid>
                </Grid>
            </Box>
        </Fade>
    );
};

export default PersonalPerformance;
