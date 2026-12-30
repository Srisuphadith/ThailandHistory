import type { RouteObject } from 'react-router';
import { Layout } from './components/Layout.tsx';
import { BackgroundPage } from './pages/BackgroundPage.tsx';
import { ConstitutionsPage } from './pages/ConstitutionsPage.tsx';
import { CoupPage } from './pages/CoupPage.tsx';
import { ElectionsPage } from './pages/ElectionsPage.tsx';
import { GlossaryPage } from './pages/GlossaryPage.tsx';
import { MethodPage } from './pages/MethodPage.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { ReferencesPage } from './pages/ReferencesPage.tsx';
import { SearchPage } from './pages/SearchPage.tsx';
import { StartPage } from './pages/StartPage.tsx';
import { TermPage } from './pages/TermPage.tsx';
import { TimelinePage } from './pages/TimelinePage.tsx';

export const routes: RouteObject[] = [{
  element: <Layout />,
  children: [
    { index: true, element: <TimelinePage /> },
    { path: 'start', element: <StartPage /> },
    { path: 'before-2475', element: <BackgroundPage /> },
    { path: 'constitutions', element: <ConstitutionsPage /> },
    { path: 'elections', element: <ElectionsPage /> },
    { path: 'glossary', element: <GlossaryPage /> },
    { path: 'term/:id', element: <TermPage /> },
    { path: 'coup/:id', element: <CoupPage /> },
    { path: 'search', element: <SearchPage /> },
    { path: 'references', element: <ReferencesPage /> },
    { path: 'method', element: <MethodPage /> },
    { path: '*', element: <NotFound /> },
  ],
}];
