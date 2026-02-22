import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Box, Typography, Paper, Avatar, Button,
    Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
    Chip, Stack
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import LogoutIcon from '@mui/icons-material/Logout';
import api from '../services/api';
import { formatDate } from '../utils/formatDate';
import { logout } from '../store/slices/authSlice';
import type { RootState } from '../store/store';
import { useNavigate } from 'react-router-dom';

const Profile: React.FC = () => {
    const { user } = useSelector((state: RootState) => state.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [deleteStep, setDeleteStep] = useState(0); // 0: closed, 1: warning (PM), 2: confirmation
    const [loading, setLoading] = useState(false);

    if (!user) return null;

    const isPM = user.globalRole === 'PROJECT_MANAGER';

    const handleDeleteClick = () => {
        if (isPM) {
            setDeleteStep(1);
        } else {
            setDeleteStep(2);
        }
    };

    const handleDeleteAccount = async () => {
        setLoading(true);
        try {
            await api.delete('/users/profile');
            dispatch(logout());
            navigate('/login');
        } catch (error) {
            console.error('Error deleting account:', error);
            alert('Failed to delete account. Please try again.');
        } finally {
            setLoading(false);
            setDeleteStep(0);
        }
    };

    const handleLogout = () => {
        dispatch(logout());
        navigate('/login');
    };

    return (
        <Box maxWidth="md" mx="auto" pt={4}>
            <Paper sx={{ p: 4, borderRadius: 2 }}>
                <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} alignItems="center" gap={4}>
                    <Avatar
                        src={user.avatarUrl}
                        alt={user.firstName}
                        sx={{ width: 120, height: 120, border: '4px solid #3b82f6' }}
                    />
                    <Box flex={1} textAlign={{ xs: 'center', md: 'left' }}>
                        <Typography variant="h4" fontWeight="bold" gutterBottom>
                            {user.firstName} {user.lastName}
                        </Typography>
                        <Box display="flex" gap={1} justifyContent={{ xs: 'center', md: 'flex-start' }} mb={2}>
                            <Chip label={user.email} variant="outlined" />
                        </Box>
                        <Typography variant="body1" color="text.secondary">
                            Member since: {formatDate(new Date().toISOString())}
                        </Typography>
                    </Box>
                </Box>

                <Box mt={6}>
                    <Typography variant="h6" fontWeight="bold" gutterBottom>
                        Account Actions
                    </Typography>
                    <Stack direction="row" spacing={2}>
                        <Button
                            variant="outlined"
                            color="primary"
                            startIcon={<LogoutIcon />}
                            onClick={handleLogout}
                        >
                            Log Out
                        </Button>
                        <Button
                            variant="outlined"
                            color="error"
                            startIcon={<DeleteIcon />}
                            onClick={handleDeleteClick}
                        >
                            Delete Account
                        </Button>
                    </Stack>
                </Box>
            </Paper>

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={deleteStep > 0}
                onClose={() => setDeleteStep(0)}
            >
                <DialogTitle sx={{ color: 'error.main' }}>
                    {deleteStep === 1 ? 'Critical Warning' : 'Delete Account?'}
                </DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        {deleteStep === 1
                            ? "Warning: You are a Project Manager. Deleting your account requires you to assign a new PM to your projects, or they may become inaccessible. Are you sure you want to proceed?"
                            : "Are you sure you want to permanently delete your account? This action cannot be undone and will remove all your data, including cascading deletion of your assigned tasks and bugs."
                        }
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteStep(0)}>Cancel</Button>
                    {deleteStep === 1 ? (
                        <Button onClick={() => setDeleteStep(2)} color="error" variant="outlined">
                            Proceed to Delete
                        </Button>
                    ) : (
                        <Button onClick={handleDeleteAccount} color="error" variant="contained" autoFocus disabled={loading}>
                            {loading ? 'Deleting...' : 'Delete Permanently'}
                        </Button>
                    )}
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Profile;
