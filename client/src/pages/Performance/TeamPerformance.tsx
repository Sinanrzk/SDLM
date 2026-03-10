import React from 'react';
import {
    Box, Typography, Grid, Card, CardContent, Avatar, Button,
    useTheme, alpha, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BugReportIcon from '@mui/icons-material/BugReport';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useNavigate } from 'react-router-dom';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';

// --- MOCK DATA ---
const teamData = [
    { id: '1', name: 'John Doe', role: 'Developer', tasksCompleted: 14, bugsFixed: 5, timeLogged: 32.5, score: 92 },
    { id: '2', name: 'Jane Smith', role: 'Developer', tasksCompleted: 18, bugsFixed: 2, timeLogged: 41.0, score: 88 },
    { id: '3', name: 'Alice Cooper', role: 'Tester', tasksCompleted: 5, bugsFixed: 12, timeLogged: 36.5, score: 95 },
    { id: '4', name: 'Bob Brown', role: 'Developer', tasksCompleted: 10, bugsFixed: 8, timeLogged: 29.0, score: 81 },
];

const workDistributionData = [
    { name: 'John D.', hours: 32.5 },
    { name: 'Jane S.', hours: 41.0 },
    { name: 'Alice C.', hours: 36.5 },
    { name: 'Bob B.', hours: 29.0 },
];

const TeamPerformance: React.FC = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const navigate = useNavigate();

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
                    Team Performance Insights
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Monitor productivity and contributions of all team members.
                </Typography>
            </Box>

            {/* SECTION 1: TEAM SUMMARY METRICS */}
            <Grid container spacing={3} mb={4}>
                {[
                    { label: 'Total Team Members', value: '4', icon: <PeopleIcon />, color: theme.palette.primary.main, bg: alpha(theme.palette.primary.main, 0.1) },
                    { label: 'Total Tasks Completed', value: '47', icon: <CheckCircleIcon />, color: theme.palette.success.main, bg: alpha(theme.palette.success.main, 0.1) },
                    { label: 'Total Bugs Fixed', value: '27', icon: <BugReportIcon />, color: theme.palette.error.main, bg: alpha(theme.palette.error.main, 0.1) },
                    { label: 'Total Work Hours', value: '139h', icon: <AccessTimeIcon />, color: theme.palette.info.main, bg: alpha(theme.palette.info.main, 0.1) },
                ].map((metric, i) => (
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={i}>
                        <Card sx={{ ...cardStyle, transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-4px)' } }}>
                            <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                    <Avatar sx={{ bgcolor: metric.bg, color: metric.color, width: 48, height: 48 }}>
                                        {metric.icon}
                                    </Avatar>
                                </Box>
                                <Typography variant="h3" fontWeight="900" mb={0.5}>
                                    {metric.value}
                                </Typography>
                                <Typography variant="body1" color="text.secondary" fontWeight={500}>
                                    {metric.label}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            {/* SECTION 2: TEAM PRODUCTIVITY CHART */}
            <Card sx={{ ...cardStyle, mb: 4 }}>
                <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight="bold" mb={3}>Team Work Distribution</Typography>
                    <Box height={300}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={workDistributionData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#333' : '#eee'} />
                                <XAxis dataKey="name" stroke={isDark ? '#888' : '#666'} tick={{ fontSize: 13 }} axisLine={false} tickLine={false} />
                                <YAxis stroke={isDark ? '#888' : '#666'} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                                <RechartsTooltip cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderRadius: 8, border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                <Bar dataKey="hours" name="Hours Logged" fill={theme.palette.primary.main} radius={[4, 4, 0, 0]} maxBarSize={60} />
                            </BarChart>
                        </ResponsiveContainer>
                    </Box>
                </CardContent>
            </Card>

            {/* SECTION 3: MEMBER PRODUCTIVITY TABLE */}
            <Card sx={cardStyle}>
                <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" fontWeight="bold" mb={2}>Team Member Performance</Typography>
                    <TableContainer>
                        <Table size="medium">
                            <TableHead>
                                <TableRow sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc' }}>
                                    <TableCell>Member Name</TableCell>
                                    <TableCell>Role</TableCell>
                                    <TableCell align="center">Tasks Completed</TableCell>
                                    <TableCell align="center">Bugs Fixed</TableCell>
                                    <TableCell align="right">Total Work Hours</TableCell>
                                    <TableCell align="center">Score</TableCell>
                                    <TableCell align="center">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {teamData.map((member) => (
                                    <TableRow key={member.id} hover>
                                        <TableCell sx={{ minWidth: 200 }}>
                                            <Box display="flex" alignItems="center" gap={1.5}>
                                                <Avatar sx={{ width: 32, height: 32, bgcolor: theme.palette.primary.light }}>{member.name.charAt(0)}</Avatar>
                                                <Typography variant="body2" fontWeight={600}>{member.name}</Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>{member.role}</TableCell>
                                        <TableCell align="center" sx={{ fontWeight: 500 }}>{member.tasksCompleted}</TableCell>
                                        <TableCell align="center" sx={{ fontWeight: 500 }}>{member.bugsFixed}</TableCell>
                                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{member.timeLogged}h</TableCell>
                                        <TableCell align="center">
                                            <Typography variant="body2" fontWeight="bold" color={member.score > 90 ? 'success.main' : member.score > 80 ? 'info.main' : 'warning.main'}>
                                                {member.score}/100
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="center">
                                            <Button
                                                variant="outlined"
                                                size="small"
                                                startIcon={<VisibilityIcon />}
                                                onClick={() => navigate(`/performance/member/${member.id}`)}
                                                sx={{ borderRadius: 2 }}
                                            >
                                                Details
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </CardContent>
            </Card>
        </Box>
    );
};

export default TeamPerformance;
