import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Box, Typography, Paper, Avatar, Button,
    Chip, Stack
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import LogoutIcon from '@mui/icons-material/Logout';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import api from '../services/api';
import { formatDate } from '../utils/formatDate';
import { logout } from '../store/slices/authSlice';
import type { RootState } from '../store/store';
import { useNavigate } from 'react-router-dom';

const Profile: React.FC = () => {
    const { user } = useSelector((state: RootState) => state.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [deleteWarningOpen, setDeleteWarningOpen] = useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    if (!user) return null;

    const isPM = user.globalRole === 'PROJECT_MANAGER';

    const handleDeleteClick = () => {
        if (isPM) {
            setDeleteWarningOpen(true);
        } else {
            setConfirmDeleteOpen(true);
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
            setConfirmDeleteOpen(false);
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

            {/* PM Warning Dialog */}
            <ConfirmDialog
                open={deleteWarningOpen}
                title="Critical Warning"
                content="Warning: You are a Project Manager. Deleting your account requires you to assign a new PM to your projects, or they may become inaccessible. Are you sure you want to proceed?"
                confirmText="Proceed to Delete"
                isDangerous
                onConfirm={() => {
                    setDeleteWarningOpen(false);
                    setConfirmDeleteOpen(true);
                }}
                onClose={() => setDeleteWarningOpen(false)}
            />

            {/* Final Confirmation Dialog */}
            <ConfirmDialog
                open={confirmDeleteOpen}
                title="Delete Account?"
                content="Are you sure you want to permanently delete your account? This action cannot be undone and will remove all your data, including cascading deletion of your assigned tasks and bugs."
                confirmText={loading ? 'Deleting...' : 'Delete Permanently'}
                isDangerous
                onConfirm={handleDeleteAccount}
                onClose={() => setConfirmDeleteOpen(false)}
            />
        </Box>
    );
};

export default Profile;
