import React, { useState, useEffect, useCallback } from 'react';
import { styled, useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import CssBaseline from '@mui/material/CssBaseline';
import MuiDrawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import MuiAppBar, { type AppBarProps as MuiAppBarProps } from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Container from '@mui/material/Container';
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
import AssignmentIcon from '@mui/icons-material/Assignment';
import BugReportIcon from '@mui/icons-material/BugReport';
import LayersIcon from '@mui/icons-material/Layers';
import GroupIcon from '@mui/icons-material/Group';
import PersonIcon from '@mui/icons-material/Person';
import NotificationsIcon from '@mui/icons-material/Notifications';
import HistoryIcon from '@mui/icons-material/History';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import BarChartIcon from '@mui/icons-material/BarChart';
import ChatIcon from '@mui/icons-material/Chat';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { useThemeMode } from '../../theme/ThemeProvider';
import type { RootState } from '../../store/store';
import api from '../../services/api';
import GlobalSearch from '../GlobalSearch';


const drawerWidth: number = 240;

interface AppBarProps extends MuiAppBarProps {
    open?: boolean;
}

const AppBar = styled(MuiAppBar, {
    shouldForwardProp: (prop) => prop !== 'open',
})<AppBarProps>(({ theme, open }) => ({
    zIndex: theme.zIndex.drawer + 1,
    background: theme.palette.mode === 'dark'
        ? 'linear-gradient(135deg, #0f2137 0%, #152a46 100%)'
        : 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)',
    backdropFilter: 'blur(10px)',
    boxShadow: theme.palette.mode === 'dark'
        ? '0 4px 24px rgba(0, 0, 0, 0.5), 0 0 40px rgba(59, 130, 246, 0.1)'
        : '0 4px 24px rgba(30, 64, 175, 0.25)',
    borderBottom: theme.palette.mode === 'dark'
        ? '1px solid rgba(59, 130, 246, 0.15)'
        : 'none',
    transition: theme.transitions.create(['width', 'margin'], {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
    }),
    ...(open && {
        marginLeft: drawerWidth,
        width: `calc(100% - ${drawerWidth}px)`,
        transition: theme.transitions.create(['width', 'margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
        }),
    }),
}));

const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' })(
    ({ theme, open }) => ({
        '& .MuiDrawer-paper': {
            position: 'relative',
            whiteSpace: 'nowrap',
            width: drawerWidth,
            background: theme.palette.mode === 'dark'
                ? 'linear-gradient(180deg, #0f2137 0%, #0a1628 100%)'
                : '#ffffff',
            borderRight: theme.palette.mode === 'dark'
                ? '1px solid rgba(59, 130, 246, 0.12)'
                : '1px solid #e2e8f0',
            transition: theme.transitions.create('width', {
                easing: theme.transitions.easing.sharp,
                duration: theme.transitions.duration.enteringScreen,
            }),
            boxSizing: 'border-box',
            ...(!open && {
                overflowX: 'hidden',
                transition: theme.transitions.create('width', {
                    easing: theme.transitions.easing.sharp,
                    duration: theme.transitions.duration.leavingScreen,
                }),
                width: theme.spacing(7),
                [theme.breakpoints.up('sm')]: {
                    width: theme.spacing(9),
                },
            }),
        },
    }),
);

const roleColorMap: Record<string, string> = {
    ADMIN: '#ef4444',
    PROJECT_MANAGER: '#8b5cf6',
    DEVELOPER: '#3b82f6',
    TESTER: '#f59e0b',
    USER: '#6b7280',
};

