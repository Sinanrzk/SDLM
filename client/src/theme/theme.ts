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
                // Light mode - Clean, comforting neutral with vibrant accents
                primary: {
                    main: '#2563eb', // Vibrant, modern blue
                    light: '#60a5fa',
                    dark: '#1e40af',
                    contrastText: '#ffffff',
                },
                secondary: {
                    main: '#64748b', // Soft Slate
                    light: '#94a3b8',
                    dark: '#475569',
                    contrastText: '#ffffff',
                },
                background: {
                    default: '#f8fafc', // Very soft neutral gray-blue background
                    paper: '#ffffff',
                },
                text: {
                    primary: '#1e293b', // Deep slate instead of harsh black
                    secondary: '#64748b', // Comforting gray
                },
                divider: '#e2e8f0', // Subtle division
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
            fontSize: 'clamp(1.75rem, 1.5rem + 1vw, 2.5rem)',
        },
        h2: {
            fontWeight: 700,
            letterSpacing: '-0.01em',
            fontSize: 'clamp(1.5rem, 1.3rem + 0.8vw, 2rem)',
        },
        h3: {
            fontWeight: 700,
            fontSize: 'clamp(1.25rem, 1.1rem + 0.6vw, 1.75rem)',
        },
        h4: {
            fontWeight: 700,
            fontSize: 'clamp(1.125rem, 1rem + 0.5vw, 1.5rem)',
        },
        h5: {
            fontWeight: 600,
            fontSize: 'clamp(1rem, 0.95rem + 0.3vw, 1.25rem)',
        },
        h6: {
            fontWeight: 600,
            fontSize: 'clamp(0.875rem, 0.85rem + 0.2vw, 1.125rem)',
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
        MuiCssBaseline: {
            styleOverrides: {
                // Firefox
                '*': {
                    scrollbarWidth: 'thin',
                    scrollbarColor: mode === 'dark' ? 'rgba(150, 150, 160, 0.25) transparent' : 'rgba(100, 110, 120, 0.2) transparent',
                },
                // Webkit
                '*::-webkit-scrollbar': {
                    width: '12px',
                    height: '12px',
                },
                '*::-webkit-scrollbar-track': {
                    background: 'transparent',
                },
                '*::-webkit-scrollbar-thumb': {
                    backgroundColor: mode === 'dark' ? 'rgba(150, 150, 160, 0.2)' : 'rgba(100, 110, 120, 0.2)',
                    border: '3px solid transparent',
                    backgroundClip: 'padding-box',
                    borderRadius: '9999px',
                },
                '*::-webkit-scrollbar-thumb:hover': {
                    backgroundColor: mode === 'dark' ? 'rgba(120, 130, 255, 0.5)' : 'rgba(59, 130, 246, 0.4)',
                    borderWidth: '2px', // Expands thumb slightly on hover
                },
                '*::-webkit-scrollbar-corner': {
                    background: 'transparent',
                },
            },
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                    padding: '10px 24px',
                    minHeight: 44,
                    boxShadow: 'none',
                    '&:hover': {
                        boxShadow: mode === 'dark'
                            ? '0 8px 20px rgba(59, 130, 246, 0.3)'
                            : '0 8px 20px rgba(30, 64, 175, 0.25)',
                    },
                },
                sizeSmall: {
                    minHeight: 36,
                    padding: '6px 16px',
                },
                contained: {
                    background: mode === 'dark'
                        ? 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)'
                        : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                    '&:hover': {
                        background: mode === 'dark'
                            ? 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)'
                            : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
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
                        : '0 4px 20px rgba(0, 0, 0, 0.03)',
                    border: mode === 'dark'
                        ? '1px solid rgba(59, 130, 246, 0.15)'
                        : '1px solid rgba(0, 0, 0, 0.04)',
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
                    backgroundColor: mode === 'dark' ? '#1e3a5f' : '#eff6ff',
                    color: mode === 'dark' ? '#ffffff' : '#2563eb',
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
                    margin: 16,
                    width: 'calc(100% - 32px)',
                    maxHeight: 'calc(100% - 32px)',
                },
            },
        },
        MuiIconButton: {
            styleOverrides: {
                root: {
                    minWidth: 44,
                    minHeight: 44,
                },
                sizeSmall: {
                    minWidth: 36,
                    minHeight: 36,
                },
            },
        },
        MuiTableHead: {
            styleOverrides: {
                root: {
                    '& .MuiTableCell-root': {
                        backgroundColor: mode === 'dark' ? '#152a46' : '#f8fafc',
                        color: mode === 'dark' ? '#ffffff' : '#475569',
                        fontWeight: 600,
                        borderBottom: mode === 'dark' ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0',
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
