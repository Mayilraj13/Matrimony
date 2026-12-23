import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './components/PublicLayout.jsx';
import Home from './pages/Home.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import PublicInfoPage, { publicPages } from './pages/PublicInfoPage.jsx';

const AppLayout = lazy(() => import('./components/AppLayout.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const ProfileCreate = lazy(() => import('./pages/ProfileCreate.jsx'));
const SearchProfiles = lazy(() => import('./pages/SearchProfiles.jsx'));
const Interests = lazy(() => import('./pages/Interests.jsx'));
const Shortlists = lazy(() => import('./pages/Shortlists.jsx'));
const RecentlyViewed = lazy(() => import('./pages/RecentlyViewed.jsx'));
const ProfileDetails = lazy(() => import('./pages/ProfileDetails.jsx'));
const ProfilePreview = lazy(() => import('./pages/ProfilePreview.jsx'));
const AccountSettings = lazy(() => import('./pages/AccountSettings.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));

export default function App() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 text-gray-600">Loading page…</div>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          {Object.entries(publicPages).map(([path, page]) => (
            <Route key={path} path={path} element={<PublicInfoPage page={page} />} />
          ))}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profiles/create" element={<ProfileCreate />} />
            <Route path="/profiles/me" element={<Navigate to="/profiles/create" replace />} />
            <Route path="/profiles/preview" element={<ProfilePreview />} />
            <Route path="/profiles/:id" element={<ProfileDetails />} />
            <Route path="/search" element={<SearchProfiles />} />
            <Route path="/interests" element={<Interests />} />
            <Route path="/shortlists" element={<Shortlists />} />
            <Route path="/recently-viewed" element={<RecentlyViewed />} />
            <Route path="/settings" element={<AccountSettings />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
