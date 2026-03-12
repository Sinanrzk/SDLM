import React from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store/store';
import PersonalPerformance from './PersonalPerformance.tsx';
import TeamPerformance from './TeamPerformance.tsx';
import { Fade } from '@mui/material';

const PerformanceIndex: React.FC = () => {
    const { user } = useSelector((state: RootState) => state.auth);
    const userRole = user?.globalRole || 'DEVELOPER';
    const isAdminOrPM = userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER';

    if (isAdminOrPM) {
        return (
            <Fade in timeout={400}>
                <div>
                    <TeamPerformance />
                </div>
            </Fade>
        );
    }

    return (
        <Fade in timeout={400}>
            <div>
                <PersonalPerformance />
            </div>
        </Fade>
    );
};

export default PerformanceIndex;
