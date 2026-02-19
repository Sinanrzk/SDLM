import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loginStart, loginSuccess, loginFailure } from '../store/slices/authSlice';
import api from '../services/api';
import { Container, Box, Typography, Alert, Paper } from '@mui/material';
import { GoogleLogin } from '@react-oauth/google';
import type { RootState } from '../store/store';

const Login: React.FC = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { error } = useSelector((state: RootState) => state.auth);

    const handleGoogleSuccess = async (credentialResponse: any) => {
        dispatch(loginStart());
        try {
            const response = await api.post('/auth/google', { token: credentialResponse.credential });
            dispatch(loginSuccess(response.data));

            // Redirect new users (role still USER) to role selection
            const isNew = response.data.isNewUser || response.data.user?.globalRole === 'USER';
            navigate(isNew ? '/select-role' : '/');
        } catch (err: any) {
            dispatch(loginFailure(err.response?.data?.message || 'Google Login failed'));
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
            }}
        >
            <Container component="main" maxWidth="xs">
                <Paper
                    sx={{
                        p: 5,
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        background: 'linear-gradient(180deg, #0f2137 0%, #0a1628 100%)',
                        border: '1px solid rgba(59, 130, 246, 0.2)',
                        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5), 0 0 40px rgba(59, 130, 246, 0.15)',
                    }}
                >
                    <Typography
                        component="h1"
                        variant="h4"
                        fontWeight="bold"
                        sx={{ color: '#f1f5f9', mb: 1 }}
                    >
                        Welcome
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3 }}>
                        Sign in to your account
                    </Typography>
                    {error && <Alert severity="error" sx={{ mt: 1, mb: 2, width: '100%' }}>{error}</Alert>}

                    <Box sx={{ width: '100%', mb: 2, display: 'flex', justifyContent: 'center' }}>
                        <GoogleLogin
                            onSuccess={handleGoogleSuccess}
                            onError={() => {
                                console.log('Login Failed');
                            }}
                            theme="filled_blue"
                            shape="pill"
                        />
                    </Box>

                    <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(148, 163, 184, 0.2)' }} />
                    </Box>

                    <Typography variant="body2" align="center" sx={{ color: '#94a3b8' }}>
                        Access is restricted to authorized users.
                    </Typography>
                </Paper>
            </Container>
        </Box>
    );
};

export default Login;
