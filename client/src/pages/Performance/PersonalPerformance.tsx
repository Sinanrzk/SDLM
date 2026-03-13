import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Grid, Card, CardContent, Avatar, Chip,
    useTheme, alpha, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, List, ListItem, ListItemIcon, ListItemText,
    CircularProgress, Fade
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

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const url = userId
                    ? `/performance/personal?userId=${userId}`
                    : '/performance/personal';
                const res = await api.get(url);
                setData(res.data);
            } catch (err) {
                console.error('Failed to fetch personal performance:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [userId]);

    const cardStyle = {
        bgcolor: isDark ? alpha(theme.palette.background.paper, 0.6) : '#ffffff',
        backdropFilter: 'blur(10px)',
        border: '1px solid',
        borderColor: isDark ? alpha(theme.palette.divider, 0.1) : '#e2e8f0',
        boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.2)' : '0 4px 20px rgba(0,0,0,0.03)',
        borderRadius: 3,
        height: '100%'
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
                <CircularProgress />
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
    const isTester = summary.role === 'TESTER';

    return (
        <Fade in timeout={500}>
            <Box sx={{ maxWidth: 1400, mx: 'auto', pb: 6 }}>
                {/* Header */}
                {!userId && (
                    <Box mb={4}>
                        <Typography variant="h4" fontWeight="800" color="text.primary" gutterBottom>
                            My Performance
                        </Typography>
                        <Typography variant="body1" color="text.secondary">
                            Track your productivity and contributions across tasks, bugs, and projects.
                        </Typography>
                    </Box>
                )}

                {/* SECTION 1: SUMMARY METRICS */}
                <Grid container spacing={3} mb={4}>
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
                        <Grid size={{ xs: 12, sm: 6, md: 2.4 }} key={i}>
                            <Fade in timeout={520 + i * 60}>
                                <Card sx={{ ...cardStyle, transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-4px)' } }}>
                                    <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                                        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                                            <Avatar sx={{ bgcolor: metric.bg, color: metric.color, width: 40, height: 40 }}>
                                                {metric.icon}
                                            </Avatar>
                                        </Box>
                                        <Typography variant="h4" fontWeight="800" mb={0.5}>
                                            {metric.value}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                            {metric.label}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Fade>
                        </Grid>
                    ))}
                </Grid>

                {/* Middle Row: Projects & Activity */}
                <Grid container spacing={3} mb={4}>
                    {/* SECTION 2: PROJECT CONTRIBUTION */}
                    <Grid size={{ xs: 12, md: 8 }}>
                        <Fade in timeout={650}>
                            <Card sx={cardStyle}>
                                <CardContent sx={{ p: 3 }}>
                                    <Typography variant="h6" fontWeight="bold" mb={3}>Project Contribution</Typography>
                                    <Grid container spacing={4}>
                                        <Grid size={{ xs: 12, md: 5 }}>
                                            <Box height={280}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={projectData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? '#333' : '#eee'} />
                                                        <XAxis type="number" stroke={isDark ? '#888' : '#666'} />
                                                        <YAxis dataKey="name" type="category" width={100} stroke={isDark ? '#888' : '#666'} tick={{ fontSize: 12 }} />
                                                        <RechartsTooltip cursor={{ fill: isDark ? '#333' : '#f5f5f5' }} contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderRadius: 8, border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                                        <Bar dataKey="time" name="Hours Spent" fill={theme.palette.primary.main} radius={[0, 4, 4, 0]} barSize={20} />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </Box>
                                        </Grid>
                                        <Grid size={{ xs: 12, md: 7 }}>
                                            <TableContainer>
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
                    <Grid size={{ xs: 12, md: 4 }}>
                        <Grid container spacing={3}>
                            {[
                            { title: 'Task Completion Rate', value: productivity.completionRate, desc: summary.tasksCompleted > 0 ? `${summary.tasksCompleted} of ${summary.totalTasksAssigned} tasks` : 'No tasks yet', icon: <TrendingUpIcon />, color: 'success' },
                            { title: 'Avg Task Time', value: productivity.avgTaskTime, desc: 'Per completed task', icon: <SpeedIcon />, color: 'primary' },
                            { title: 'Avg Bug Fix Time', value: productivity.avgBugFixTime, desc: 'Per resolved bug', icon: <TimerIcon />, color: 'info' }
                        ].map((metric, i) => (
                            <Grid size={{ xs: 12 }} key={i}>
                                <Fade in timeout={700 + i * 80}>
                                    <Card sx={{ ...cardStyle, bgcolor: isDark ? alpha((theme.palette as unknown as Record<string, { main: string }>)[metric.color].main, 0.05) : alpha((theme.palette as unknown as Record<string, { main: string }>)[metric.color].main, 0.02) }}>
                                        <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                                            <Avatar sx={{ bgcolor: alpha((theme.palette as unknown as Record<string, { main: string }>)[metric.color].main, 0.1), color: `${metric.color}.main` }}>
                                                {metric.icon}
                                            </Avatar>
                                            <Box>
                                                <Typography variant="body2" color="text.secondary" fontWeight="bold">{metric.title}</Typography>
                                                <Box display="flex" alignItems="baseline" gap={1}>
                                                    <Typography variant="h5" fontWeight="900" color={`${metric.color}.main`}>{metric.value}</Typography>
                                                    <Typography variant="caption" color="text.secondary">{metric.desc}</Typography>
                                                </Box>
                                            </Box>
                                        </CardContent>
                                    </Card>
                                </Fade>
                            </Grid>
                        ))}
                        </Grid>
                    </Grid>
                </Grid>

                {/* Bottom Row: Tables & Chart */}
                <Grid container spacing={3}>
                    <Grid size={{ xs: 12, md: 8 }}>
                        {/* SECTION 3: TASK PERFORMANCE */}
                        <Fade in timeout={750}>
                            <Card sx={{ ...cardStyle, mb: 3 }}>
                                <CardContent sx={{ p: 3 }}>
                                    <Typography variant="h6" fontWeight="bold" mb={2} display="flex" alignItems="center" gap={1}>
                                        <AssignmentIcon color="primary" /> Task Performance
                                    </Typography>
                                    <TableContainer>
                                        <Table size="medium">
                                            <TableHead>
                                                <TableRow sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
                                                    <TableCell>Title</TableCell>
                                                    <TableCell>Project</TableCell>
                                                    <TableCell>Priority</TableCell>
                                                    <TableCell>Status</TableCell>
                                                    <TableCell align="right">Time Spent</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {taskData.map((task) => (
                                                    <TableRow key={task.id} hover>
                                                        <TableCell sx={{ fontWeight: 500 }}>{task.title}</TableCell>
                                                        <TableCell sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>{task.project}</TableCell>
                                                        <TableCell><PriorityBadge priority={task.priority} /></TableCell>
                                                        <TableCell><StatusBadge status={task.status} /></TableCell>
                                                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{task.time}</TableCell>
                                                    </TableRow>
                                                ))}
                                                {taskData.length === 0 && (
                                                    <TableRow>
                                                        <TableCell colSpan={5} align="center" sx={{ color: 'text.secondary', py: 3 }}>No tasks assigned yet</TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </CardContent>
                            </Card>
                        </Fade>

                        {/* SECTION 4: BUG PERFORMANCE */}
                        <Fade in timeout={820}>
                            <Card sx={cardStyle}>
                                <CardContent sx={{ p: 3 }}>
                                    <Typography variant="h6" fontWeight="bold" mb={2} display="flex" alignItems="center" gap={1}>
                                        <BugReportIcon color="error" /> Bug Performance
                                    </Typography>
                                    <TableContainer>
                                        <Table size="medium">
                                            <TableHead>
                                                <TableRow sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
                                                    <TableCell>Bug Title</TableCell>
                                                    <TableCell>Project</TableCell>
                                                    <TableCell>Severity</TableCell>
                                                    <TableCell>Status</TableCell>
                                                    <TableCell align="right">Time Spent</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {bugData.map((bug) => (
                                                    <TableRow key={bug.id} hover>
                                                        <TableCell sx={{ fontWeight: 500 }}>{bug.title}</TableCell>
                                                        <TableCell sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>{bug.project}</TableCell>
                                                        <TableCell><PriorityBadge priority={bug.severity} /></TableCell>
                                                        <TableCell><StatusBadge status={bug.status} /></TableCell>
                                                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{bug.time}</TableCell>
                                                    </TableRow>
                                                ))}
                                                {bugData.length === 0 && (
                                                    <TableRow>
                                                        <TableCell colSpan={5} align="center" sx={{ color: 'text.secondary', py: 3 }}>No bugs assigned yet</TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </CardContent>
                            </Card>
                        </Fade>
                    </Grid>

                    <Grid size={{ xs: 12, md: 4 }}>
                        {/* SECTION 5: WORK TIME ANALYTICS */}
                        <Fade in timeout={780}>
                            <Card sx={{ ...cardStyle, mb: 3 }}>
                                <CardContent sx={{ p: 3 }}>
                                    <Typography variant="h6" fontWeight="bold" mb={1}>Work Hours Over Time</Typography>
                                    <Typography variant="body2" color="text.secondary" mb={3}>Total hours logged this week: <strong>{weekTotalHours}h</strong></Typography>
                                    <Box height={220}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={workHoursData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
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
                                    </Box>
                                </CardContent>
                            </Card>
                        </Fade>

                        {/* SECTION 7: RECENT WORK ACTIVITY */}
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
