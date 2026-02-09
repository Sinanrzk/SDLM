import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Container, Paper, Card, CardActionArea, Stack } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import CodeIcon from '@mui/icons-material/Code';
import BrushIcon from '@mui/icons-material/Brush';
import api from '../services/api';
import { completeOnboardingSuccess } from '../store/slices/authSlice';
import type { RootState } from '../store/store';

const roles = [
    {
        id: 'PROJECT_MANAGER',
        title: 'Project Manager',
        icon: <BusinessCenterIcon fontSize="large" />,
        description: 'Manage projects, assign tasks, and oversee team progress.',
        color: '#667eea',
    },
    {
        id: 'DEVELOPER',
        title: 'Developer',
        icon: <CodeIcon fontSize="large" />,
        description: 'Write code, fix bugs, and collaborate on technical tasks.',
        color: '#11998e',
    },
    {
        id: 'DESIGNER',
        title: 'Designer',
        icon: <BrushIcon fontSize="large" />,
        description: 'Create UI/UX designs, assets, and visual prototypes.',
        color: '#f5576c',
    },
];

const Onboarding: React.FC = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { user } = useSelector((state: RootState) => state.auth);
    const [selectedRole, setSelectedRole] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!selectedRole) return;

        setLoading(true);
        try {
            const response = await api.put('/users/profile/role', { role: selectedRole });
            dispatch(completeOnboardingSuccess(response.data));
            navigate('/');
        } catch (error) {
            console.error('Onboarding error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                background: 'linear-gradient(135deg, #0a1628 0%, #0f2137 50%, #152a46 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                py: 4,
            }}
        >
            <Container maxWidth="md">
                <Paper
                    sx={{
                        p: { xs: 3, md: 5 },
                        background: 'rgba(15, 33, 55, 0.9)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: 3,
                    }}
                >
                    <Box textAlign="center" mb={6}>
                        <Typography variant="h3" fontWeight="bold" gutterBottom sx={{ color: '#fff' }}>
                            Welcome, {user?.firstName}!
                        </Typography>
                        <Typography variant="h6" sx={{ color: '#94a3b8' }}>
                            Please select your role to get started.
                        </Typography>
                    </Box>

                    <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        spacing={3}
                        mb={6}
                        justifyContent="center"
                    >
                        {roles.map((role) => (
                            <Box key={role.id} sx={{ flex: 1, minWidth: 0 }}>
                                <Card
                                    sx={{
                                        height: '100%',
                                        bgcolor: selectedRole === role.id ? 'rgba(59, 130, 246, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                                        border: `2px solid ${selectedRole === role.id ? role.color : 'transparent'}`,
                                        transition: 'all 0.3s ease',
                                        '&:hover': {
                                            transform: 'translateY(-5px)',
                                            bgcolor: 'rgba(255, 255, 255, 0.08)',
                                        },
                                        position: 'relative'
                                    }}
                                >
                                    <CardActionArea
                                        onClick={() => setSelectedRole(role.id)}
                                        sx={{
                                            height: '100%',
                                            p: 3,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            textAlign: 'center'
                                        }}
                                    >
                                        <Box sx={{ color: role.color, mb: 2 }}>
                                            {role.icon}
                                        </Box>
                                        <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ color: '#fff' }}>
                                            {role.title}
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                                            {role.description}
                                        </Typography>
                                    </CardActionArea>
                                    {selectedRole === role.id && (
                                        <Box sx={{ position: 'absolute', top: 10, right: 10, color: role.color }}>
                                            <CheckCircleIcon />
                                        </Box>
                                    )}
                                </Card>
                            </Box>
                        ))}
                    </Stack>

                    <Box display="flex" justifyContent="center">
                        <Button
                            variant="contained"
                            size="large"
                            onClick={handleSubmit}
                            disabled={!selectedRole || loading}
                            sx={{
                                px: 6,
                                py: 1.5,
                                fontSize: '1.1rem',
                                borderRadius: 50,
                                textTransform: 'none',
                                background: 'linear-gradient(45deg, #3b82f6 30%, #2563eb 90%)',
                                boxShadow: '0 3px 5px 2px rgba(33, 203, 243, .3)',
                            }}
                        >
                            {loading ? 'Setting up...' : 'Continue to Dashboard'}
                        </Button>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default Onboarding;
