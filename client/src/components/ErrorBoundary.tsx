import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Box, Typography, Button, Paper } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('ErrorBoundary caught an error', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh" bgcolor="background.default" p={3}>
                    <Paper elevation={3} sx={{ p: 4, maxWidth: 500, textAlign: 'center', borderRadius: 3 }}>
                        <ErrorOutlineIcon color="error" sx={{ fontSize: 64, mb: 2 }} />
                        <Typography variant="h5" fontWeight="bold" gutterBottom>
                            Oops, something went wrong.
                        </Typography>
                        <Typography variant="body2" color="text.secondary" mb={3}>
                            {this.state.error?.message || 'An unexpected error occurred.'}
                        </Typography>
                        <Button variant="contained" onClick={() => window.location.href = '/'}>
                            Return to Dashboard
                        </Button>
                    </Paper>
                </Box>
            );
        }
        return this.props.children;
    }
}

export default ErrorBoundary;
