import React from 'react';
import { Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import EditorPage from './pages/EditorPage';
import TemplatesPage from './pages/TemplatesPage';
import MyDesignsPage from './pages/MyDesignsPage';
import FontStudioPage from './pages/FontStudioPage';
import MyFontsPage from './pages/MyFontsPage';
import ExploreFontsPage from './pages/ExploreFontsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/editor" element={<EditorPage />} />
      <Route path="/editor/:id" element={<EditorPage />} />
      <Route path="/templates" element={<TemplatesPage />} />
      <Route path="/designs" element={<MyDesignsPage />} />
      <Route path="/font-studio" element={<FontStudioPage />} />
      <Route path="/font-studio/:id" element={<FontStudioPage />} />
      <Route path="/fonts" element={<MyFontsPage />} />
      <Route path="/explore-fonts" element={<ExploreFontsPage />} />
    </Routes>
  );
}
