import { useState } from 'react';
import { Cursor } from './components/Cursor';
import { IntroLoader } from './components/IntroLoader';
import { Navbar } from './components/Navbar';
import { useLenis } from './hooks/useLenis';
import { DataSources } from './sections/DataSources';
import { Demo } from './sections/Demo';
import { FinalCTA } from './sections/FinalCTA';
import { Footer } from './sections/Footer';
import { Hero } from './sections/Hero';
import { Pillars } from './sections/Pillars';
import { Pricing } from './sections/Pricing';
import { Problem } from './sections/Problem';

export default function App(): JSX.Element {
  const [introDone, setIntroDone] = useState(false);
  useLenis();

  return (
    <>
      {!introDone && <IntroLoader onDone={() => setIntroDone(true)} />}
      <Cursor />
      <Navbar />
      <main>
        <Hero introDone={introDone} />
        <Problem />
        <Pillars />
        <Demo />
        <Pricing />
        <DataSources />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
