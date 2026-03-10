import React from 'react';
import MainLayout from '../../../shared/layouts/MainLayout';
import HeroBanner from '../components/HeroBanner';
import BrandStory from '../components/BrandStory';
import ConditionsSection from '../components/ConditionsSection';
import BenefitsSection from '../components/BenefitsSection';
import CostSection from '../components/CostSection';
import SuccessStories from '../components/SuccessStories';
import CTASection from '../components/CTASection';
import SectionDivider from '../components/SectionDivider';
import FallingShoes from '../components/FallingShoes';
import { useState } from 'react';
import FranchiseModal from '../components/FranchiseModal.jsx';

const HomePage = () => {
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <MainLayout onJoinClick={() => setModalOpen(true)}>
      <FallingShoes />
      <HeroBanner />
      <SectionDivider />
      <BrandStory />
      <SectionDivider variant="accent" />
      <ConditionsSection />
      <SectionDivider />
      <BenefitsSection />
      <SectionDivider variant="accent" />
      <CostSection />
      <SectionDivider />
      <SuccessStories />
      <CTASection onApplyClick={() => setModalOpen(true)} />
      <FranchiseModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </MainLayout>
  );
};

export default HomePage;
