import React, { useEffect, useState, useCallback } from 'react';
import {
    Box, Typography, Button, Card, CardContent, CardActions,
    Dialog, DialogTitle, DialogContent, DialogActions, TextField,
    Select, MenuItem, FormControl, InputLabel, Chip, IconButton,
    InputAdornment, Fade, Stack, Slider, useTheme, useMediaQuery, Menu
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import api from '../services/api';
import { formatDate } from '../utils/formatDate';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { isManagementRole } from '../constants/roles';

interface Project {
    id: string;
    name: string;
    description: string;
    projectCode: string;
    status: string;
    priority: string;
    startDate: string | null;
    endDate: string | null;
    progressPercent: number;
}

const statusColors: Record<string, string> = {
    PLANNING: '#667eea',
    ACTIVE: '#11998e',
    ON_HOLD: '#d53a4fff',
    COMPLETED: '#4facfe',
    CANCELLED: '#423a3aff',
};

const priorityColors: Record<string, string> = {
    LOW: '#11998e',
    MEDIUM: '#d36d7b2b',
    HIGH: '#9d274bff',
    CRITICAL: '#c13326ff',
};

const Projects: React.FC = () => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [openDialog, setOpenDialog] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        projectCode: '',
        status: 'ACTIVE',
        priority: 'MEDIUM',
        startDate: '',
        endDate: '',
        progressPercent: 0,
    });

    const [statusMenuAnchorEl, setStatusMenuAnchorEl] = useState<{ element: HTMLElement | null, projectId: string | null }>({ element: null, projectId: null });
    const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

    const handleStatusMenuOpen = (event: React.MouseEvent<HTMLElement>, projectId: string) => {
        setStatusMenuAnchorEl({ element: event.currentTarget, projectId });
    };

    const handleStatusMenuClose = () => {
        setStatusMenuAnchorEl({ element: null, projectId: null });
    };

    const handleQuickStatusUpdate = async (project: Project, newStatus: string) => {
        handleStatusMenuClose();
        if (project.status === newStatus) return;
        try {
            const updateData = {
                status: newStatus,
                progressPercent: newStatus === 'COMPLETED' ? 100 : project.progressPercent,
            };
            await api.put(`/projects/${project.id}`, updateData);
            fetchProjects();
        } catch (error: unknown) {
            console.error('Error updating status:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error updating status';
            alert(msg);
        }
    };

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const navigate = useNavigate();
    const { user } = useSelector((state: RootState) => state.auth);
    const canEdit = isManagementRole(user?.globalRole);

    const fetchProjects = useCallback(async () => {
        try {
            const response = await api.get('/projects');
            setProjects(response.data);
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    }, []);

    useEffect(() => {
        fetchProjects();
    }, [fetchProjects]);

    useEffect(() => {
        const filtered = projects.filter(
            (project) =>
                project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                project.projectCode.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredProjects(filtered);
    }, [searchQuery, projects]);

    const handleOpenDialog = (project?: Project) => {
        if (project) {
            setEditingProject(project);
            setFormData({
                name: project.name,
                description: project.description || '',
                projectCode: project.projectCode,
                status: project.status,
                priority: project.priority,
                startDate: project.startDate ? project.startDate.split('T')[0] : '',
                endDate: project.endDate ? project.endDate.split('T')[0] : '',
                progressPercent: project.progressPercent || 0,
            });
        } else {
            setEditingProject(null);
            setFormData({
                name: '',
                description: '',
                projectCode: '',
                status: 'ACTIVE',
                priority: 'MEDIUM',
                startDate: '',
                endDate: '',
                progressPercent: 0,
            });
        }
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setEditingProject(null);
    };

    // Handle status change - auto set progress to 100 if completed
    const handleStatusChange = (newStatus: string) => {
        if (newStatus === 'COMPLETED') {
            setFormData({ ...formData, status: newStatus, progressPercent: 100 });
        } else {
            setFormData({ ...formData, status: newStatus });
        }
    };


    const handleSubmit = async () => {
        try {
            const submitData = {
                ...formData,
                status: editingProject ? formData.status : 'ACTIVE',
                startDate: formData.startDate || null,
                endDate: formData.endDate || null,
                progressPercent: editingProject
                    ? (formData.status === 'COMPLETED' ? 100 : formData.progressPercent)
                    : 0,
            };

            if (editingProject) {
                await api.put(`/projects/${editingProject.id}`, submitData);
            } else {
                await api.post('/projects', submitData);
            }
            fetchProjects();
            handleCloseDialog();
        } catch (error: unknown) {
            console.error('Error saving project:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error saving project';
            alert(msg);
        }
    };

    const handleConfirmDelete = async () => {
        if (!projectToDelete) return;
        try {
            await api.delete(`/projects/${projectToDelete.id}`);
            fetchProjects();
        } catch (error: unknown) {
            console.error('Error deleting project:', error);
            const msg = (error as import('axios').AxiosError<{message?: string}>)?.response?.data?.message || 'Error deleting project';
            alert(msg);
        } finally {
            setProjectToDelete(null);
        }
    };

    // Quick progress update directly from card
    const handleQuickProgressUpdate = async (project: Project, newProgress: number) => {
        try {
            const updateData = {
                progressPercent: newProgress,
                status: newProgress === 100 ? 'COMPLETED' : project.status,
            };
            await api.put(`/projects/${project.id}`, updateData);
            fetchProjects();
        } catch (error) {
            console.error('Error updating progress:', error);
        }
    };

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} mb={3}>
                <Typography
                    variant="h4"
                    fontWeight="bold"
                    color="primary"
                    sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}
                >
                    Projects
                </Typography>
                <Box display="flex" gap={2} flexWrap="wrap">
                    {/* ... (search and button remain same) ... */}
                    <TextField
                        placeholder="Search projects..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        size="small"
                        sx={{ minWidth: 220 }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon />
                                </InputAdornment>
                            ),
                        }}
                    />
                    {canEdit && (
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => handleOpenDialog()}
                        >
                            New Project
                        </Button>
                    )}
                </Box>
            </Box>

            <Box display="flex" gap={3} flexWrap="wrap">
                {/* ... (project list remains same) ... */}
                {filteredProjects.map((project, index) => (
                    <Box key={project.id} sx={{ flex: '1 1 320px', minWidth: 280, maxWidth: 400 }}>
                        <Fade in timeout={300 + index * 100}>
                            <Card
                                sx={{
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    transition: 'all 0.3s ease',
                                    cursor: 'pointer',
                                    '&:hover': {
                                        transform: 'translateY(-4px)',
                                        boxShadow: 6,
                                    },
                                    borderTop: `4px solid ${statusColors[project.status] || '#667eea'}`,
                                }}
                                onClick={() => navigate(`/projects/${project.id}`)}
                            >
                                <CardContent sx={{ flex: 1 }}>
                                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                                        <Typography variant="h6" fontWeight="600">
                                            {project.name}
                                        </Typography>
                                        <Chip
                                            label={project.status}
                                            size="small"
                                            onClick={canEdit ? (e) => handleStatusMenuOpen(e, project.id) : undefined}
                                            sx={{ bgcolor: statusColors[project.status], color: 'white', cursor: canEdit ? 'pointer' : 'default' }}
                                        />
                                    </Box>
                                    <Chip label={project.projectCode} size="small" variant="outlined" sx={{ mb: 2 }} />

                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: 40 }}>
                                        {project.description || 'No description'}
                                    </Typography>

                                    <Box display="flex" gap={1} mb={2}>
                                        <Chip
                                            label={project.priority}
                                            size="small"
                                            sx={{ bgcolor: priorityColors[project.priority], color: 'white' }}
                                        />
                                    </Box>

                                    {(project.startDate || project.endDate) && (
                                        <Box display="flex" alignItems="center" gap={0.5} mb={2}>
                                            <CalendarTodayIcon fontSize="small" color="action" />
                                            <Typography variant="body2" color="text.secondary">
                                                {project.startDate && formatDate(project.startDate)}
                                                {project.startDate && project.endDate && ' - '}
                                                {project.endDate && formatDate(project.endDate)}
                                            </Typography>
                                        </Box>
                                    )}

                                    {/* Progress Section with Quick Update */}
                                    <Box>
                                        <Box display="flex" justifyContent="space-between" mb={0.5}>
                                            <Typography variant="body2">Progress</Typography>
                                            <Typography variant="body2" fontWeight="600">{project.progressPercent}%</Typography>
                                        </Box>
                                        <Slider
                                            value={project.progressPercent}
                                            onChange={(_, value) => {
                                                // Update local state for smooth UI
                                                const updated = projects.map(p =>
                                                    p.id === project.id ? { ...p, progressPercent: value as number } : p
                                                );
                                                setProjects(updated);
                                            }}
                                            onChangeCommitted={(_, value) => handleQuickProgressUpdate(project, value as number)}
                                            onMouseDown={(e) => e.stopPropagation()}
                                            onClick={(e) => e.stopPropagation()}
                                            disabled={!canEdit || project.status !== 'ACTIVE'}
                                            sx={{
                                                p: 0,
                                                height: 6,
                                                '& .MuiSlider-thumb': { width: 14, height: 14 },
                                            }}
                                        />
                                    </Box>
                                </CardContent>
                                {canEdit && (
                                    <CardActions sx={{ justifyContent: 'flex-end', px: 2, pb: 2 }}>
                                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleStatusMenuOpen(e, project.id); }} color="info" title="Update Status">
                                            <SwapHorizIcon fontSize="small" />
                                        </IconButton>
                                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleOpenDialog(project); }} color="primary">
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); setProjectToDelete(project); }} color="error">
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </CardActions>
                                )}
                            </Card>
                        </Fade>
                    </Box>
                ))}
            </Box>

            <Dialog
                open={openDialog}
                onClose={handleCloseDialog}
                maxWidth="md"
                fullWidth
                fullScreen={isMobile}
            >
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    {editingProject ? 'Edit Project' : 'New Project'}
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <Box display="flex" gap={2} flexWrap="wrap">
                            <TextField
                                label="Project Name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                                sx={{ flex: '2 1 200px' }}
                            />
                            <TextField
                                label="Project Code"
                                value={formData.projectCode}
                                onChange={(e) => setFormData({ ...formData, projectCode: e.target.value.toUpperCase() })}
                                required
                                sx={{ flex: '1 1 120px' }}
                            />
                        </Box>
                        <TextField
                            label="Description"
                            multiline
                            rows={3}
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            fullWidth
                        />
                        <Box display="flex" gap={2} flexWrap="wrap">
                            {editingProject && (
                                <FormControl sx={{ flex: '1 1 150px' }}>
                                    <InputLabel>Status</InputLabel>
                                    <Select
                                        value={formData.status}
                                        onChange={(e) => handleStatusChange(e.target.value)}
                                        label="Status"
                                    >
                                        <MenuItem value="PLANNING">Planning</MenuItem>
                                        <MenuItem value="ACTIVE">Active</MenuItem>
                                        <MenuItem value="ON_HOLD">On Hold</MenuItem>
                                        <MenuItem value="COMPLETED">Completed</MenuItem>
                                        <MenuItem value="CANCELLED">Cancelled</MenuItem>
                                    </Select>
                                </FormControl>
                            )}
                            <FormControl sx={{ flex: '1 1 150px' }}>
                                <InputLabel>Priority</InputLabel>
                                <Select
                                    value={formData.priority}
                                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                    label="Priority"
                                >
                                    <MenuItem value="LOW">Low</MenuItem>
                                    <MenuItem value="MEDIUM">Medium</MenuItem>
                                    <MenuItem value="HIGH">High</MenuItem>
                                    <MenuItem value="CRITICAL">Critical</MenuItem>
                                </Select>
                            </FormControl>
                        </Box>

                        {/* Progress Slider (only visible when editing an existing project) */}
                        {editingProject && (
                            <Box>
                                <Typography variant="body2" gutterBottom>
                                    Progress: {formData.progressPercent}%
                                </Typography>
                                <Slider
                                    value={formData.progressPercent}
                                    onChange={(_, value) => setFormData({ ...formData, progressPercent: value as number })}
                                    disabled={formData.status !== 'ACTIVE'}
                                    marks={[
                                        { value: 0, label: '0%' },
                                        { value: 25, label: '25%' },
                                        { value: 50, label: '50%' },
                                        { value: 75, label: '75%' },
                                        { value: 100, label: '100%' },
                                    ]}
                                />
                                {formData.status === 'COMPLETED' && (
                                    <Typography variant="caption" color="text.secondary">
                                        Progress is set to 100% for completed projects
                                    </Typography>
                                )}
                            </Box>
                        )}

                        <Box display="flex" gap={2} flexWrap="wrap">
                            <TextField
                                label="Start Date"
                                type="date"
                                value={formData.startDate}
                                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                InputLabelProps={{ shrink: true }}
                                sx={{ flex: '1 1 150px' }}
                            />
                            <TextField
                                label="End Date"
                                type="date"
                                value={formData.endDate}
                                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                InputLabelProps={{ shrink: true }}
                                sx={{ flex: '1 1 150px' }}
                            />
                        </Box>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={handleCloseDialog}>Cancel</Button>
                    <Button onClick={handleSubmit} variant="contained">
                        {editingProject ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Menu
                anchorEl={statusMenuAnchorEl.element}
                open={Boolean(statusMenuAnchorEl.element)}
                onClose={handleStatusMenuClose}
            >
                {['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'].map((status) => (
                    <MenuItem key={status} onClick={() => {
                        const project = projects.find(p => p.id === statusMenuAnchorEl.projectId);
                        if (project) handleQuickStatusUpdate(project, status);
                    }}>
                        {status}
                    </MenuItem>
                ))}
            </Menu>

            <ConfirmDialog
                open={!!projectToDelete}
                title="Delete Project"
                content={
                    <>
                        <Typography variant="body1" paragraph>
                            Are you sure you want to <strong>permanently delete</strong> the project "{projectToDelete?.name}"?
                        </Typography>
                        <Typography variant="body2" color="error">
                            This action cannot be undone. All tasks, bugs, chat channels, and activity logs associated with this project will also be deleted immediately.
                        </Typography>
                    </>
                }
                confirmText="Delete Project"
                isDangerous
                requireInput={projectToDelete?.name}
                onConfirm={handleConfirmDelete}
                onClose={() => setProjectToDelete(null)}
            />
        </Box>
    );
};

export default Projects;
