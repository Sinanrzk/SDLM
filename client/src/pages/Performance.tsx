import React, { useEffect, useState, useMemo } from 'react';
import {
    Box, Typography, Paper, Grid, Card, CardContent, Divider, Chip,
    useTheme, Skeleton, Avatar, Accordion, AccordionSummary, AccordionDetails,
    List, ListItem, ListItemIcon, ListItemText, ListItemSecondaryAction, alpha
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AssessmentIcon from '@mui/icons-material/Assessment';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BugReportIcon from '@mui/icons-material/BugReport';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FolderIcon from '@mui/icons-material/Folder';
import api from '../services/api';

interface TaskWorkLog {
    id: string;
    durationMinutes: number | null;
    createdAt: string;
    task: {
        id: string;
        title: string;
        project: {
            id: string;
            name: string;
        };
    };
}

interface BugWorkLog {
    id: string;
    durationMinutes: number | null;
    createdAt: string;
    bug: {
        id: string;
        title: string;
        project: {
            id: string;
            name: string;
        };
    };
}

interface PerformanceData {
    taskWorkLogs: TaskWorkLog[];
    bugWorkLogs: BugWorkLog[];
}

const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours > 0 ? `${hours}h ` : ''}${mins}m`;
};

const Performance: React.FC = () => {
    const [data, setData] = useState<PerformanceData | null>(null);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState<string | false>(false);
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    const handleAccordionChange = (panel: string) => (event: React.SyntheticEvent, isExpanded: boolean) => {
        setExpanded(isExpanded ? panel : false);
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await api.get('/users/me/performance');
                setData(response.data);
            } catch (error) {
                console.error('Error fetching performance data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Process data to group by project, then by task/bug
    const processedData = useMemo(() => {
        if (!data) return null;

        let totalMinutes = 0;
        let totalTaskMinutes = 0;
        let totalBugMinutes = 0;
        const projectsMap = new Map<string, {
            id: string;
            name: string;
            totalMinutes: number;
            tasks: Record<string, { title: string; minutes: number }>;
            bugs: Record<string, { title: string; minutes: number }>;
        }>();

        // Process Task Logs
        data.taskWorkLogs.forEach(log => {
            const mins = log.durationMinutes || 0;
            if (mins === 0) return;

            totalMinutes += mins;
            totalTaskMinutes += mins;

            const projectId = log.task.project.id;
            if (!projectsMap.has(projectId)) {
                projectsMap.set(projectId, {
                    id: projectId,
                    name: log.task.project.name,
                    totalMinutes: 0,
                    tasks: {},
                    bugs: {}
                });
            }

            const proj = projectsMap.get(projectId)!;
            proj.totalMinutes += mins;

            if (!proj.tasks[log.task.id]) {
                proj.tasks[log.task.id] = { title: log.task.title, minutes: 0 };
            }
            proj.tasks[log.task.id].minutes += mins;
        });

        // Process Bug Logs
        data.bugWorkLogs.forEach(log => {
            const mins = log.durationMinutes || 0;
            if (mins === 0) return;

            totalMinutes += mins;
            totalBugMinutes += mins;

            const projectId = log.bug.project.id;
            if (!projectsMap.has(projectId)) {
                projectsMap.set(projectId, {
                    id: projectId,
                    name: log.bug.project.name,
                    totalMinutes: 0,
                    tasks: {},
                    bugs: {}
                });
            }

            const proj = projectsMap.get(projectId)!;
            proj.totalMinutes += mins;

            if (!proj.bugs[log.bug.id]) {
                proj.bugs[log.bug.id] = { title: log.bug.title, minutes: 0 };
            }
            proj.bugs[log.bug.id].minutes += mins;
        });

        const projects = Array.from(projectsMap.values()).sort((a, b) => b.totalMinutes - a.totalMinutes);

        return {
            totalMinutes,
            totalTaskMinutes,
            totalBugMinutes,
            projects
        };
    }, [data]);

    if (loading) {
        return (
            <Box>
                <Skeleton variant="text" width="40%" height={60} />
                <Grid container spacing={3} mt={2}>
                    {[1, 2, 3].map(i => (
                        <Grid item xs={12} md={4} key={i}>
                            <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 2 }} />
                        </Grid>
                    ))}
                </Grid>
                <Skeleton variant="rectangular" height={300} sx={{ mt: 4, borderRadius: 2 }} />
            </Box>
        );
    }

    if (!processedData) {
        return (
            <Typography variant="h6" color="error">
                Failed to load performance data.
            </Typography>
        );
    }

    return (
        <Box sx={{ maxWidth: 1200, mx: 'auto', p: { xs: 1, sm: 2, md: 3 } }}>
            <Box display="flex" alignItems="center" gap={1.5} mb={4}>
                <AssessmentIcon color="primary" sx={{ fontSize: '2.5rem' }} />
                <Box>
                    <Typography variant="h4" fontWeight="800" color="text.primary">
                        Performance Overview
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Comprehensive breakdown of your logged hours across all projects.
                    </Typography>
                </Box>
            </Box>

            {/* Top Stat Cards */}
            <Grid container spacing={3} mb={5}>
                <Grid item xs={12} md={4}>
                    <Card sx={{
                        bgcolor: isDark ? alpha(theme.palette.primary.main, 0.1) : '#f0f4ff',
                        border: '1px solid',
                        borderColor: isDark ? alpha(theme.palette.primary.main, 0.2) : '#c7d2fe',
                        boxShadow: 'none',
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)' }
                    }}>
                        <CardContent sx={{ p: 3 }}>
                            <Box display="flex" alignItems="center" gap={2}>
                                <Avatar sx={{
                                    bgcolor: isDark ? alpha(theme.palette.primary.main, 0.2) : theme.palette.primary.main,
                                    width: 64, height: 64
                                }}>
                                    <AccessTimeIcon fontSize="large" sx={{ color: isDark ? theme.palette.primary.light : '#fff' }} />
                                </Avatar>
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" fontWeight={600} textTransform="uppercase" letterSpacing={1}>Total Time</Typography>
                                    <Typography variant="h3" fontWeight="900" color={isDark ? '#e2e8f0' : '#1e293b'}>
                                        {formatDuration(processedData.totalMinutes)}
                                    </Typography>
                                </Box>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} md={4}>
                    <Card sx={{
                        bgcolor: isDark ? alpha(theme.palette.success.main, 0.1) : '#f0fdf4',
                        border: '1px solid',
                        borderColor: isDark ? alpha(theme.palette.success.main, 0.2) : '#bbf7d0',
                        boxShadow: 'none',
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)' }
                    }}>
                        <CardContent sx={{ p: 3 }}>
                            <Box display="flex" alignItems="center" gap={2}>
                                <Avatar sx={{
                                    bgcolor: isDark ? alpha(theme.palette.success.main, 0.2) : theme.palette.success.main,
                                    width: 64, height: 64
                                }}>
                                    <AssignmentIcon fontSize="large" sx={{ color: isDark ? theme.palette.success.light : '#fff' }} />
                                </Avatar>
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" fontWeight={600} textTransform="uppercase" letterSpacing={1}>On Tasks</Typography>
                                    <Typography variant="h3" fontWeight="900" color={isDark ? '#e2e8f0' : '#1e293b'}>
                                        {formatDuration(processedData.totalTaskMinutes)}
                                    </Typography>
                                </Box>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} md={4}>
                    <Card sx={{
                        bgcolor: isDark ? alpha(theme.palette.error.main, 0.1) : '#fff1f2',
                        border: '1px solid',
                        borderColor: isDark ? alpha(theme.palette.error.main, 0.2) : '#fecdd3',
                        boxShadow: 'none',
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateY(-4px)' }
                    }}>
                        <CardContent sx={{ p: 3 }}>
                            <Box display="flex" alignItems="center" gap={2}>
                                <Avatar sx={{
                                    bgcolor: isDark ? alpha(theme.palette.error.main, 0.2) : theme.palette.error.main,
                                    width: 64, height: 64
                                }}>
                                    <BugReportIcon fontSize="large" sx={{ color: isDark ? theme.palette.error.light : '#fff' }} />
                                </Avatar>
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" fontWeight={600} textTransform="uppercase" letterSpacing={1}>On Bugs</Typography>
                                    <Typography variant="h3" fontWeight="900" color={isDark ? '#e2e8f0' : '#1e293b'}>
                                        {formatDuration(processedData.totalBugMinutes)}
                                    </Typography>
                                </Box>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Project Breakdown using Accordions */}
            <Typography variant="h5" fontWeight="bold" mb={3}>
                Project Breakdowns
            </Typography>

            {processedData.projects.length === 0 ? (
                <Paper sx={{ p: 5, textAlign: 'center', bgcolor: isDark ? alpha(theme.palette.background.paper, 0.4) : '#f8fafc', borderRadius: 3, border: `1px dashed ${theme.palette.divider}` }}>
                    <AssessmentIcon sx={{ fontSize: 60, color: 'text.disabled', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary">
                        No time logged on any projects yet.
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Start tracking time on your assigned tasks or bugs to see your performance metrics here.
                    </Typography>
                </Paper>
            ) : (
                <Box>
                    {processedData.projects.map((project, index) => (
                        <Accordion
                            key={project.id}
                            expanded={expanded === project.id}
                            onChange={handleAccordionChange(project.id)}
                            sx={{
                                mb: 2,
                                borderRadius: '12px !important',
                                '&:before': { display: 'none' },
                                bgcolor: isDark ? '#1a2942' : '#ffffff',
                                border: '1px solid',
                                borderColor: expanded === project.id ? theme.palette.primary.main : theme.palette.divider,
                                boxShadow: expanded === project.id ? theme.shadows[4] : theme.shadows[1],
                                overflow: 'hidden'
                            }}
                        >
                            <AccordionSummary
                                expandIcon={<ExpandMoreIcon />}
                                sx={{
                                    p: { xs: 1.5, sm: 2, md: 3 },
                                    '& .MuiAccordionSummary-content': { my: 0, justifyContent: 'space-between', alignItems: 'center' }
                                }}
                            >
                                <Box display="flex" alignItems="center" gap={2}>
                                    <Avatar sx={{
                                        bgcolor: isDark ? alpha(theme.palette.primary.main, 0.2) : alpha(theme.palette.primary.main, 0.1),
                                        color: theme.palette.primary.main,
                                        width: 48, height: 48
                                    }}>
                                        <FolderIcon />
                                    </Avatar>
                                    <Box>
                                        <Typography variant="h6" fontWeight="bold">
                                            {project.name}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {Object.keys(project.tasks).length} Tasks • {Object.keys(project.bugs).length} Bugs
                                        </Typography>
                                    </Box>
                                </Box>
                                <Chip
                                    icon={<AccessTimeIcon />}
                                    label={formatDuration(project.totalMinutes)}
                                    color="primary"
                                    variant={expanded === project.id ? "filled" : "outlined"}
                                    sx={{ fontWeight: 'bold', fontSize: '1rem', p: 1, borderRadius: 2 }}
                                />
                            </AccordionSummary>
                            <AccordionDetails sx={{ p: 0 }}>
                                <Divider />
                                <Grid container>
                                    {/* Task List */}
                                    <Grid item xs={12} md={6} sx={{
                                        borderRight: { md: `1px solid ${theme.palette.divider}` },
                                        borderBottom: { xs: `1px solid ${theme.palette.divider}`, md: 'none' }
                                    }}>
                                        <Box p={3} bgcolor={isDark ? alpha(theme.palette.success.main, 0.03) : alpha(theme.palette.success.main, 0.02)} height="100%">
                                            <Typography variant="subtitle1" fontWeight="bold" color="success.main" display="flex" alignItems="center" gap={1} mb={2}>
                                                <AssignmentIcon fontSize="small" /> Tasks Breakdown
                                            </Typography>
                                            {Object.keys(project.tasks).length > 0 ? (
                                                <List disablePadding>
                                                    {Object.values(project.tasks).sort((a, b) => b.minutes - a.minutes).map((task, idx) => (
                                                        <ListItem key={idx} disableGutters sx={{
                                                            py: 1.5,
                                                            borderBottom: idx < Object.keys(project.tasks).length - 1 ? `1px dashed ${theme.palette.divider}` : 'none'
                                                        }}>
                                                            <ListItemIcon sx={{ minWidth: 36 }}>
                                                                <AssignmentIcon fontSize="small" color="disabled" />
                                                            </ListItemIcon>
                                                            <ListItemText
                                                                primary={task.title}
                                                                primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                                                            />
                                                            <Typography variant="body2" fontWeight="bold" color={isDark ? '#6ee7b7' : '#10b981'}>
                                                                {formatDuration(task.minutes)}
                                                            </Typography>
                                                        </ListItem>
                                                    ))}
                                                </List>
                                            ) : (
                                                <Typography variant="body2" color="text.secondary" fontStyle="italic">
                                                    No task logs for this project.
                                                </Typography>
                                            )}
                                        </Box>
                                    </Grid>

                                    {/* Bug List */}
                                    <Grid item xs={12} md={6}>
                                        <Box p={3} bgcolor={isDark ? alpha(theme.palette.error.main, 0.03) : alpha(theme.palette.error.main, 0.02)} height="100%">
                                            <Typography variant="subtitle1" fontWeight="bold" color="error.main" display="flex" alignItems="center" gap={1} mb={2}>
                                                <BugReportIcon fontSize="small" /> Bugs Breakdown
                                            </Typography>
                                            {Object.keys(project.bugs).length > 0 ? (
                                                <List disablePadding>
                                                    {Object.values(project.bugs).sort((a, b) => b.minutes - a.minutes).map((bug, idx) => (
                                                        <ListItem key={idx} disableGutters sx={{
                                                            py: 1.5,
                                                            borderBottom: idx < Object.keys(project.bugs).length - 1 ? `1px dashed ${theme.palette.divider}` : 'none'
                                                        }}>
                                                            <ListItemIcon sx={{ minWidth: 36 }}>
                                                                <BugReportIcon fontSize="small" color="disabled" />
                                                            </ListItemIcon>
                                                            <ListItemText
                                                                primary={bug.title}
                                                                primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                                                            />
                                                            <Typography variant="body2" fontWeight="bold" color={isDark ? '#fca5a5' : '#ef4444'}>
                                                                {formatDuration(bug.minutes)}
                                                            </Typography>
                                                        </ListItem>
                                                    ))}
                                                </List>
                                            ) : (
                                                <Typography variant="body2" color="text.secondary" fontStyle="italic">
                                                    No bug logs for this project.
                                                </Typography>
                                            )}
                                        </Box>
                                    </Grid>
                                </Grid>
                            </AccordionDetails>
                        </Accordion>
                    ))}
                </Box>
            )}
        </Box>
    );
};

export default Performance;
