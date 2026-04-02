import React, { useEffect, useState } from 'react';
import { Paper, Typography, Box, Card, CardContent, Skeleton, Chip, LinearProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, alpha, Button, Alert, Grid } from '@mui/material';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import type { RootState } from '../store/store';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BugReportIcon from '@mui/icons-material/BugReport';
import LayersIcon from '@mui/icons-material/Layers';
import api from '../services/api';
import axios from 'axios';

interface Project {
    id: string;
    name: string;
    projectCode: string;
    status: string;
    priority: string;
    progressPercent: number;
}

interface DashboardStats {
    totalProjects: number;
    totalTasks: number;
    totalBugs: number;
    activeProjects: number;
    completedTasks: number;
    openBugs: number;
    projects?: Project[];
    tasksByStatus?: Array<{ status: string; count: number }>;
    recentTasks?: { id: string; title: string; status: string; priority: string; taskType: string; assignedTo?: { firstName: string; lastName: string } | null; project?: { id: string; name: string } }[];
    recentBugs?: { id: string; title: string; status: string; severity: string; assignedTo?: { firstName: string; lastName: string } | null; project?: { id: string; name: string } }[];
}

const STATUS_COLORS: Record<string, string> = {
    PLANNING: '#3b82f6',
    ACTIVE: '#60a5fa',
    ON_HOLD: '#64748b',
    COMPLETED: '#93c5fd',
    CANCELLED: '#c53945ff',
};

const STATUS_LABELS: Record<string, string> = {
    PLANNING: 'Planning',
    ACTIVE: 'Active',
    ON_HOLD: 'On Hold',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
};

const TASK_STATUS_COLORS: Record<string, string> = {
    TODO: '#cbd5e1',
    IN_PROGRESS: '#3b82f6',
    IN_REVIEW: '#8b5cf6',
    COMPLETED: '#10b981',
    BLOCKED: '#ef4444',
};

const TASK_STATUS_LABELS: Record<string, string> = {
    TODO: 'To Do',
    IN_PROGRESS: 'In Progress',
    IN_REVIEW: 'In Review',
    COMPLETED: 'Completed',
    BLOCKED: 'Blocked',
};

const PRIORITY_COLORS: Record<string, string> = {
    LOW: '#10b981',
    MEDIUM: '#3b82f6',
    HIGH: '#f59e0b',
    CRITICAL: '#ef4444',
};

const BUG_STATUS_COLORS: Record<string, string> = {
    OPEN: '#ef4444',
    IN_PROGRESS: '#3b82f6',
    RESOLVED: '#8b5cf6',
    VERIFIED: '#10b981',
    CLOSED: '#64748b',
    WONT_FIX: '#94a3b8',
    UNRESOLVED: '#f59e0b',
};

const BUG_STATUS_LABELS: Record<string, string> = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved',
    VERIFIED: 'Verified',
    CLOSED: 'Closed',
    WONT_FIX: 'Won\'t Fix',
    UNRESOLVED: 'Unresolved',
};

interface StatCardProps {
    title: string;
    value: number;
    icon: React.ReactNode;
    gradient: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, gradient }) => (
    <Card
        sx={{
            height: '100%',
            background: gradient,
            color: 'white',
            transition: 'all 0.3s ease',
            '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: '0 12px 20px rgba(0,0,0,0.2)',
            },
        }}
    >
        <CardContent sx={{ p: { xs: 2, sm: 3 }, '&:last-child': { pb: { xs: 2, sm: 3 } } }}>
            <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500, mb: 0.5 }}>
                        {title}
                    </Typography>
                    <Typography variant="h3" fontWeight="bold" sx={{ fontSize: { xs: '1.75rem', sm: '2rem', md: '3rem' } }}>
                        {value}
                    </Typography>
                </Box>
                <Box sx={{ fontSize: { xs: 36, md: 48 }, opacity: 0.3 }}>
                    {icon}
                </Box>
            </Box>
        </CardContent>
    </Card>
);

