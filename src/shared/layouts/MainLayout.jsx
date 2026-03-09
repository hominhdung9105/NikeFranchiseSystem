import React from 'react';
import Header from '../components/organisms/Header';
import Footer from '../components/organisms/Footer';

const MainLayout = ({ children }) => {
  return (
    <div>
      <Header />
      <main>{children}</main>
      <Footer />
    </div>
  );
};

export default MainLayout;
