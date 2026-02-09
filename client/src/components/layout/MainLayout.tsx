import React, { useState, useEffect } from 'react';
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
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { useThemeMode } from '../../theme/ThemeProvider';
import type { RootState } from '../../store/store';
import api from '../../services/api';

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

const MainLayout: React.FC = () => {
    const [open, setOpen] = useState(true);
    const [isClientOnly, setIsClientOnly] = useState(false);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const { mode, toggleTheme } = useThemeMode();
    const { user } = useSelector((state: RootState) => state.auth);
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    // Check if user is a client-only user (only has CLIENT roles in all projects)
    useEffect(() => {
        const checkClientStatus = async () => {
            if (!user?.id) return;

            // Admin users are never client-only
            if (user.globalRole === 'ADMIN') {
                setIsClientOnly(false);
                return;
            }

            try {
                // Fetch projects the user is a member of
                const response = await api.get('/projects');
                const projects = response.data;

                if (projects.length === 0) {
                    setIsClientOnly(false);
                    return;
                }

                // Check each project for the user's role
                let allClientRoles = true;
                for (const project of projects) {
                    try {
                        const membersResponse = await api.get(`/users/project/${project.id}/members`);
                        const members = membersResponse.data;
                        const userMember = members.find((m: any) => m.userId === user.id);

                        if (userMember && userMember.role !== 'CLIENT') {
                            allClientRoles = false;
                            break;
                        }
                    } catch {
                        // If we get 403, user might be a client for this project
                        // Continue checking other projects
                    }
                }

                setIsClientOnly(allClientRoles && projects.length > 0);
            } catch (error) {
                console.error('Error checking client status:', error);
                setIsClientOnly(false);
            }
        };

        checkClientStatus();
    }, [user?.id, user?.globalRole]);

    useEffect(() => {
        // Close drawer automatically on mobile when navigating
        if (isMobile) {
            setOpen(false);
        }
    }, [location.pathname, isMobile]);

    // Check if a path is currently active
    const isActive = (path: string) => {
        if (path === '/') {
            return location.pathname === '/';
        }
        return location.pathname.startsWith(path);
    };

    // Get active styles for nav items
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

    return (
        <Box sx={{ display: 'flex' }}>
            <CssBaseline />
            <AppBar position="absolute" open={open && !isMobile}>
                <Toolbar
                    sx={{
                        pr: '24px',
                    }}
                >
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
                        sx={{ flexGrow: 1, fontWeight: 700 }}
                    >
                        Logistics Management
                    </Typography>
                    <Typography variant="body1" sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>
                        {user?.firstName} {user?.lastName} ({user?.globalRole})
                    </Typography>
                    <IconButton
                        color="inherit"
                        onClick={toggleTheme}
                        sx={{ mr: 1 }}
                    >
                        {mode === 'dark' ? <Brightness7Icon /> : <Brightness4Icon />}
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
                    <List component="nav">
                        {/* Nav Items (Same as before) */}
                        <ListItemButton
                            onClick={() => navigate('/')}
                            sx={getNavItemSx('/')}
                        >
                            <ListItemIcon sx={{ color: isActive('/') ? '#3b82f6' : 'inherit' }}>
                                <DashboardIcon />
                            </ListItemIcon>
                            <ListItemText primary="Dashboard" />
                        </ListItemButton>
                        <ListItemButton
                            onClick={() => navigate('/projects')}
                            sx={getNavItemSx('/projects')}
                        >
                            <ListItemIcon sx={{ color: isActive('/projects') ? '#3b82f6' : 'inherit' }}>
                                <LayersIcon />
                            </ListItemIcon>
                            <ListItemText primary="Projects" />
                        </ListItemButton>
                        {!isClientOnly && (
                            <>
                                <ListItemButton
                                    onClick={() => navigate('/tasks')}
                                    sx={getNavItemSx('/tasks')}
                                >
                                    <ListItemIcon sx={{ color: isActive('/tasks') ? '#3b82f6' : 'inherit' }}>
                                        <AssignmentIcon />
                                    </ListItemIcon>
                                    <ListItemText primary="Tasks" />
                                </ListItemButton>
                                <ListItemButton
                                    onClick={() => navigate('/bugs')}
                                    sx={getNavItemSx('/bugs')}
                                >
                                    <ListItemIcon sx={{ color: isActive('/bugs') ? '#3b82f6' : 'inherit' }}>
                                        <BugReportIcon />
                                    </ListItemIcon>
                                    <ListItemText primary="Bugs" />
                                </ListItemButton>
                                <ListItemButton
                                    onClick={() => navigate('/team')}
                                    sx={getNavItemSx('/team')}
                                >
                                    <ListItemIcon sx={{ color: isActive('/team') ? '#3b82f6' : 'inherit' }}>
                                        <GroupIcon />
                                    </ListItemIcon>
                                    <ListItemText primary="Team" />
                                </ListItemButton>
                            </>
                        )}

                        {(user?.globalRole === 'ADMIN' || user?.globalRole === 'PROJECT_MANAGER') && (
                            <ListItemButton
                                onClick={() => navigate('/users')}
                                sx={getNavItemSx('/users')}
                            >
                                <ListItemIcon sx={{ color: isActive('/users') ? '#3b82f6' : 'inherit' }}>
                                    <PersonIcon />
                                </ListItemIcon>
                                <ListItemText primary="Users" />
                            </ListItemButton>
                        )}
                    </List>
                </Drawer>
            )}

            {/* Mobile Drawer */}
            {isMobile && (
                <MuiDrawer
                    variant="temporary"
                    open={open}
                    onClose={toggleDrawer}
                    ModalProps={{
                        keepMounted: true, // Better open performance on mobile.
                    }}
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
                    <List component="nav">
                        <ListItemButton
                            onClick={() => { navigate('/'); toggleDrawer(); }}
                            sx={getNavItemSx('/')}
                        >
                            <ListItemIcon sx={{ color: isActive('/') ? '#3b82f6' : 'inherit' }}>
                                <DashboardIcon />
                            </ListItemIcon>
                            <ListItemText primary="Dashboard" />
                        </ListItemButton>
                        <ListItemButton
                            onClick={() => { navigate('/projects'); toggleDrawer(); }}
                            sx={getNavItemSx('/projects')}
                        >
                            <ListItemIcon sx={{ color: isActive('/projects') ? '#3b82f6' : 'inherit' }}>
                                <LayersIcon />
                            </ListItemIcon>
                            <ListItemText primary="Projects" />
                        </ListItemButton>
                        {!isClientOnly && (
                            <>
                                <ListItemButton
                                    onClick={() => { navigate('/tasks'); toggleDrawer(); }}
                                    sx={getNavItemSx('/tasks')}
                                >
                                    <ListItemIcon sx={{ color: isActive('/tasks') ? '#3b82f6' : 'inherit' }}>
                                        <AssignmentIcon />
                                    </ListItemIcon>
                                    <ListItemText primary="Tasks" />
                                </ListItemButton>
                                <ListItemButton
                                    onClick={() => { navigate('/bugs'); toggleDrawer(); }}
                                    sx={getNavItemSx('/bugs')}
                                >
                                    <ListItemIcon sx={{ color: isActive('/bugs') ? '#3b82f6' : 'inherit' }}>
                                        <BugReportIcon />
                                    </ListItemIcon>
                                    <ListItemText primary="Bugs" />
                                </ListItemButton>
                                <ListItemButton
                                    onClick={() => { navigate('/team'); toggleDrawer(); }}
                                    sx={getNavItemSx('/team')}
                                >
                                    <ListItemIcon sx={{ color: isActive('/team') ? '#3b82f6' : 'inherit' }}>
                                        <GroupIcon />
                                    </ListItemIcon>
                                    <ListItemText primary="Team" />
                                </ListItemButton>
                            </>
                        )}

                        {(user?.globalRole === 'ADMIN' || user?.globalRole === 'PROJECT_MANAGER') && (
                            <ListItemButton
                                onClick={() => { navigate('/users'); toggleDrawer(); }}
                                sx={getNavItemSx('/users')}
                            >
                                <ListItemIcon sx={{ color: isActive('/users') ? '#3b82f6' : 'inherit' }}>
                                    <PersonIcon />
                                </ListItemIcon>
                                <ListItemText primary="Users" />
                            </ListItemButton>
                        )}
                    </List>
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
                    // Only add left margin on desktop when drawer is open
                    ...(open && !isMobile && {
                        marginLeft: 0,
                        // The AppBar shifts the content? No, MainLayout structure has AppBar and Drawer as siblings.
                        // The original implemented logic might rely on the Drawer's width pushing content?
                        // Actually flexGrow: 1 takes available space. 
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
