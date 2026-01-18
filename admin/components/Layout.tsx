import React from 'react';
import { Sidebar } from './Sidebar';

interface LayoutProps {
    children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: '#f9fafb' }}>
            <Sidebar />
            <main style={{
                flex: 1,
                marginLeft: '240px',
                padding: '32px',
                minHeight: '100vh',
            }}>
                {children}
            </main>
        </div>
    );
};
