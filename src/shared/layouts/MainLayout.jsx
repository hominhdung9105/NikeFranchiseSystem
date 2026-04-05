import React from 'react';
import Header from '@/shared/components/organisms/Header';
import Footer from '@/shared/components/organisms/Footer';

const MainLayout = ({ children, onJoinClick }) => {
  return (
    <div>
      <Header onJoinClick={onJoinClick} />
      <main>{children}</main>
      <Footer />
    </div>
  );
};

export default MainLayout;
