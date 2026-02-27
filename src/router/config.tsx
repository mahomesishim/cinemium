import { lazy } from 'react';
import { RouteObject } from 'react-router-dom';

const HomePage = lazy(() => import('../pages/home/page'));
const BrowsePage = lazy(() => import('../pages/browse/page'));
const ManageContentPage = lazy(() => import('../pages/manage-content/page'));
const PlayerPage = lazy(() => import('../pages/player/page'));
const LoginPage = lazy(() => import('../pages/login/page'));
const SettingsPage = lazy(() => import('../pages/settings/page'));
const FriendsPage = lazy(() => import('../pages/friends/page'));
const MessagesPage = lazy(() => import('../pages/messages/page'));
const ShopPage = lazy(() => import('../pages/shop/page'));
const ProfilePage = lazy(() => import('../pages/profile/page'));
const NotFound = lazy(() => import('../pages/NotFound'));

const routes: RouteObject[] = [
  { path: '/', element: <HomePage /> },
  { path: '/browse', element: <BrowsePage /> },
  { path: '/manage-content', element: <ManageContentPage /> },
  { path: '/player/:id', element: <PlayerPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/settings', element: <SettingsPage /> },
  { path: '/friends', element: <FriendsPage /> },
  { path: '/messages', element: <MessagesPage /> },
  { path: '/shop', element: <ShopPage /> },
  { path: '/profile/:username', element: <ProfilePage /> },
  { path: '*', element: <NotFound /> },
];

export default routes;