const MainLayout: React.FC = () => {
    const [open, setOpen] = useState(true);
    const [unreadCount, setUnreadCount] = useState(0);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const { mode, toggleTheme } = useThemeMode();
    const { user } = useSelector((state: RootState) => state.auth);
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    const userRole = user?.globalRole || 'USER';
    const isAdminOrPM = userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER';

    const fetchUnreadCount = useCallback(async () => {
        try {
            const response = await api.get('/notifications');
            setUnreadCount(response.data.unreadCount || 0);
        } catch (error) {
            // silently fail
        }
    }, []);

    useEffect(() => {
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, [fetchUnreadCount]);

    useEffect(() => {
        if (isMobile) {
            setOpen(false);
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

    const toggleDrawer = () => {
        setOpen(!open);
    };

    const handleLogout = () => {
        dispatch(logout());
        navigate('/login');
    };

    const navItems = [
        { path: '/', label: 'Dashboard', icon: <DashboardIcon />, show: true },
        { path: '/projects', label: 'Projects', icon: <LayersIcon />, show: true },
        { path: '/tasks', label: 'Tasks', icon: <AssignmentIcon />, show: true },
        { path: '/bugs', label: 'Bugs', icon: <BugReportIcon />, show: true },
        { path: '/team', label: 'Team', icon: <GroupIcon />, show: true },
        { path: '/users', label: 'Users', icon: <PersonIcon />, show: isAdminOrPM },
        { path: '/activity', label: 'Activity', icon: <HistoryIcon />, show: isAdminOrPM },
        { path: '/notifications', label: 'Notifications', icon: <Badge badgeContent={unreadCount} color="error" max={99}><NotificationsIcon /></Badge>, show: true },
        { path: '/calendar', label: 'Calendar', icon: <CalendarTodayIcon />, show: true },
        { path: '/analytics', label: 'Analytics', icon: <BarChartIcon />, show: isAdminOrPM },
        { path: '/chat', label: 'Chat', icon: <ChatIcon />, show: true },
    ];

    const renderNavItems = (withToggle = false) => (
        <List component="nav">
            {navItems.filter(item => item.show).map(item => (
                <ListItemButton
                    key={item.path}
                    onClick={() => {
                        navigate(item.path);
                        if (withToggle) toggleDrawer();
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
    );

    return (
        <Box sx={{ display: 'flex' }}>
            <CssBaseline />
            <AppBar position="absolute" open={open && !isMobile}>
                <Toolbar sx={{ pr: '24px' }}>
                    <IconButton
                        edge="start"
                        color="inherit"
                        aria-label="open drawer"
                        onClick={toggleDrawer}
                        sx={{
                            marginRight: '36px',
                            ...(open && !isMobile && { display: 'none' }),
                        }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Typography
                        component="h1"
                        variant="h6"
                        color="inherit"
                        noWrap
                        sx={{ fontWeight: 700, mr: 2 }}
                    >
                        SDLM
                    </Typography>
                    <GlobalSearch />
                    <Box sx={{ flexGrow: 1 }} />
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body1" sx={{ display: { xs: 'none', sm: 'block' } }}>
                            {user?.firstName} {user?.lastName}
                        </Typography>
                        <Chip
                            label={userRole.replace('_', ' ')}
                            size="small"
                            sx={{
                                bgcolor: roleColorMap[userRole] || '#6b7280',
                                color: 'white',
                                fontWeight: 600,
                                fontSize: '0.7rem',
                                height: 24,
                                display: { xs: 'none', sm: 'flex' },
                            }}
                        />
                    </Box>
                    <IconButton
                        color="inherit"
                        onClick={toggleTheme}
                        sx={{ mr: 1 }}
                    >
                        {mode === 'dark' ? <Brightness7Icon /> : <Brightness4Icon />}
                    </IconButton>
                    <IconButton color="inherit" onClick={() => { navigate('/notifications'); fetchUnreadCount(); }}>
                        <Badge badgeContent={unreadCount} color="error" max={99}>
                            <NotificationsIcon />
                        </Badge>
                    </IconButton>
                    <IconButton color="inherit" onClick={() => navigate('/profile')}>
                        <PersonIcon />
                    </IconButton>
                    <IconButton color="inherit" onClick={handleLogout}>
                        <LogoutIcon />
                    </IconButton>
                </Toolbar>
            </AppBar>

            {/* Desktop Drawer */}
            {!isMobile && (
                <Drawer variant="permanent" open={open}>
                    <Toolbar
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            px: [1],
                        }}
                    >
                        <IconButton onClick={toggleDrawer}>
                            <ChevronLeftIcon />
                        </IconButton>
                    </Toolbar>
                    <Divider />
                    {renderNavItems()}
                </Drawer>
            )}

            {/* Mobile Drawer */}
            {isMobile && (
                <MuiDrawer
                    variant="temporary"
                    open={open}
                    onClose={toggleDrawer}
                    ModalProps={{ keepMounted: true }}
                    sx={{
                        display: { xs: 'block', md: 'none' },
                        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
                    }}
                >
                    <Toolbar sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', px: 1 }}>
                        <IconButton onClick={toggleDrawer}>
                            <ChevronLeftIcon />
                        </IconButton>
                    </Toolbar>
                    <Divider />
                    {renderNavItems(true)}
                </MuiDrawer>
            )}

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
                    transition: theme.transitions.create('margin', {
                        easing: theme.transitions.easing.sharp,
                        duration: theme.transitions.duration.leavingScreen,
                    }),
                    ...(open && !isMobile && {
                        marginLeft: 0,
                    }),
                }}
            >
                <Toolbar />
                <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                    <Outlet />
                </Container>
            </Box>
        </Box>
    );
};

export default MainLayout;
