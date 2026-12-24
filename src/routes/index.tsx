import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { RequireAdmin, RequireSession } from './guards';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { MainLayout } from '../layouts';
import { HomePage } from '../features/home/pages/HomePage';
import { ProyectistasPage } from '../features/users/pages/ProyectistasPage';
import { TrabajosPage } from '../features/works/pages/TrabajosPage';
import { WorkDetailsPage } from '../features/works/pages/WorkDetailsPage';
import { BooksPage } from '../features/books/pages/BooksPage';
import { BookPage } from '../features/books/pages/BookPage';
import { SearchPage } from '../features/search/pages/SearchPage';
import { ProfilePage } from '../features/profile/pages/ProfilePage';
import { ActsCatalogPage } from '../features/acts/ActsCatalogPage';
import AuditHistoryPage from '../features/audit/pages/AuditHistoryPage';
import { NotificationsPage } from '../features/notifications/pages/NotificationsPage';

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <RequireSession />,
    children: [
      {
        path: '/',
        element: <MainLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/home" replace />,
          },
          {
            path: 'home',
            element: <HomePage />,
          },
          {
            path: 'works',
            element: <TrabajosPage />,
          },
          {
            path: 'works/:id',
            element: <WorkDetailsPage />,
          },
          {
            path: 'buscador',
            element: <SearchPage />,
          },
          {
            path: 'libros',
            element: <BooksPage />,
          },
          {
            path: 'libros/:id',
            element: <BookPage />,
          },
          {
            path: 'profile',
            element: <ProfilePage />,
          },
          {
            path: 'auditoria',
            element: <AuditHistoryPage />,
          },
          {
            path: 'notifications',
            element: <NotificationsPage />,
          },
          {
            element: <RequireAdmin />,
            children: [
              {
                path: 'proyectistas',
                element: <ProyectistasPage />,
              },
              {
                path: 'acts',
                element: <ActsCatalogPage />,
              },
            ],
          },
        ],
      },
    ],
  },
]);

export const AppRouter = () => {
  return <RouterProvider router={router} />;
};