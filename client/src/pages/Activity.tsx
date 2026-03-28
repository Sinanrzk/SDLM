import React, { useEffect, useState, useCallback } from 'react';
import {
    Box, Typography, Paper, Table, TableHead, TableBody, TableRow, TableCell,
    TableContainer, Chip, TablePagination, CircularProgress, Fade, FormControlLabel, Switch
} from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import GitHubIcon from '@mui/icons-material/GitHub';
import api from '../services/api';
import { formatDateTime } from '../utils/formatDate';
import { useParams } from 'react-router-dom';

interface ActivityLog {
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    description: string | null;
    createdAt: string;
    user: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
    };
    project?: {
        id: string;
        name: string;
    } | null;
}

const entityTypeColors: Record<string, string> = {
    TASK: '#667eea',
    BUG: '#ef4444',
    PROJECT: '#11998e',
    COMMIT: '#3a4350ff',
};

const Activity: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();
    const [activities, setActivities] = useState<ActivityLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(20);
    const [total, setTotal] = useState(0);
    const [onlyCommits, setOnlyCommits] = useState(false);

    const fetchActivities = useCallback(async () => {
        try {
            setLoading(true);
            let url = `/activities?page=${page + 1}&limit=${rowsPerPage}`;
            if (projectId) url += `&projectId=${projectId}`;
            if (onlyCommits) url += `&entityType=COMMIT`;
            const response = await api.get(url);
            setActivities(response.data.activities);
            setTotal(response.data.total);
        } catch (error) {
            console.error('Error fetching activities:', error);
        } finally {
            setLoading(false);
        }
    }, [page, rowsPerPage, projectId, onlyCommits]);

    useEffect(() => {
        fetchActivities();
    }, [fetchActivities, onlyCommits]);

    return (
        <Fade in timeout={450}>
            <Box>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={3} flexWrap="wrap" gap={2}>
                    <Box display="flex" alignItems="center" gap={1}>
                        <HistoryIcon sx={{ fontSize: { xs: 24, md: 32 } }} color="primary" />
                        <Typography
                            variant="h4"
                            fontWeight="bold"
                            color="primary"
                            sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}
                        >
                            Activity Log
                        </Typography>
                    </Box>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={onlyCommits}
                                onChange={(e) => {
                                    setOnlyCommits(e.target.checked);
                                    setPage(0);
                                }}
                                color="primary"
                            />
                        }
                        label={
                            <Box display="flex" alignItems="center" gap={1}>
                                <GitHubIcon fontSize="small" sx={{ opacity: 0.7 }} />
                                <Typography variant="body2" fontWeight={500}>
                                    Show GitHub Commits Only
                                </Typography>
                            </Box>
                        }
                    />
                </Box>

                {loading ? (
                    <Box display="flex" justifyContent="center" py={6}>
                        <CircularProgress />
                    </Box>
                ) : (
                    <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
                        <Table sx={{ minWidth: 700 }}>
                            <TableHead sx={{ bgcolor: 'primary.main' }}>
                                <TableRow>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>User</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Action</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Type</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Project</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Details</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Time</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {activities.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} align="center">
                                            <Typography color="text.secondary" py={4}>
                                                No activity logs found.
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    activities.map((activity) => (
                                        <TableRow key={activity.id} hover>
                                            <TableCell>
                                                <Typography variant="body2" fontWeight="500">
                                                    {activity.user.firstName} {activity.user.lastName}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    {activity.user.email}
                                                </Typography>
                                            </TableCell>
                                            <TableCell>
                                                <Typography variant="body2">
                                                    {activity.action.replace(/_/g, ' ')}
                                                </Typography>
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={activity.entityType}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: entityTypeColors[activity.entityType] || '#9e9e9e',
                                                        color: 'white',
                                                        fontWeight: 600,
                                                        fontSize: '0.7rem',
                                                    }}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                {activity.project?.name || '-'}
                                            </TableCell>
                                            <TableCell>
                                                <Typography variant="caption" color="text.secondary">
                                                    {activity.description || '-'}
                                                </Typography>
                                            </TableCell>
                                            <TableCell>
                                                <Typography variant="caption">
                                                    {formatDateTime(activity.createdAt)}
                                                </Typography>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                            </Table>
                        <TablePagination
                            component="div"
                            count={total}
                            page={page}
                            onPageChange={(_, newPage) => setPage(newPage)}
                            rowsPerPage={rowsPerPage}
                            onRowsPerPageChange={(e) => {
                                setRowsPerPage(parseInt(e.target.value, 10));
                                setPage(0);
                            }}
                            rowsPerPageOptions={[10, 20, 50]}
                        />
                    </TableContainer>
                )}
            </Box>
        </Fade>
    );
};

export default Activity;
