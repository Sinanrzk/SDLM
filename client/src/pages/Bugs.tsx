import React, { useEffect, useState, useCallback } from 'react';
import {
    Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, Select, MenuItem, FormControl, InputLabel, Table, TableHead,
    TableBody, TableRow, TableCell, Chip, IconButton, Paper, TableContainer, Stack,
    useTheme, useMediaQuery, Avatar, Switch, FormControlLabel, Fade
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import BugReportIcon from '@mui/icons-material/BugReport';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import WorkTimerPanel from '../components/tasks/WorkTimerPanel';
import api from '../services/api';
import { formatDateTime } from '../utils/formatDate';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { useParams } from 'react-router-dom';

interface Bug {
    id: string;
    title: string;
    description: string;
    severity: string;
    status: string;
    projectId: string;
    createdAt: string;
    assignedToId?: string | null;
    assignedTo?: { id: string; firstName: string; lastName: string; avatarUrl: string | null } | null;
    reportedBy?: {
        id: string;
        firstName: string;
        lastName: string;
        avatarUrl: string | null;
    };
    expectedBehavior?: string | null;
    actualBehavior?: string | null;
}

interface Project {
    id: string;
    name: string;
}

interface TeamMember {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    globalRole: string;
    projectRole?: string;
}

const severityColors: Record<string, string> = {
    LOW: '#11998e',
    MEDIUM: '#d36d7bb4',
    HIGH: '#9d274bff',
    CRITICAL: '#c13326ff',
};

const statusColors: Record<string, string> = {
    OPEN: 'error.main',
    IN_PROGRESS: 'warning.main',
    RESOLVED: 'success.main',
    VERIFIED: 'info.main',
    CLOSED: 'primary.main',
    WONT_FIX: 'text.disabled',
    UNRESOLVED: 'error.dark'
};

const Bugs: React.FC = () => {
    const { projectId } = useParams<{ projectId: string }>();
    const [bugs, setBugs] = useState<Bug[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
    const [openDialog, setOpenDialog] = useState(false);
    const [showClosed, setShowClosed] = useState(false);
    const [editingBug, setEditingBug] = useState<Bug | null>(null);
    const [bugToDelete, setBugToDelete] = useState<Bug | null>(null);
    const [timerBug, setTimerBug] = useState<Bug | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        projectId: '',
        severity: 'MEDIUM',
        status: 'OPEN',
        assignedToId: '',
        expectedBehavior: '',
        actualBehavior: '',
    });

    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const user = useSelector((state: RootState) => state.auth.user);
    const userRole = user?.globalRole || '';
    const isPMOrAdmin = userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER';
    // Only Tester and Admin can report bugs (PM removed)
    const canReportBugs = userRole === 'ADMIN' || userRole === 'TESTER';
    const canDeleteBugs = isPMOrAdmin || userRole === 'TESTER';

    const fetchBugs = useCallback(async () => {
        try {
            const url = projectId ? `/bugs?projectId=${projectId}` : '/bugs';
            const response = await api.get(url);
            setBugs(response.data);
        } catch (error) {
            console.error('Error fetching bugs:', error);
        }
    }, [projectId]);

    const fetchProjects = useCallback(async () => {
        try {
            const response = await api.get('/projects');
            setProjects(response.data);
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    }, []);

    const fetchTeamMembers = useCallback(async () => {
        try {
            // If we are scoped to a specific project, only load that project's members.
            // Otherwise, fall back to the global user list.
            if (projectId) {
                const response = await api.get(`/projects/${projectId}/members`);
                setTeamMembers(response.data);
            } else {
                const response = await api.get('/users');
                setTeamMembers(response.data);
            }
        } catch (error) {
            console.error('Error fetching team members:', error);
        }
    }, [projectId]);

    useEffect(() => {
        fetchBugs();
        fetchProjects();
        if (isPMOrAdmin) {
            fetchTeamMembers();
        }
    }, [projectId, fetchBugs, fetchProjects, fetchTeamMembers, isPMOrAdmin]);

    const handleOpenDialog = (bug?: Bug) => {
        if (bug) {
            setEditingBug(bug);
            setFormData({
                title: bug.title,
                description: bug.description,
                projectId: bug.projectId,
                severity: bug.severity,
                status: bug.status,
                assignedToId: bug.assignedToId || '',
                expectedBehavior: bug.expectedBehavior || '',
                actualBehavior: bug.actualBehavior || '',
            });
        } else {
            setEditingBug(null);
            setFormData({
                title: '',
                description: '',
                projectId: projectId || projects[0]?.id || '',
                severity: 'MEDIUM',
                status: 'OPEN',
                assignedToId: '',
                expectedBehavior: '',
                actualBehavior: '',
            });
        }
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setEditingBug(null);
    };

    const handleSubmit = async () => {
        try {
            const submitData: Record<string, unknown> = {
                ...formData,
                assignedToId: formData.assignedToId || null,
            };

            // Developers can only submit status updates
            if (userRole === 'DEVELOPER' && editingBug) {
                await api.put(`/bugs/${editingBug.id}`, { status: formData.status });
            } else if (editingBug) {
                await api.put(`/bugs/${editingBug.id}`, submitData);
            } else {
                await api.post('/bugs', submitData);
            }
            fetchBugs();
            handleCloseDialog();
        } catch (error: unknown) {
            console.error('Error saving bug:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error saving bug';
            alert(msg);
        }
    };

    const handleDirectAssign = async (bugId: string, newAssigneeId: string) => {
        try {
            await api.put(`/bugs/${bugId}`, { assignedToId: newAssigneeId || null });
            fetchBugs();
        } catch (error: unknown) {
            console.error('Error assigning bug:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error assigning bug';
            alert(msg);
        }
    };

    const handleConfirmDelete = async () => {
        if (!bugToDelete) return;
        try {
            await api.delete(`/bugs/${bugToDelete.id}`);
            fetchBugs();
        } catch (error: unknown) {
            console.error('Error deleting bug:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error deleting bug';
            alert(msg);
        } finally {
            setBugToDelete(null);
        }
    };

    const getProjectName = (pId: string) => projects.find((p) => p.id === pId)?.name || 'Unknown';

    // Developers editing: only show status field
    const isDevEditing = userRole === 'DEVELOPER' && editingBug;
    const isTesterEditing = userRole === 'TESTER' && editingBug;

    const filteredBugs = bugs.filter(bug => showClosed ? bug.status === 'CLOSED' : bug.status !== 'CLOSED');

    const handleQuickStatusUpdate = async (bugId: string, newStatus: string) => {
        try {
            await api.put(`/bugs/${bugId}`, { status: newStatus });
            fetchBugs();
        } catch (error: unknown) {
            console.error('Error updating bug status:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error updating bug status';
            alert(msg);
        }
    };

    return (
        <Fade in timeout={450}>
            <Box>
                <Box display="flex" justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} flexDirection={{ xs: 'column', sm: 'row' }} gap={1.5} mb={3}>
                    <Box display="flex" alignItems="center" gap={1}>
                        <BugReportIcon sx={{ fontSize: { xs: 24, md: 32 } }} color="error" />
                        <Typography
                            variant="h4"
                            fontWeight="bold"
                            color="primary"
                            sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}
                        >
                            Bug Tracker
                        </Typography>
                    </Box>
                    <Box display="flex" gap={{ xs: 1, sm: 2 }} alignItems="center" flexWrap="wrap">
                        <FormControlLabel
                            control={<Switch checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />}
                            label="Show Closed"
                            sx={{ mr: 0 }}
                        />
                        {canReportBugs && (
                            <Button
                                variant="contained"
                                startIcon={<AddIcon />}
                                onClick={() => handleOpenDialog()}
                                disabled={projects.length === 0}
                                color="error"
                                sx={{ whiteSpace: 'nowrap' }}
                            >
                                Report Bug
                            </Button>
                        )}
                    </Box>
                </Box>

                {/* Bug Status Indicators */}
                <Box display="flex" gap={1} mb={2} flexWrap="wrap">
                    {[
                        { key: 'OPEN', label: 'Open', color: '#ef4444' },
                        { key: 'IN_PROGRESS', label: 'In Progress', color: '#f59e0b' },
                        { key: 'RESOLVED', label: 'Resolved', color: '#22c55e' },
                        { key: 'VERIFIED', label: 'Verified', color: '#3b82f6' },
                        { key: 'CLOSED', label: 'Closed', color: '#6b7280' },
                        { key: 'UNRESOLVED', label: 'Unresolved', color: '#dc2626' },
                    ].map(({ key, label, color }) => {
                        const count = bugs.filter(b => b.status === key).length;
                        if (count === 0) return null;
                        return (
                            <Chip
                                key={key}
                                label={`${count} ${label}`}
                                size="small"
                                sx={{
                                    bgcolor: color,
                                    color: 'white',
                                    fontWeight: 600,
                                    fontSize: '0.75rem',
                                }}
                            />
                        );
                    })}
                </Box>

                {projects.length === 0 ? (
                    <Box textAlign="center" py={8}>
                        <Typography color="text.secondary" variant="h6">
                            {canReportBugs
                                ? 'Please create a project first before reporting bugs.'
                                : 'No bugs assigned to you yet.'}
                        </Typography>
                    </Box>
                ) : (
                    <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
                        <Table sx={{ minWidth: 800 }}>
                            <TableHead sx={{ bgcolor: 'error.main' }}>
                                <TableRow>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Title</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Project</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Severity</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Status</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Assigned To</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Reported By</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }}>Reported</TableCell>
                                    <TableCell sx={{ color: 'white', fontWeight: 600 }} align="right">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {filteredBugs.map((bug) => (
                                    <TableRow key={bug.id} hover>
                                        <TableCell>
                                            <Typography variant="body2" fontWeight="600">{bug.title}</Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {bug.description?.substring(0, 60)}{bug.description?.length > 60 && '...'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip label={getProjectName(bug.projectId)} size="small" variant="outlined" />
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={bug.severity}
                                                size="small"
                                                sx={{ bgcolor: severityColors[bug.severity], color: 'white' }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            {(userRole === 'DEVELOPER' || userRole === 'TESTER') && bug.status !== 'CLOSED' ? (
                                                <FormControl size="small" sx={{ minWidth: 120 }}>
                                                    <Select
                                                        value={bug.status}
                                                        onChange={(e) => handleQuickStatusUpdate(bug.id, e.target.value)}
                                                        sx={{
                                                            fontSize: '0.75rem',
                                                            height: 30,
                                                            fontWeight: 600,
                                                            color: 'white',
                                                            bgcolor: statusColors[bug.status],
                                                            '& .MuiSelect-icon': { color: 'white' },
                                                            '& .MuiOutlinedInput-notchedOutline': { border: 'none' }
                                                        }}
                                                    >
                                                        <MenuItem value="OPEN">Open</MenuItem>
                                                        <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                                                        <MenuItem value="RESOLVED">Resolved</MenuItem>
                                                        {userRole === 'TESTER' && <MenuItem value="VERIFIED">Verified</MenuItem>}
                                                        {userRole === 'TESTER' && <MenuItem value="CLOSED">Closed</MenuItem>}
                                                        {userRole === 'TESTER' && <MenuItem value="UNRESOLVED">Unresolved</MenuItem>}
                                                        {userRole === 'DEVELOPER' && <MenuItem value="WONT_FIX">Won't Fix</MenuItem>}
                                                    </Select>
                                                </FormControl>
                                            ) : (
                                                <Chip
                                                    label={bug.status.replace('_', ' ')}
                                                    size="small"
                                                    sx={{ bgcolor: statusColors[bug.status], color: 'white' }}
                                                />
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {(userRole === 'PROJECT_MANAGER' || userRole === 'ADMIN') && !bug.assignedTo ? (
                                                <Select
                                                    value=""
                                                    displayEmpty
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{ minWidth: 160, fontSize: '0.875rem' }}
                                                    onChange={(e) => handleDirectAssign(bug.id, e.target.value)}
                                                >
                                                    <MenuItem value="">
                                                        <em>Unassigned</em>
                                                    </MenuItem>
                                                    {teamMembers
                                                        .filter(m =>
                                                            projectId
                                                                ? m.projectRole === 'DEVELOPER'
                                                                : m.globalRole === 'DEVELOPER'
                                                        )
                                                        .map(m => (
                                                            <MenuItem key={m.id} value={m.id} sx={{ fontSize: '0.875rem' }}>
                                                                {m.firstName} {m.lastName}
                                                            </MenuItem>
                                                        ))}
                                                </Select>
                                            ) : bug.assignedTo ? (
                                                <Box display="flex" alignItems="center" gap={0.5}>
                                                    <Avatar
                                                        src={bug.assignedTo.avatarUrl || undefined}
                                                        sx={{ width: 24, height: 24, fontSize: '0.75rem' }}
                                                    >
                                                        {bug.assignedTo.firstName[0]}
                                                    </Avatar>
                                                    <Typography variant="body2">
                                                        {bug.assignedTo.firstName} {bug.assignedTo.lastName}
                                                    </Typography>
                                                </Box>
                                            ) : (
                                                <Typography variant="body2" color="text.secondary">Unassigned</Typography>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2">
                                                {bug.reportedBy
                                                    ? `${bug.reportedBy.firstName} ${bug.reportedBy.lastName}`
                                                    : 'Unknown'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {formatDateTime(bug.createdAt)}
                                        </TableCell>
                                        <TableCell align="right">
                                            {bug.assignedTo && (
                                                <IconButton size="small" onClick={() => setTimerBug(bug)} color="info" title="Timer & Time Log">
                                                    <AccessTimeIcon fontSize="small" />
                                                </IconButton>
                                            )}
                                            <IconButton size="small" onClick={() => handleOpenDialog(bug)} color="primary">
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                            {canDeleteBugs && (
                                                <IconButton size="small" onClick={() => setBugToDelete(bug)} color="error">
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}

                <Dialog
                open={openDialog}
                onClose={handleCloseDialog}
                maxWidth="md"
                fullWidth
                fullScreen={isMobile}
            >
                <DialogTitle sx={{ bgcolor: 'error.main', color: 'white' }}>
                    {editingBug ? (isDevEditing ? 'Update Bug Status' : 'Edit Bug') : 'Report Bug'}
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        {/* Developers editing can only change status */}
                        {isDevEditing ? (
                            <FormControl fullWidth>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={formData.status}
                                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    label="Status"
                                >
                                    <MenuItem value="OPEN">Open</MenuItem>
                                    <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
                                    <MenuItem value="RESOLVED">Resolved</MenuItem>
                                    <MenuItem value="CLOSED">Closed</MenuItem>
                                    <MenuItem value="WONT_FIX">Won't Fix</MenuItem>
                                </Select>
                            </FormControl>
                        ) : userRole === 'PROJECT_MANAGER' && editingBug ? (
                            // PM Restricted View: Read-only details, only Assignment allowed
                            <>
                                <TextField
                                    label="Bug Title"
                                    value={formData.title}
                                    fullWidth
                                    InputProps={{ readOnly: true }}
                                    variant="filled"
                                />
                                <TextField
                                    label="Description"
                                    multiline
                                    rows={3}
                                    value={formData.description}
                                    fullWidth
                                    InputProps={{ readOnly: true }}
                                    variant="filled"
                                />
                                <Box display="flex" gap={2}>
                                    <Chip label={`Severity: ${formData.severity}`} sx={{ bgcolor: severityColors[formData.severity] || undefined }} />
                                    <Chip label={`Status: ${formData.status}`} sx={{ bgcolor: statusColors[formData.status] || undefined }} />
                                </Box>

                                <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>Assign Developer</Typography>
                                <FormControl fullWidth>
                                    <InputLabel>Assign To</InputLabel>
                                    <Select
                                        value={formData.assignedToId}
                                        onChange={(e) => setFormData({ ...formData, assignedToId: e.target.value })}
                                        label="Assign To"
                                    >
                                        <MenuItem value="">Unassigned</MenuItem>
                                        {teamMembers
                                            .filter(m =>
                                                projectId
                                                    ? m.projectRole === 'DEVELOPER'
                                                    : m.globalRole === 'DEVELOPER'
                                            )
                                            .map((m) => (
                                                <MenuItem key={m.id} value={m.id}>
                                                    {m.firstName} {m.lastName} ({m.globalRole})
                                                </MenuItem>
                                            ))}
                                    </Select>
                                </FormControl>
                            </>
                        ) : isTesterEditing ? (
                            <>
                                <TextField
                                    label="Bug Title"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    fullWidth
                                    required
                                />
                                <TextField
                                    label="Description"
                                    multiline
                                    rows={3}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    fullWidth
                                    required
                                />
                                <TextField
                                    label="Expected Behavior"
                                    multiline
                                    rows={3}
                                    value={formData.expectedBehavior}
                                    onChange={(e) => setFormData({ ...formData, expectedBehavior: e.target.value })}
                                    fullWidth
                                />
                                <TextField
                                    label="Actual Behavior"
                                    multiline
                                    rows={3}
                                    value={formData.actualBehavior}
                                    onChange={(e) => setFormData({ ...formData, actualBehavior: e.target.value })}
                                    fullWidth
                                />
                                <Box display="flex" gap={2} flexWrap="wrap">
                                    <FormControl sx={{ flex: '1 1 200px' }}>
                                        <InputLabel>Project</InputLabel>
                                        <Select
                                            value={formData.projectId}
                                            disabled
                                            label="Project"
                                            required
                                        >
                                            {projects.map((p) => (
                                                <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                    <FormControl sx={{ flex: '1 1 150px' }}>
                                        <InputLabel>Severity</InputLabel>
                                        <Select
                                            value={formData.severity}
                                            onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                                            label="Severity"
                                        >
                                            <MenuItem value="LOW">Low</MenuItem>
                                            <MenuItem value="MEDIUM">Medium</MenuItem>
                                            <MenuItem value="HIGH">High</MenuItem>
                                            <MenuItem value="CRITICAL">Critical</MenuItem>
                                        </Select>
                                    </FormControl>
                                    <FormControl sx={{ flex: '1 1 150px' }}>
                                        <InputLabel>Status</InputLabel>
                                        <Select
                                            value={formData.status}
                                            label="Status"
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                            disabled={editingBug.status === 'OPEN'}
                                        >
                                            <MenuItem value={formData.status}>{formData.status.replace('_', ' ')}</MenuItem>
                                            {formData.status !== 'VERIFIED' && <MenuItem value="VERIFIED">Verified</MenuItem>}
                                            {formData.status !== 'CLOSED' && <MenuItem value="CLOSED">Closed</MenuItem>}
                                            {formData.status !== 'UNRESOLVED' && <MenuItem value="UNRESOLVED">Unresolved</MenuItem>}
                                        </Select>
                                        {editingBug.status === 'OPEN' && (
                                            <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                                                You can only update status after a developer has worked on this bug.
                                            </Typography>
                                        )}
                                    </FormControl>
                                </Box>
                            </>
                        ) : (
                            <>
                                <TextField
                                    label="Bug Title"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    fullWidth
                                    required
                                />
                                <TextField
                                    label="Description"
                                    multiline
                                    rows={3}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    fullWidth
                                    required
                                />
                                {userRole === 'TESTER' && (
                                    <>
                                        <TextField
                                            label="Expected Behavior"
                                            multiline
                                            rows={3}
                                            value={formData.expectedBehavior}
                                            onChange={(e) => setFormData({ ...formData, expectedBehavior: e.target.value })}
                                            fullWidth
                                        />
                                        <TextField
                                            label="Actual Behavior"
                                            multiline
                                            rows={3}
                                            value={formData.actualBehavior}
                                            onChange={(e) => setFormData({ ...formData, actualBehavior: e.target.value })}
                                            fullWidth
                                        />
                                    </>
                                )}
                                <Box display="flex" gap={2} flexWrap="wrap">
                                    <FormControl sx={{ flex: '1 1 200px' }}>
                                        <InputLabel>Project</InputLabel>
                                        <Select
                                            value={formData.projectId}
                                            onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                                            label="Project"
                                            required
                                            disabled={!!projectId}
                                        >
                                            {projects.map((p) => (
                                                <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                    <FormControl sx={{ flex: '1 1 150px' }}>
                                        <InputLabel>Severity</InputLabel>
                                        <Select
                                            value={formData.severity}
                                            onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                                            label="Severity"
                                        >
                                            <MenuItem value="LOW">Low</MenuItem>
                                            <MenuItem value="MEDIUM">Medium</MenuItem>
                                            <MenuItem value="HIGH">High</MenuItem>
                                            <MenuItem value="CRITICAL">Critical</MenuItem>
                                        </Select>
                                    </FormControl>
                                    <FormControl sx={{ flex: '1 1 150px' }}>
                                        <InputLabel>Status</InputLabel>
                                        <Select
                                            value={formData.status}
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                            label="Status"
                                            disabled={userRole === 'TESTER'} // Testers reporting new bugs -> Fixed to OPEN
                                        >
                                            <MenuItem value="OPEN">Open</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Box>
                                {userRole === 'ADMIN' && (
                                    <FormControl fullWidth>
                                        <InputLabel>Assign To</InputLabel>
                                        <Select
                                            value={formData.assignedToId}
                                            onChange={(e) => setFormData({ ...formData, assignedToId: e.target.value })}
                                            label="Assign To"
                                        >
                                            <MenuItem value="">Unassigned</MenuItem>
                                            {teamMembers.map((m) => (
                                                <MenuItem key={m.id} value={m.id}>
                                                    {m.firstName} {m.lastName} ({m.globalRole})
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>
                                )}
                            </>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    <Button onClick={handleSubmit} variant="contained" color="error">
                        {editingBug ? 'Update' : 'Report'}
                    </Button>
                </DialogActions>
            </Dialog>

            <ConfirmDialog
                open={!!bugToDelete}
                title="Delete Bug"
                content={`Are you sure you want to delete the bug "${bugToDelete?.title}"? This action cannot be undone.`}
                confirmText="Delete Bug"
                isDangerous
                onConfirm={handleConfirmDelete}
                onClose={() => setBugToDelete(null)}
            />

            {/* Timer & Time Log Dialog */}
            <Dialog
                open={!!timerBug}
                onClose={() => setTimerBug(null)}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle sx={{ bgcolor: isDark ? '#152a46' : '#0288d1', color: 'white', display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AccessTimeIcon />
                    Timer & Time Log — {timerBug?.title}
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    {timerBug && (
                        <WorkTimerPanel bugId={timerBug!.id} assignedToId={timerBug!.assignedToId} />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setTimerBug(null)}>Close</Button>
                </DialogActions>
            </Dialog>
        </Box>
    </Fade>
    );
};

export default Bugs;
