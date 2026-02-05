import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { Container, Box, Typography, TextField, Button, Alert, Paper, Stack } from '@mui/material';

const Register: React.FC = () => {
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords don't match");
            return;
        }

        setLoading(true);
        try {
            await api.post('/auth/register', {
                firstName: formData.firstName,
                lastName: formData.lastName,
                email: formData.email,
                password: formData.password
            });
            navigate('/login');
        } catch (err: any) {
            console.error('Registration Error:', err);
            if (err.response?.data?.errors && Array.isArray(err.response.data.errors)) {
                // Handle express-validator errors
                const messages = err.response.data.errors.map((e: any) => e.msg).join(', ');
                setError(messages);
            } else {
                setError(err.response?.data?.message || 'Registration failed. Please check your connection.');
            }
        } finally {
            setLoading(false);
        }
    };

    const textFieldStyle = {
        '& .MuiOutlinedInput-root': {
            background: 'rgba(15, 33, 55, 0.5)',
            '& fieldset': { borderColor: 'rgba(59, 130, 246, 0.3)' },
            '&:hover fieldset': { borderColor: '#3b82f6' },
        },
        '& .MuiInputLabel-root': { color: '#94a3b8' },
        '& .MuiOutlinedInput-input': { color: '#f1f5f9' },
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
            <Container component="main" maxWidth="sm">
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
                        Create Account
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3 }}>
                        Join us to manage your projects
                    </Typography>
                    {error && <Alert severity="error" sx={{ mt: 1, mb: 2, width: '100%' }}>{error}</Alert>}
                    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1, width: '100%' }}>
                        <Stack spacing={2}>
                            <Box display="flex" gap={2}>
                                <TextField
                                    required
                                    fullWidth
                                    label="First Name"
                                    name="firstName"
                                    autoFocus
                                    value={formData.firstName}
                                    onChange={handleChange}
                                    sx={textFieldStyle}
                                />
                                <TextField
                                    required
                                    fullWidth
                                    label="Last Name"
                                    name="lastName"
                                    value={formData.lastName}
                                    onChange={handleChange}
                                    sx={textFieldStyle}
                                />
                            </Box>
                            <TextField
                                required
                                fullWidth
                                label="Email Address"
                                name="email"
                                autoComplete="email"
                                value={formData.email}
                                onChange={handleChange}
                                sx={textFieldStyle}
                            />
                            <TextField
                                required
                                fullWidth
                                label="Password"
                                name="password"
                                type="password"
                                value={formData.password}
                                onChange={handleChange}
                                sx={textFieldStyle}
                            />
                            <TextField
                                required
                                fullWidth
                                label="Confirm Password"
                                name="confirmPassword"
                                type="password"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                sx={textFieldStyle}
                            />
                        </Stack>
                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            sx={{
                                mt: 3,
                                mb: 2,
                                py: 1.5,
                                background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
                                color: '#ffffff',
                                fontWeight: 600,
                                '&:hover': {
                                    background: 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)',
                                    boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)',
                                },
                            }}
                            disabled={loading}
                        >
                            {loading ? 'Creating account...' : 'Sign Up'}
                        </Button>
                        <Link to="/login" style={{ textDecoration: 'none' }}>
                            <Typography variant="body2" align="center" sx={{ color: '#94a3b8' }}>
                                Already have an account? <span style={{ color: '#60a5fa', fontWeight: 600 }}>Sign in</span>
                            </Typography>
                        </Link>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default Register;
