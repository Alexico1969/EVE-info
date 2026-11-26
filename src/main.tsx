import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/rajdhani/500.css';
import '@fontsource/rajdhani/600.css';
import '@fontsource/rajdhani/700.css';
import './styles/theme.css';
import { DataProvider } from './lib/store';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { CategoryPage } from './pages/CategoryPage';
import { EntryPage } from './pages/EntryPage';
import { EditEntryPage } from './pages/EditEntryPage';
import { SearchPage } from './pages/SearchPage';
import { SettingsPage } from './pages/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ItemPage } from './pages/ItemPage';
import { SystemPage } from './pages/SystemPage';
import { GameProvider } from './lib/game';

// HashRouter so routing also works when Electron loads the build from file://
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DataProvider>
      <GameProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="category/:id" element={<CategoryPage />} />
            <Route path="entry/:id" element={<EntryPage />} />
            <Route path="entry/:id/edit" element={<EditEntryPage />} />
            <Route path="new" element={<EditEntryPage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="item/:id" element={<ItemPage />} />
            <Route path="system/:id" element={<SystemPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
      </GameProvider>
    </DataProvider>
  </StrictMode>,
);
