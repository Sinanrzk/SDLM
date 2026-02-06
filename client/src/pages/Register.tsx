import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, CircularProgress, Typography, Box } from '@mui/material';

const Register: React.FC = () => {
    const navigate = useNavigate();

    useEffect(() => {
        // Since we are using Google Auth only, register and login are the same flow.
        // Redirecting to login page.
        const timer = setTimeout(() => {
            navigate('/login');
        }, 1500);
        return () => clearTimeout(timer);
    }, [navigate]);

    return (
        <Container component="main" maxWidth="xs" sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <CircularProgress />
                <Typography variant="body1" sx={{ mt: 2 }}>
                    Redirecting to Login...
                </Typography>
            </Box>
        </Container>
    );
};

export default Register;
