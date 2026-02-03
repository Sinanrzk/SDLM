import { createTheme, type ThemeOptions } from '@mui/material/styles';

// Midnight Blue + Sophisticated Black Theme
// Deep blues for sophistication, calming qualities, and dark mode comfort
// Midnight Blue: #0a1628, #0f2137, #152a46
// Electric Blue Accents: #3b82f6, #60a5fa, #93c5fd
// Cool Slate: #1e293b, #334155, #475569, #64748b
// Pure Text: #e2e8f0, #f1f5f9, #ffffff

const getDesignTokens = (mode: 'light' | 'dark'): ThemeOptions => ({
    palette: {
        mode,
        ...(mode === 'light'
            ? {
                // Light mode - Clean with blue accents
                primary: {
                    main: '#1e40af',
                    light: '#3b82f6',
                    dark: '#1e3a8a',
                    contrastText: '#ffffff',
                },
                secondary: {
                    main: '#0f2137',
                    light: '#334155',
                    dark: '#0a1628',
                    contrastText: '#ffffff',
                },
                background: {
                    default: '#f1f5f9',
                    paper: '#ffffff',
                },
                text: {
                    primary: '#0f2137',
                    secondary: '#475569',
                },
                divider: '#e2e8f0',
            }
            : {
                // Dark mode - Midnight blue sophistication
                primary: {
                    main: '#3b82f6',
                    light: '#60a5fa',
                    dark: '#2563eb',
                    contrastText: '#ffffff',
                },
                secondary: {
                    main: '#60a5fa',
                    light: '#93c5fd',
                    dark: '#3b82f6',
                    contrastText: '#0a1628',
                },
                background: {
                    default: '#0a1628',
                    paper: '#0f2137',
                },
                text: {
                    primary: '#f1f5f9',
                    secondary: '#94a3b8',
                },
                divider: '#1e3a5f',
            }),
    },
    typography: {
        fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
        h1: {
            fontWeight: 700,
            letterSpacing: '-0.02em',
        },
        h2: {
            fontWeight: 700,
            letterSpacing: '-0.01em',
        },
        h3: {
            fontWeight: 700,
        },
        h4: {
            fontWeight: 700,
        },
        h5: {
            fontWeight: 600,
        },
        h6: {
            fontWeight: 600,
        },
        button: {
            textTransform: 'none',
            fontWeight: 600,
        },
    },
    shape: {
        borderRadius: 12,
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                    padding: '10px 24px',
                    boxShadow: 'none',
                    '&:hover': {
                        boxShadow: mode === 'dark'
                            ? '0 8px 20px rgba(59, 130, 246, 0.3)'
                            : '0 8px 20px rgba(30, 64, 175, 0.25)',
                    },
                },
                contained: {
                    background: mode === 'dark'
                        ? 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)'
                        : 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
                    '&:hover': {
                        background: mode === 'dark'
                            ? 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)'
                            : 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
                    },
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    borderRadius: 16,
                    boxShadow: mode === 'dark'
                        ? '0 4px 24px rgba(0, 0, 0, 0.4)'
                        : '0 4px 24px rgba(15, 33, 55, 0.1)',
                    border: mode === 'dark'
                        ? '1px solid rgba(59, 130, 246, 0.15)'
                        : '1px solid #e2e8f0',
                    background: mode === 'dark'
                        ? 'linear-gradient(180deg, #0f2137 0%, #0a1628 100%)'
                        : '#ffffff',
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: 'none',
                    border: mode === 'dark'
                        ? '1px solid rgba(59, 130, 246, 0.12)'
                        : '1px solid #e2e8f0',
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    borderRadius: 8,
                    fontWeight: 600,
                },
                filled: {
                    backgroundColor: mode === 'dark' ? '#1e3a5f' : '#1e40af',
                    color: '#ffffff',
                },
            },
        },
        MuiTextField: {
            styleOverrides: {
                root: {
                    '& .MuiOutlinedInput-root': {
                        borderRadius: 10,
                        background: mode === 'dark' ? 'rgba(15, 33, 55, 0.5)' : '#ffffff',
                        '& fieldset': {
                            borderColor: mode === 'dark' ? 'rgba(59, 130, 246, 0.2)' : '#e2e8f0',
                        },
                        '&:hover fieldset': {
                            borderColor: mode === 'dark' ? '#3b82f6' : '#1e40af',
                        },
                        '&.Mui-focused fieldset': {
                            borderColor: mode === 'dark' ? '#60a5fa' : '#2563eb',
                        },
                    },
                },
            },
        },
        MuiDialog: {
            styleOverrides: {
                paper: {
                    borderRadius: 16,
                    border: mode === 'dark'
                        ? '1px solid rgba(59, 130, 246, 0.2)'
                        : '1px solid #e2e8f0',
                    background: mode === 'dark' ? '#0f2137' : '#ffffff',
                },
            },
        },
        MuiTableHead: {
            styleOverrides: {
                root: {
                    '& .MuiTableCell-root': {
                        backgroundColor: mode === 'dark' ? '#152a46' : '#1e40af',
                        color: '#ffffff',
                        fontWeight: 600,
                    },
                },
            },
        },
        MuiTableRow: {
            styleOverrides: {
                root: {
                    '&:hover': {
                        backgroundColor: mode === 'dark'
                            ? 'rgba(59, 130, 246, 0.08)'
                            : 'rgba(30, 64, 175, 0.05)',
                    },
                },
            },
        },
        MuiLinearProgress: {
            styleOverrides: {
                root: {
                    backgroundColor: mode === 'dark' ? '#1e3a5f' : '#e2e8f0',
                    borderRadius: 4,
                },
                bar: {
                    background: mode === 'dark'
                        ? 'linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)'
                        : 'linear-gradient(90deg, #1e40af 0%, #2563eb 100%)',
                    borderRadius: 4,
                },
            },
        },
        MuiDrawer: {
            styleOverrides: {
                paper: {
                    background: mode === 'dark'
                        ? 'linear-gradient(180deg, #0f2137 0%, #0a1628 100%)'
                        : '#ffffff',
                },
            },
        },
    },
});

export const createAppTheme = (mode: 'light' | 'dark') => createTheme(getDesignTokens(mode));
