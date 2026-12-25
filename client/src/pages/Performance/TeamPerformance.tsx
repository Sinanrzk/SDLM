import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Grid, Card, CardContent, Avatar, Button,
    useTheme, alpha, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, CircularProgress, Fade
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
import api from '../../services/api';

interface TeamMember {
    id: string;
    name: string;
    role: string;
    tasksCompleted: number;
    bugsFixed: number;
    timeLogged: number;
    score: number;
}

interface TeamData {
    summary: {
        totalTeamMembers: number;
        totalTasksCompleted: number;
        totalBugsFixed: number;
        totalWorkHours: string;
    };
    teamData: TeamMember[];
    workDistributionData: { name: string; hours: number }[];
}

const TeamPerformance: React.FC = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const navigate = useNavigate();
    const [data, setData] = useState<TeamData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const res = await api.get('/performance/team');
                setData(res.data);
            } catch (err) {
                console.error('Failed to fetch team performance:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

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
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
                <CircularProgress />
            </Box>
        );
    }

    if (!data) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={400}>
                <Typography color="text.secondary">Failed to load team performance data.</Typography>
            </Box>
        );
    }

    const { summary, teamData, workDistributionData } = data;

    return (
        <Fade in timeout={500}>
            <Box sx={{ width: '100%', pb: 4 }}>
                {/* Header */}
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
                        Team Performance Insights
                    </Typography>
                    <Typography variant="body1" color="text.secondary" fontWeight="400">
                        Monitor productivity and contributions of all team members.
                    </Typography>
                </Box>

                {/* SECTION 1: TEAM SUMMARY METRICS */}
                <Grid container spacing={2.5} mb={3}>
                    {[
                    { label: 'Total Team Members', value: String(summary.totalTeamMembers), icon: <PeopleIcon />, color: theme.palette.primary.main, bg: alpha(theme.palette.primary.main, 0.1) },
                    { label: 'Total Tasks Completed', value: String(summary.totalTasksCompleted), icon: <CheckCircleIcon />, color: theme.palette.success.main, bg: alpha(theme.palette.success.main, 0.1) },
                    { label: 'Total Bugs Fixed', value: String(summary.totalBugsFixed), icon: <BugReportIcon />, color: theme.palette.error.main, bg: alpha(theme.palette.error.main, 0.1) },
                    { label: 'Total Work Hours', value: summary.totalWorkHours, icon: <AccessTimeIcon />, color: theme.palette.info.main, bg: alpha(theme.palette.info.main, 0.1) },
                    ].map((metric, i) => (
                        <Grid size={{ xs: 12, sm: 6, md: 3 }} key={i}>
                            <Fade in timeout={500 + i * 80}>
                                <Card sx={cardStyle}>
                                    <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                                        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                            <Avatar sx={{ bgcolor: metric.bg, color: metric.color, width: 44, height: 44, boxShadow: `0 4px 12px ${alpha(metric.color, 0.3)}` }}>
                                                {React.cloneElement(metric.icon as React.ReactElement<any>, { fontSize: 'medium' })}
                                            </Avatar>
                                        </Box>
                                        <Typography variant="h4" fontWeight="800" mb={1} sx={{ letterSpacing: '-0.5px' }}>
                                            {metric.value}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" fontWeight={600}>
                                            {metric.label}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Fade>
                        </Grid>
                    ))}
                </Grid>

                {/* SECTION 2: TEAM PRODUCTIVITY CHART */}
                <Fade in timeout={650}>
                    <Card sx={{ ...cardStyle, mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                    <Typography variant="subtitle1" fontWeight="bold" mb={3}>Team Work Distribution</Typography>
                    {workDistributionData.length > 0 ? (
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
                    ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>No work hours logged yet</Typography>
                    )}
                        </CardContent>
                    </Card>
                </Fade>

                {/* SECTION 3: MEMBER PRODUCTIVITY TABLE */}
                <Fade in timeout={750}>
                    <Card sx={cardStyle}>
                        <CardContent sx={{ p: 3 }}>
                    <Typography variant="subtitle1" fontWeight="bold" mb={3} display="flex" alignItems="center" gap={1.5}>
                        <Avatar sx={{ bgcolor: alpha(theme.palette.primary.main, 0.1), color: theme.palette.primary.main, width: 32, height: 32 }}>
                            <PeopleIcon fontSize="small" />
                        </Avatar>
                        Team Member Performance
                    </Typography>
                    <TableContainer>
                        <Table size="medium" sx={{ '& .MuiTableCell-root': { borderBottom: `1px solid ${isDark ? alpha('#fff', 0.05) : alpha('#000', 0.05)}` } }}>
                            <TableHead>
                                <TableRow sx={{ bgcolor: isDark ? alpha(theme.palette.background.default, 0.4) : alpha(theme.palette.primary.light, 0.1) }}>
                                    <TableCell sx={{ fontWeight: 'bold', borderTopLeftRadius: 8, borderBottomLeftRadius: 8 }}>Member Name</TableCell>
                                    <TableCell sx={{ fontWeight: 'bold' }}>Role</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>Tasks Completed</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>Bugs Fixed</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 'bold' }}>Total Work Hours</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>Score</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 'bold', borderTopRightRadius: 8, borderBottomRightRadius: 8 }}>Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {teamData.map((member) => (
                                    <TableRow key={member.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                                        <TableCell sx={{ minWidth: 200 }}>
                                            <Box display="flex" alignItems="center" gap={2}>
                                                <Avatar sx={{ 
                                                    width: 40, 
                                                    height: 40, 
                                                    bgcolor: isDark ? alpha(theme.palette.primary.main, 0.2) : theme.palette.primary.light,
                                                    color: isDark ? theme.palette.primary.main : theme.palette.primary.dark,
                                                    fontWeight: 'bold'
                                                }}>
                                                    {member.name.charAt(0)}
                                                </Avatar>
                                                <Typography variant="body1" fontWeight={600}>{member.name}</Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell sx={{ color: 'text.secondary', fontSize: '0.875rem', fontWeight: 500 }}>{member.role}</TableCell>
                                        <TableCell align="center" sx={{ fontWeight: 600 }}>{member.tasksCompleted}</TableCell>
                                        <TableCell align="center" sx={{ fontWeight: 600 }}>{member.bugsFixed}</TableCell>
                                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 'bold', fontSize: '1rem', color: theme.palette.primary.main }}>{member.timeLogged}h</TableCell>
                                        <TableCell align="center">
                                            <Box display="inline-block" px={1.5} py={0.5} borderRadius={2} sx={{ 
                                                bgcolor: alpha(member.score > 90 ? theme.palette.success.main : member.score > 80 ? theme.palette.info.main : theme.palette.warning.main, 0.1),
                                                color: member.score > 90 ? 'success.main' : member.score > 80 ? 'info.main' : 'warning.main'
                                            }}>
                                                <Typography variant="body2" fontWeight="bold">
                                                    {member.score}/100
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell align="center">
                                            <Button
                                                variant="contained"
                                                size="small"
                                                startIcon={<VisibilityIcon />}
                                                onClick={() => navigate(`/performance/member/${member.id}`)}
                                                sx={{ 
                                                    borderRadius: 8, 
                                                    textTransform: 'none', 
                                                    fontWeight: 'bold',
                                                    boxShadow: 'none',
                                                    '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }
                                                }}
                                            >
                                                Details
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {teamData.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={7} align="center" sx={{ color: 'text.secondary', py: 5 }}>No team members found</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                        </CardContent>
                    </Card>
                </Fade>
            </Box>
        </Fade>
    );
};

export default TeamPerformance;
