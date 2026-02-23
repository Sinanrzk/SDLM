import React, { useEffect, useState } from 'react';
import {
    Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, Select, MenuItem, FormControl, InputLabel, Table, TableHead,
    TableBody, TableRow, TableCell, IconButton, Paper, TableContainer,
    Avatar, Stack, Card, CardContent, InputAdornment, Alert, Chip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import GroupIcon from '@mui/icons-material/Group';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import usePresence from '../hooks/usePresence';

interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    globalRole: string;
    isActive: boolean;
    createdAt: string;
}

interface Project {
    id: string;
    name: string;
    projectCode: string;
}

interface ProjectMember {
    id: string;
    userId: string;
    projectId: string;
    role: string;
    user: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        avatarUrl: string | null;
    };
}

const roleColors: Record<string, string> = {
    PROJECT_MANAGER: '#667eea',
    DEVELOPER: '#11998e',
    TESTER: '#f59e0b',
};

const Team: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [selectedProject, setSelectedProject] = useState<string>('');
    const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [openDialog, setOpenDialog] = useState(false);
    const [newMember, setNewMember] = useState({ userId: '', role: 'DEVELOPER' });
    const [accessDenied, setAccessDenied] = useState(false);
    const navigate = useNavigate();
    const { isOnline } = usePresence();
    const { user: currentUser } = useSelector((state: RootState) => state.auth);
    const isPMorAdmin = currentUser?.globalRole === 'ADMIN' || currentUser?.globalRole === 'PROJECT_MANAGER';



    useEffect(() => {
        fetchUsers();
        fetchProjects();
    }, []);

    useEffect(() => {
        if (selectedProject) {
            fetchProjectMembers(selectedProject);
        }
    }, [selectedProject]);

    const fetchUsers = async () => {
        try {
            const response = await api.get('/users');
            setUsers(response.data);
        } catch (error) {
            console.error('Error fetching users:', error);
        }
    };

    const fetchProjects = async () => {
        try {
            const response = await api.get('/projects');
            setProjects(response.data);
            if (response.data.length > 0 && !selectedProject) {
                setSelectedProject(response.data[0].id);
            }
        } catch (error) {
            console.error('Error fetching projects:', error);
        }
    };

    const fetchProjectMembers = async (projectId: string) => {
        try {
            const response = await api.get(`/users/project/${projectId}/members`);
            setProjectMembers(response.data);
            setAccessDenied(false);
        } catch (error: any) {
            if (error.response?.status === 403) {
                setAccessDenied(true);
                setProjectMembers([]);
            } else {
                console.error('Error fetching members:', error);
            }
        }
    };

    const handleAddMember = async () => {
        if (!newMember.userId || !selectedProject) return;

        try {
            await api.post(`/users/project/${selectedProject}/members`, newMember);
            fetchProjectMembers(selectedProject);
            setOpenDialog(false);
            setNewMember({ userId: '', role: 'DEVELOPER' });
        } catch (error: any) {
            alert(error.response?.data?.message || 'Error adding member');
        }
    };

    const handleUpdateRole = async (memberId: string, newRole: string) => {
        try {
            await api.put(`/users/project-member/${memberId}/role`, { role: newRole });
            fetchProjectMembers(selectedProject);
        } catch (error) {
            console.error('Error updating role:', error);
        }
    };

    const handleRemoveMember = async (memberId: string) => {
        if (window.confirm('Remove this member from the project?')) {
            try {
                await api.delete(`/users/project-member/${memberId}`);
                fetchProjectMembers(selectedProject);
            } catch (error) {
                console.error('Error removing member:', error);
            }
        }
    };

    const availableUsers = users.filter(
        u => !projectMembers.some(m => m.userId === u.id)
    );

    const filteredMembers = projectMembers.filter(m =>
        m.user.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.user.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.user.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Box display="flex" alignItems="center" gap={1}>
                    <GroupIcon sx={{ fontSize: 32 }} color="primary" />
                    <Typography variant="h4" fontWeight="bold" color="primary">
                        Team Members
                    </Typography>
                </Box>
            </Box>

            {/* Access Denied Message */}
            {accessDenied && (
                <Alert
                    severity="warning"
                    sx={{ mb: 3 }}
                    action={
                        <Button color="inherit" size="small" onClick={() => navigate('/')}>
                            Go to Dashboard
                        </Button>
                    }
                >
                    You don't have permission to view team members for this project.
                </Alert>
            )}

            {/* Project Selector and Search */}
            <Paper sx={{ p: 2, mb: 3 }}>
                <Box display="flex" gap={2} flexWrap="wrap" alignItems="center">
                    <FormControl sx={{ minWidth: 250 }}>
                        <InputLabel>Select Project</InputLabel>
                        <Select
                            value={selectedProject}
                            onChange={(e) => setSelectedProject(e.target.value)}
                            label="Select Project"
                        >
                            {projects.map(p => (
                                <MenuItem key={p.id} value={p.id}>
                                    {p.name} ({p.projectCode})
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <TextField
                        placeholder="Search members..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        size="small"
                        sx={{ minWidth: 200 }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon />
                                </InputAdornment>
                            ),
                        }}
                    />
                    <Box flex={1} />
                    {isPMorAdmin && (
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => setOpenDialog(true)}
                            disabled={!selectedProject || availableUsers.length === 0}
                        >
                            Add Member
                        </Button>
                    )}
                </Box>
            </Paper>

            {/* Team Stats */}
            <Box display="flex" gap={2} mb={3} flexWrap="wrap">
                {['PROJECT_MANAGER', 'DEVELOPER', 'TESTER'].map(role => {
                    const count = projectMembers.filter(m => m.role === role).length;
                    return (
                        <Card key={role} sx={{ flex: '1 1 150px', minWidth: 150 }}>
                            <CardContent sx={{ py: 2 }}>
                                <Typography variant="body2" color="text.secondary" gutterBottom>
                                    {role.replace('_', ' ')}
                                </Typography>
                                <Typography variant="h4" fontWeight="bold" color={roleColors[role]}>
                                    {count}
                                </Typography>
                            </CardContent>
                        </Card>
                    );
                })}
            </Box>

            {/* Members Table */}
            {selectedProject ? (
                <TableContainer component={Paper}>
                    <Table>
                        <TableHead sx={{ bgcolor: 'primary.main' }}>
                            <TableRow>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Member</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Email</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }}>Project Role</TableCell>
                                <TableCell sx={{ color: 'white', fontWeight: 600 }} align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredMembers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} align="center">
                                        <Typography color="text.secondary" py={4}>
                                            No team members assigned to this project
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredMembers.map((member) => (
                                    <TableRow key={member.id} hover>
                                        <TableCell>
                                            <Box display="flex" alignItems="center" gap={1}>
                                                <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                                                    <Avatar sx={{ bgcolor: roleColors[member.role], width: 32, height: 32 }}>
                                                        {member.user.firstName[0]}{member.user.lastName[0]}
                                                    </Avatar>
                                                    <Box
                                                        sx={{
                                                            position: 'absolute',
                                                            bottom: 0,
                                                            right: 0,
                                                            width: 10,
                                                            height: 10,
                                                            borderRadius: '50%',
                                                            bgcolor: isOnline(member.user.id) ? '#22c55e' : '#9ca3af',
                                                            border: '2px solid white',
                                                        }}
                                                    />
                                                </Box>
                                                <Typography variant="body2" fontWeight="500">
                                                    {member.user.firstName} {member.user.lastName}
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell>{member.user.email}</TableCell>
                                        <TableCell>
                                            {isPMorAdmin ? (
                                                <Select
                                                    value={member.role}
                                                    onChange={(e) => handleUpdateRole(member.id, e.target.value)}
                                                    size="small"
                                                    sx={{ minWidth: 150 }}
                                                >
                                                    <MenuItem value="PROJECT_MANAGER">Project Manager</MenuItem>
                                                    <MenuItem value="DEVELOPER">Developer</MenuItem>
                                                    <MenuItem value="TESTER">Tester</MenuItem>
                                                </Select>
                                            ) : (
                                                <Chip
                                                    label={member.role.replace('_', ' ')}
                                                    size="small"
                                                    sx={{
                                                        bgcolor: roleColors[member.role] || 'grey.500',
                                                        color: 'white',
                                                        fontWeight: 500,
                                                    }}
                                                />
                                            )}
                                        </TableCell>
                                        <TableCell align="right">
                                            {isPMorAdmin && (
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleRemoveMember(member.id)}
                                                    color="error"
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            ) : (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                    <Typography color="text.secondary">
                        Select a project to view team members
                    </Typography>
                </Paper>
            )}

            {/* Add Member Dialog */}
            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                    Add Team Member
                </DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    <Stack spacing={2} sx={{ mt: 1 }}>
                        <FormControl fullWidth>
                            <InputLabel>Select User</InputLabel>
                            <Select
                                value={newMember.userId}
                                onChange={(e) => setNewMember({ ...newMember, userId: e.target.value })}
                                label="Select User"
                            >
                                {availableUsers.map(u => (
                                    <MenuItem key={u.id} value={u.id}>
                                        {u.firstName} {u.lastName} ({u.email})
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <FormControl fullWidth>
                            <InputLabel>Project Role</InputLabel>
                            <Select
                                value={newMember.role}
                                onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                                label="Project Role"
                            >
                                <MenuItem value="PROJECT_MANAGER">Project Manager</MenuItem>
                                <MenuItem value="DEVELOPER">Developer</MenuItem>
                                <MenuItem value="TESTER">Tester</MenuItem>
                            </Select>
                        </FormControl>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
                    <Button onClick={handleAddMember} variant="contained" disabled={!newMember.userId}>
                        Add Member
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Team;
