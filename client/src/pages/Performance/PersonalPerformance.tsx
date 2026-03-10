import React from 'react';
import {
    Box, Typography, Grid, Card, CardContent, Avatar, Chip,
    useTheme, alpha, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, List, ListItem, ListItemIcon, ListItemText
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

// --- MOCK DATA ---
const projectData = [
    { name: 'E-commerce Redesign', time: 45, tasks: 12, bugs: 3 },
    { name: 'Backend API v2', time: 30, tasks: 8, bugs: 5 },
    { name: 'Mobile App MVP', time: 25, tasks: 5, bugs: 1 },
];

const taskData = [
    { id: 1, title: 'Implement Auth Flow', project: 'Backend API v2', priority: 'High', status: 'Completed', time: '12h 30m' },
    { id: 2, title: 'Design System Update', project: 'E-commerce', priority: 'Medium', status: 'In Progress', time: '8h 00m' },
    { id: 3, title: 'Push Notifications', project: 'Mobile App', priority: 'High', status: 'Pending', time: '0h 00m' },
    { id: 4, title: 'Database Migration', project: 'Backend API v2', priority: 'Critical', status: 'Completed', time: '18h 45m' },
];

const bugData = [
    { id: 1, title: 'Login Page Crash', project: 'E-commerce', severity: 'Critical', status: 'Fixed', time: '4h 15m' },
    { id: 2, title: 'Infinite Scroll Bug', project: 'Mobile App', severity: 'Medium', status: 'In Progress', time: '2h 30m' },
    { id: 3, title: 'Payment Gateway Timeout', project: 'Backend API v2', severity: 'High', status: 'Open', time: '0h 00m' },
];

const workHoursData = [
    { day: 'Mon', hours: 7.5 },
    { day: 'Tue', hours: 8.2 },
    { day: 'Wed', hours: 6.8 },
    { day: 'Thu', hours: 9.1 },
    { day: 'Fri', hours: 7.0 },
    { day: 'Sat', hours: 2.5 },
    { day: 'Sun', hours: 0 },
];

const recentActivity = [
    { id: 1, action: 'Logged 3h 30m', target: '"Database Migration"', type: 'time', time: '2 hours ago' },
    { id: 2, action: 'Completed task', target: '"Implement Auth Flow"', type: 'task', time: '4 hours ago' },
    { id: 3, action: 'Fixed bug', target: '"Login Page Crash"', type: 'bug', time: 'Yesterday at 4:30 PM' },
    { id: 4, action: 'Started working on', target: '"Design System Update"', type: 'task', time: 'Yesterday at 10:00 AM' },
];

// --- HELPER COMPONENTS ---
const StatusBadge = ({ status }: { status: string }) => {
    let color: 'success' | 'warning' | 'info' | 'default' = 'default';
    if (['Completed', 'Fixed'].includes(status)) color = 'success';
    if (['In Progress', 'Open'].includes(status)) color = 'info';
    if (status === 'Pending') color = 'warning';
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

const PersonalPerformance: React.FC = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    const cardStyle = {
        bgcolor: isDark ? alpha(theme.palette.background.paper, 0.6) : '#ffffff',
        backdropFilter: 'blur(10px)',
        border: '1px solid',
        borderColor: isDark ? alpha(theme.palette.divider, 0.1) : '#e2e8f0',
        boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.2)' : '0 4px 20px rgba(0,0,0,0.03)',
        borderRadius: 3,
        height: '100%'
    };

    return (
        <Box sx={{ maxWidth: 1400, mx: 'auto', pb: 6 }}>
            {/* Header */}
            <Box mb={4}>
                <Typography variant="h4" fontWeight="800" color="text.primary" gutterBottom>
                    My Performance
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Track your productivity and contributions across tasks, bugs, and projects.
                </Typography>
            </Box>

            {/* SECTION 1: SUMMARY METRICS */}
            <Grid container spacing={3} mb={4}>
                {[
                    { label: 'Total Tasks Assigned', value: '24', icon: <AssignmentIcon />, color: theme.palette.primary.main, bg: alpha(theme.palette.primary.main, 0.1) },
                    { label: 'Tasks Completed', value: '18', icon: <CheckCircleIcon />, color: theme.palette.success.main, bg: alpha(theme.palette.success.main, 0.1) },
                    { label: 'Open Tasks', value: '6', icon: <PendingIcon />, color: theme.palette.warning.main, bg: alpha(theme.palette.warning.main, 0.1) },
                    { label: 'Bugs Fixed', value: '12', icon: <BugReportIcon />, color: theme.palette.error.main, bg: alpha(theme.palette.error.main, 0.1) },
                    { label: 'Total Work Time', value: '104h', icon: <AccessTimeIcon />, color: theme.palette.info.main, bg: alpha(theme.palette.info.main, 0.1) },
                ].map((metric, i) => (
                    <Grid size={{ xs: 12, sm: 6, md: 2.4 }} key={i}>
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
                    </Grid>
                ))}
            </Grid>

            {/* Middle Row: Projects & Activity */}
            <Grid container spacing={3} mb={4}>
                {/* SECTION 2: PROJECT CONTRIBUTION */}
                <Grid size={{ xs: 12, md: 8 }}>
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
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>
                </Grid>

                {/* SECTION 6: PRODUCTIVITY METRICS */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Grid container spacing={3}>
                        {[
                            { title: 'Task Completion Rate', value: '75%', desc: '14% higher than avg', icon: <TrendingUpIcon />, color: 'success' },
                            { title: 'Avg Task Time', value: '4.2h', desc: 'Optimal range', icon: <SpeedIcon />, color: 'primary' },
                            { title: 'Avg Bug Fix Time', value: '1.8h', desc: 'Fast resolution', icon: <TimerIcon />, color: 'info' }
                        ].map((metric, i) => (
                            <Grid size={{ xs: 12 }} key={i}>
                                <Card sx={{ ...cardStyle, bgcolor: isDark ? alpha((theme.palette as any)[metric.color].main, 0.05) : alpha((theme.palette as any)[metric.color].main, 0.02) }}>
                                    <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                                        <Avatar sx={{ bgcolor: alpha((theme.palette as any)[metric.color].main, 0.1), color: `${metric.color}.main` }}>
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
                            </Grid>
                        ))}
                    </Grid>
                </Grid>
            </Grid>

            {/* Bottom Row: Tables & Chart */}
            <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 8 }}>
                    {/* SECTION 3: TASK PERFORMANCE */}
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
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </CardContent>
                    </Card>

                    {/* SECTION 4: BUG PERFORMANCE */}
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
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                    {/* SECTION 5: WORK TIME ANALYTICS */}
                    <Card sx={{ ...cardStyle, mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                            <Typography variant="h6" fontWeight="bold" mb={1}>Work Hours Over Time</Typography>
                            <Typography variant="body2" color="text.secondary" mb={3}>Total hours logged this week: <strong>41.1h</strong></Typography>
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

                    {/* SECTION 7: RECENT WORK ACTIVITY */}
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
                                                    <strong>{activity.action}</strong> on {activity.target}
                                                </Typography>
                                            }
                                            secondary={activity.time}
                                            secondaryTypographyProps={{ fontSize: '0.75rem', mt: 0.5 }}
                                        />
                                    </ListItem>
                                ))}
                            </List>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Box>
    );
};

export default PersonalPerformance;
