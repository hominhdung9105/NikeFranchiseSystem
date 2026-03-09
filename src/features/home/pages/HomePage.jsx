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

const HomePage = () => {
  return (
    <MainLayout>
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
      <CTASection />
    </MainLayout>
  );
};

export default HomePage;
