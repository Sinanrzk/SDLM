import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import CssBaseline from '@mui/material/CssBaseline';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Badge from '@mui/material/Badge';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import LogoutIcon from '@mui/icons-material/Logout';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import DashboardIcon from '@mui/icons-material/Dashboard';
import LayersIcon from '@mui/icons-material/Layers';
import PersonIcon from '@mui/icons-material/Person';
import NotificationsIcon from '@mui/icons-material/Notifications';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AssessmentIcon from '@mui/icons-material/Assessment';
import VideocamIcon from '@mui/icons-material/Videocam';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { useThemeMode } from '../../theme/ThemeProvider';
import type { RootState } from '../../store/store';
import api from '../../services/api';
import GlobalSearch from '../GlobalSearch';
import { TimerContext } from './GlobalTimer';
import { getSocket } from '../../hooks/usePresence';
import { getRoleColor, getRoleLabel, isAdmin, isContributorRole, isManagementRole } from '../../constants/roles';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

const drawerWidth: number = 240;

const MainLayout: React.FC = () => {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [reminderOpen, setReminderOpen] = useState(false);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const { mode, toggleTheme } = useThemeMode();
    const { user } = useSelector((state: RootState) => state.auth);
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const { isTimerRunning, elapsedDisplay } = React.useContext(TimerContext);

    const userRole = user?.globalRole || '';
    const isOnboarded = user?.isOnboarded !== false;
    const isAdminOrPM = isManagementRole(userRole);
    const userIsAdmin = isAdmin(userRole);

    const fetchUnreadCount = useCallback(async () => {
        try {
            const response = await api.get('/notifications/unread-count');
            setUnreadCount(response.data.count || 0);
        } catch {
            // silently fail
        }
    }, []);

    // Socket & Notifications
    useEffect(() => {
        if (!user?.id) return;
        fetchUnreadCount();
        
        const socket = getSocket();
        const handleNotificationNew = () => {
            setUnreadCount((prev) => prev + 1);
        };
        
        socket.on('notification:new', handleNotificationNew);
        return () => {
            socket.off('notification:new', handleNotificationNew);
        };
    }, [fetchUnreadCount, user?.id]);

    // App usage heartbeat (tracks total time spent in the app, separate from task work logs)
    useEffect(() => {
        if (!user?.id || !isOnboarded) return;
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                api.post('/users/heartbeat').catch(() => {
                    // ignore transient errors
                });
            }
        }, 60_000);
        return () => clearInterval(interval);
    }, [user?.id, isOnboarded]);

    // Timer Reminder
    useEffect(() => {
        if (!user?.id) return;
        const todayStr = new Date().toDateString();
        const lastReminderStr = localStorage.getItem('timerReminderShown-' + todayStr);
        
        if (!isTimerRunning && new Date().getHours() >= 10 && !lastReminderStr) {
            setReminderOpen(true);
            localStorage.setItem('timerReminderShown-' + todayStr, 'true');
        }
    }, [user?.id, isTimerRunning]);

    useEffect(() => {
        if (isMobile) {
            setMobileOpen(false);
        }
    }, [location.pathname, isMobile]);

    const isActive = (path: string) => {
        if (path === '/') {
            return location.pathname === '/';
        }
        return location.pathname.startsWith(path);
    };

    const getNavItemSx = (path: string) => ({
        backgroundColor: isActive(path)
            ? theme.palette.mode === 'dark'
                ? 'rgba(59, 130, 246, 0.2)'
                : 'rgba(30, 64, 175, 0.15)'
            : 'transparent',
        borderLeft: isActive(path)
            ? `4px solid ${theme.palette.mode === 'dark' ? '#3b82f6' : '#2563eb'}`
            : '4px solid transparent',
        '&:hover': {
            background: theme.palette.mode === 'dark'
                ? 'rgba(59, 130, 246, 0.12)'
                : 'rgba(30, 64, 175, 0.08)',
        }
    });

    const handleLogout = () => {
        dispatch(logout());
        navigate('/login');
    };

    const navItems = [
        { path: '/', label: 'Dashboard', icon: <DashboardIcon />, show: isOnboarded },
        { path: '/projects', label: 'Projects', icon: <LayersIcon />, show: isOnboarded },
        { path: '/performance', label: 'Performance', icon: <AssessmentIcon />, show: isOnboarded && (isContributorRole(userRole) || isAdminOrPM) },
        { path: '/users', label: 'Users', icon: <PersonIcon />, show: isOnboarded && userIsAdmin },
        { path: '/notifications', label: 'Notifications', icon: <Badge badgeContent={unreadCount} color="error" max={99}><NotificationsIcon /></Badge>, show: isOnboarded },
        { path: '/calendar', label: 'Calendar', icon: <CalendarTodayIcon />, show: isOnboarded },
        { path: '/meetings', label: 'Meetings', icon: <VideocamIcon />, show: isOnboarded },
        { path: '/onboarding', label: 'Onboarding', icon: <PersonIcon />, show: !isOnboarded },
        { path: '/profile', label: 'Profile', icon: <PersonIcon />, show: !isOnboarded },
    ];

    const handleNotificationClick = async () => {
        navigate('/notifications');
        setUnreadCount(0);
        try {
            await api.post('/notifications/mark-all-read');
        } catch (error) {
            console.error('Error marking notifications as read:', error);
        }
    };

    const drawerContent = (
        <>
            <Toolbar sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>SDLM</Typography>
                {isMobile && (
                    <IconButton onClick={() => setMobileOpen(false)}>
                        <ChevronLeftIcon />
                    </IconButton>
                )}
            </Toolbar>
            <Divider />
            <List component="nav">
                {navItems.filter(item => item.show).map(item => (
                    <ListItemButton
                        key={item.path}
                        onClick={() => {
                            navigate(item.path);
                            if (isMobile) setMobileOpen(false);
                        }}
                        sx={getNavItemSx(item.path)}
                    >
                        <ListItemIcon sx={{ color: isActive(item.path) ? '#3b82f6' : 'inherit' }}>
                            {item.icon}
                        </ListItemIcon>
                        <ListItemText primary={item.label} />
                    </ListItemButton>
                ))}
            </List>
        </>
    );

    return (
        <Box sx={{ display: 'flex' }}>
            <CssBaseline />
            <AppBar 
                position="fixed" 
                sx={{ 
                    zIndex: theme.zIndex.drawer + 1,
                    background: theme.palette.mode === 'dark' 
                        ? 'linear-gradient(135deg, #0f2137 0%, #152a46 100%)' 
                        : 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
                    width: { md: `calc(100% - ${drawerWidth}px)` },
                    ml: { md: `${drawerWidth}px` },
                }}
            >
                <Toolbar sx={{ pr: { xs: 1, sm: 2, md: '24px' }, pl: { xs: 1, sm: 2 }, minHeight: { xs: 56, sm: 64 } }}>
                    <IconButton
                        color="inherit"
                        edge="start"
                        onClick={() => setMobileOpen(true)}
                        sx={{ mr: 2, display: { md: 'none' } }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Typography
                        component="h1"
                        variant="h6"
                        color="inherit"
                        noWrap
                        sx={{ fontWeight: 700, mr: { xs: 1, sm: 2 }, display: { xs: 'none', sm: 'block' } }}
                    >
                        SDLM
                    </Typography>
                    {isOnboarded && (
                        <Box sx={{ display: { xs: 'none', sm: 'block' }, flexGrow: { sm: 1, md: 0 } }}>
                            <GlobalSearch />
                        </Box>
                    )}
                    <Box sx={{ flexGrow: 1 }} />
                    {isTimerRunning && (
                        <Chip
                            icon={<Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'success.main',
                              animation: 'pulse 1.5s infinite', '@keyframes pulse': {
                                '0%': { opacity: 1 }, '50%': { opacity: 0.4 }, '100%': { opacity: 1 }
                              }}} />}
                            label={elapsedDisplay}
                            size="small"
                            variant="outlined"
                            color="success"
                            sx={{ fontFamily: 'monospace', fontWeight: 700, mr: 1, bgcolor: 'rgba(255,255,255,0.1)', color: 'white', borderColor: 'rgba(255,255,255,0.3)' }}
                        />
                    )}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
                        <Typography variant="body2" sx={{ display: { xs: 'none', lg: 'block' } }}>
                            {user?.firstName} {user?.lastName}
                        </Typography>
                        {isOnboarded && (
                            <Chip
                                label={user?.roleLabel || getRoleLabel(userRole)}
                                size="small"
                                sx={{
                                    bgcolor: getRoleColor(userRole),
                                    color: 'white',
                                    fontWeight: 600,
                                    fontSize: '0.7rem',
                                    height: 24,
                                    display: { xs: 'none', md: 'flex' },
                                }}
                            />
                        )}
                    </Box>
                    <IconButton color="inherit" onClick={toggleTheme} size="small">
                        {mode === 'dark' ? <Brightness7Icon /> : <Brightness4Icon />}
                    </IconButton>
                    {isOnboarded && (
                        <IconButton color="inherit" onClick={handleNotificationClick} size="small">
                            <Badge badgeContent={unreadCount} color="error" max={99}>
                                <NotificationsIcon />
                            </Badge>
                        </IconButton>
                    )}
                    <IconButton color="inherit" onClick={() => navigate('/profile')} size="small" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
                        <PersonIcon />
                    </IconButton>
                    <IconButton color="inherit" onClick={handleLogout} size="small">
                        <LogoutIcon />
                    </IconButton>
                </Toolbar>
            </AppBar>

            {/* Mobile: temporary */}
            <Drawer
                variant="temporary"
                open={mobileOpen}
                onClose={() => setMobileOpen(false)}
                ModalProps={{ keepMounted: true }}
                sx={{
                    display: { xs: 'block', md: 'none' },
                    '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' }
                }}
            >
                {drawerContent}
            </Drawer>

            {/* Desktop: permanent */}
            <Drawer
                variant="permanent"
                sx={{
                    display: { xs: 'none', md: 'block' },
                    '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' }
                }}
                open
            >
                {drawerContent}
            </Drawer>

            <Box
                component="main"
                sx={{
                    backgroundColor: (theme) =>
                        theme.palette.mode === 'light'
                            ? theme.palette.grey[100]
                            : theme.palette.background.default,
                    flexGrow: 1,
                    height: '100vh',
                    overflow: 'auto',
                    overflowX: 'hidden',
                    ml: { md: `${drawerWidth}px` }
                }}
            >
                <Toolbar />
                <Box sx={{ px: { xs: 1.5, sm: 2, md: 3, lg: 4 }, py: { xs: 2, sm: 3, md: 4 }, maxWidth: 1400, mx: 'auto', width: '100%' }}>
                    <Outlet />
                </Box>
            </Box>

            <Snackbar
                open={reminderOpen}
                autoHideDuration={8000}
                onClose={() => setReminderOpen(false)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert onClose={() => setReminderOpen(false)} severity="info" sx={{ width: '100%', mt: 8 }}>
                    Don't forget to start your work timer for today!
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default MainLayout;