const Dashboard: React.FC = () => {
    const [stats, setStats] = useState<DashboardStats>({
        totalProjects: 0,
        totalTasks: 0,
        totalBugs: 0,
        activeProjects: 0,
        completedTasks: 0,
        openBugs: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { user } = useSelector((state: RootState) => state.auth);
    const navigate = useNavigate();
    const isProjectManager = user?.globalRole === 'PROJECT_MANAGER' || user?.globalRole === 'ADMIN';

    useEffect(() => {
        const controller = new AbortController();
        const fetchDashboardData = async () => {
            try {
                const response = await api.get('/dashboard', { signal: controller.signal });
                setStats(response.data);
            } catch (err) {
                if (!axios.isCancel(err)) {
                    setError('Failed to load dashboard data. Please try again.');
                    console.error('Error fetching dashboard data:', err);
                }
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
        return () => controller.abort();
    }, []);

    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    const currentDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());

    if (loading) {
        return (
            <Box pt={2}>
                <Typography variant="h4" fontWeight="bold" sx={{ mb: 3 }}>Dashboard</Typography>
                <Grid container spacing={3} mb={3}>
                    {[1, 2, 3, 4].map((i) => (
                        <Grid size={{ xs: 6, sm: 3 }} key={i}>
                            <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 2 }} />
                        </Grid>
                    ))}
                </Grid>
                <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 2, mb: 3 }} />
                <Grid container spacing={3}>
                    <Grid size={{ xs: 12, lg: 6 }}>
                        <Skeleton variant="rectangular" height={300} sx={{ borderRadius: 2 }} />
                    </Grid>
                    <Grid size={{ xs: 12, lg: 6 }}>
                        <Skeleton variant="rectangular" height={300} sx={{ borderRadius: 2 }} />
                    </Grid>
                </Grid>
            </Box>
        );
    }

    return (
        <Box pt={2}>
            {/* Welcome Banner */}
            <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, p: 3, mb: 3 }}>
                <Typography variant="h5" fontWeight="bold" gutterBottom>
                    Good {timeOfDay}, {user?.firstName} 👋
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                    {currentDate}
                </Typography>
                <Typography variant="body1" sx={{ mt: 1 }}>
                    You have {stats.openBugs} open bugs and {stats.totalTasks - stats.completedTasks} pending tasks.
                </Typography>
            </Paper>

            {error && (
                <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            {/* Quick Actions Bar */}
            <Box display="flex" gap={2} mb={3} flexWrap="wrap">
                <Button variant="contained" startIcon={<AssignmentIcon />} onClick={() => navigate('/tasks')}>
                    + New Task
                </Button>
                <Button variant="outlined" startIcon={<BugReportIcon />} onClick={() => navigate('/bugs')}>
                    + Report Bug
                </Button>
                <Button variant="outlined" startIcon={<LayersIcon />} onClick={() => navigate('/projects')}>
                    View Projects
                </Button>
            </Box>

            <Typography
                variant="h4"
                fontWeight="bold"
                color="primary"
                sx={{
                    mb: 3,
                    fontSize: { xs: '1.5rem', md: '2.125rem' }
                }}
            >
                Dashboard Overview
            </Typography>

            {/* Summary Cards */}
            <Grid container spacing={3} sx={{ mb: { xs: 2, md: 4 } }}>
                <Grid size={{ xs: 6, sm: 3 }}>
                    <StatCard
                        title="Total Projects"
                        value={stats.totalProjects}
                        icon={<LayersIcon fontSize="inherit" />}
                        gradient="linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)"
                    />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                    <StatCard
                        title="Active Projects"
                        value={stats.activeProjects}
                        icon={<DashboardIcon fontSize="inherit" />}
                        gradient="linear-gradient(135deg, #0f2137 0%, #1e40af 100%)"
                    />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                    <StatCard
                        title="Total Tasks"
                        value={stats.totalTasks}
                        icon={<AssignmentIcon fontSize="inherit" />}
                        gradient="linear-gradient(135deg, #334155 0%, #719eddff 100%)"
                    />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                    <StatCard
                        title="Open Bugs"
                        value={stats.openBugs}
                        icon={<BugReportIcon fontSize="inherit" />}
                        gradient="linear-gradient(135deg, #991f1f80 0%, #d55c5cff 100%)"
                    />
                </Grid>
            </Grid>

            {/* Project Status Overview - Shows each project with name and status */}
            <Paper sx={{ p: { xs: 2, md: 3 }, mb: 3, overflow: 'hidden' }}>
                <Typography variant="h6" fontWeight="600" gutterBottom>
                    Project Status Overview
                </Typography>
                {stats.projects && stats.projects.length > 0 ? (
                    <TableContainer sx={{ overflowX: 'auto' }}>
                        <Table size="small" sx={{ minWidth: 600, '& .MuiTableRow-root': { height: 56 }, '& .MuiTableCell-root': { py: 1.5 } }}>
                            <TableHead>
                                <TableRow sx={{ bgcolor: 'primary.main' }}>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Project Name</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Code</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Status</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Progress</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {stats.projects.map((project) => (
                                    <TableRow key={project.id} hover>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight="500">
                                                {project.name}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={project.projectCode}
                                                size="small"
                                                variant="outlined"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={STATUS_LABELS[project.status] || project.status}
                                                size="small"
                                                sx={{
                                                    bgcolor: STATUS_COLORS[project.status] || '#667eea',
                                                    color: 'white',
                                                    fontWeight: 600,
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell sx={{ minWidth: 120 }}>
                                            <Box display="flex" alignItems="center" gap={1}>
                                                <LinearProgress
                                                    variant="determinate"
                                                    value={project.progressPercent}
                                                    sx={{
                                                        flex: 1,
                                                        height: 8,
                                                        borderRadius: 4,
                                                        bgcolor: 'rgba(0,0,0,0.1)',
                                                    }}
                                                />
                                                <Typography variant="caption" fontWeight="600">
                                                    {project.progressPercent}%
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                ) : (
                    <Box py={6} display="flex" flexDirection="column" alignItems="center" gap={2}>
                        <LayersIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
                        <Typography variant="body1" color="text.secondary">
                            No projects found.
                        </Typography>
                        <Button variant="outlined" size="small" onClick={() => navigate('/projects')}>
                            Create Project
                        </Button>
                    </Box>
                )}
            </Paper>

            {/* Recent Tasks & Bugs Layout */}
            <Grid container spacing={3}>
                {/* Recent Tasks List */}
                <Grid size={{ xs: 12, lg: 6 }}>
                <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: { xs: 1.5, sm: 2, md: 3 }, borderRadius: 2, height: '100%', overflow: 'hidden', minWidth: 0 }}>
                    <Typography variant="h6" fontWeight="bold" gutterBottom>
                        Top Tasks
                    </Typography>
                    {stats.recentTasks && stats.recentTasks.length > 0 ? (
                        <TableContainer sx={{ overflowX: 'auto' }}>
                            <Table size="small" sx={{ minWidth: 500 }}>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Task Name</TableCell>
                                        <TableCell>Project</TableCell>
                                        {isProjectManager && <TableCell>Assigned To</TableCell>}
                                        <TableCell>Status</TableCell>
                                        <TableCell>Priority</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {stats.recentTasks.map((task) => (
                                        <TableRow key={task.id} hover>
                                            <TableCell sx={{ maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                <Typography variant="body2" fontWeight="500" noWrap>
                                                    {task.title}
                                                </Typography>
                                            </TableCell>
                                            <TableCell sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {task.project ? (
                                                    <Button
                                                        variant="text"
                                                        size="small"
                                                        onClick={() => navigate(`/projects/${task.project?.id}`)}
                                                        sx={{ textTransform: 'none', fontWeight: 600, minWidth: 0, p: 0 }}
                                                    >
                                                        {task.project.name}
                                                    </Button>
                                                ) : '-'}
                                            </TableCell>
                                            {isProjectManager && (
                                                <TableCell sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    <Typography variant="body2" color="text.secondary" noWrap>
                                                        {task.assignedTo
                                                            ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}`
                                                            : 'Unassigned'}
                                                    </Typography>
                                                </TableCell>
                                            )}
                                            <TableCell>
                                                <Chip
                                                    label={TASK_STATUS_LABELS[task.status] || task.status}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: alpha(TASK_STATUS_COLORS[task.status] || '#ccc', 0.1),
                                                        color: TASK_STATUS_COLORS[task.status] || '#ccc',
                                                        fontWeight: 600
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={task.priority}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: PRIORITY_COLORS[task.priority] || '#ccc',
                                                        color: 'white',
                                                        fontWeight: 600,
                                                        fontSize: '0.75rem'
                                                    }}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    ) : (
                        <Box py={6} display="flex" flexDirection="column" alignItems="center" gap={2}>
                            <AssignmentIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
                            <Typography variant="body1" color="text.secondary">
                                No recent tasks found.
                            </Typography>
                            <Button variant="outlined" size="small" onClick={() => navigate('/tasks')}>
                                View All
                            </Button>
                        </Box>
                    )}
                </Paper>
                </Grid>

                {/* Recent Bugs List */}
                <Grid size={{ xs: 12, lg: 6 }}>
                <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: { xs: 1.5, sm: 2, md: 3 }, borderRadius: 2, height: '100%', overflow: 'hidden', minWidth: 0 }}>
                    <Typography variant="h6" fontWeight="bold" gutterBottom>
                        Top Bugs
                    </Typography>
                    {stats.recentBugs && stats.recentBugs.length > 0 ? (
                        <TableContainer sx={{ overflowX: 'auto' }}>
                            <Table size="small" sx={{ minWidth: 500 }}>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Bug Title</TableCell>
                                        <TableCell>Project</TableCell>
                                        {isProjectManager && <TableCell>Assigned To</TableCell>}
                                        <TableCell>Status</TableCell>
                                        <TableCell>Severity</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {stats.recentBugs.map((bug) => (
                                        <TableRow key={bug.id} hover>
                                            <TableCell sx={{ maxWidth: 200, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                <Typography variant="body2" fontWeight="500" noWrap>
                                                    {bug.title}
                                                </Typography>
                                            </TableCell>
                                            <TableCell sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {bug.project ? (
                                                    <Button
                                                        variant="text"
                                                        size="small"
                                                        onClick={() => navigate(`/projects/${bug.project?.id}`)}
                                                        sx={{ textTransform: 'none', fontWeight: 600, minWidth: 0, p: 0 }}
                                                    >
                                                        {bug.project.name}
                                                    </Button>
                                                ) : '-'}
                                            </TableCell>
                                            {isProjectManager && (
                                                <TableCell sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    <Typography variant="body2" color="text.secondary" noWrap>
                                                        {bug.assignedTo
                                                            ? `${bug.assignedTo.firstName} ${bug.assignedTo.lastName}`
                                                            : 'Unassigned'}
                                                    </Typography>
                                                </TableCell>
                                            )}
                                            <TableCell>
                                                <Chip
                                                    label={BUG_STATUS_LABELS[bug.status] || bug.status}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: alpha(BUG_STATUS_COLORS[bug.status] || '#ccc', 0.1),
                                                        color: BUG_STATUS_COLORS[bug.status] || '#ccc',
                                                        fontWeight: 600
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={bug.severity}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: PRIORITY_COLORS[bug.severity] || '#ccc',
                                                        color: 'white',
                                                        fontWeight: 600,
                                                        fontSize: '0.75rem'
                                                    }}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    ) : (
                        <Box py={6} display="flex" flexDirection="column" alignItems="center" gap={2}>
                            <BugReportIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
                            <Typography variant="body1" color="text.secondary">
                                No recent bugs found.
                            </Typography>
                            <Button variant="outlined" size="small" onClick={() => navigate('/bugs')}>
                                View All
                            </Button>
                        </Box>
                    )}
                </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default Dashboard;
