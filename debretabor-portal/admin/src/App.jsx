import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import DashboardLayout from './pages/DashboardLayout';
import Profile from './pages/Profile';
import NEWS from './pages/News';
import ComplaintsModule from './components/ComplaintsModule';
import DashboardHome from './pages/DashboardHome';
import TENDERS from './pages/Tenders';
import VACANCIES from './pages/Vacancies';
import Events from './pages/Events'
import Noticeboard from './pages/Noticeboard';
import PhotoGallery from './pages/PhotoGallery';
import VideoGallery from './pages/VideoGallery';
import Places from './pages/PlacesManagement';
import Business from './pages/DoingBusiness';
import Projects from './pages/ProjectsManagement';
import Council from './pages/CouncilManagement';
import Executive from './pages/SubCitiesAndExecutive';
import AboutCity from './pages/AboutCityManagement';
import CityFacts from './pages/CityFacts';
import Subscribers from './pages/Subscribers';
import UserManagement from './pages/UserManagement';
import ProtectedRoute from './components/ProtectedRoute';

const guarded = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin/login" element={<Login />} />

        {/* Everything under /admin needs a session; each page is then checked against the signed-in role
            (see auth.js). A role without permission sees the 403 Access Denied screen. */}
        <Route path="/admin" element={<ProtectedRoute path="/admin/dashboard"><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={guarded(<DashboardHome />)} />
          <Route path="profile" element={guarded(<Profile />)} />

          {/* comms_admin: announcements, media, explore */}
          <Route path="news" element={guarded(<NEWS />)} />
          <Route path="tenders" element={guarded(<TENDERS />)} />
          <Route path="vacancies" element={guarded(<VACANCIES />)} />
          <Route path="events" element={guarded(<Events />)} />
          <Route path="noticeboard" element={guarded(<Noticeboard />)} />
          <Route path="photogallery" element={guarded(<PhotoGallery />)} />
          <Route path="videogallery" element={guarded(<VideoGallery />)} />
          <Route path="places" element={guarded(<Places />)} />
          <Route path="business" element={guarded(<Business />)} />

          {/* project_admin / council_admin / gov_admin / service_admin */}
          <Route path="projects" element={guarded(<Projects />)} />
          <Route path="council" element={guarded(<Council />)} />
          <Route path="executive" element={guarded(<Executive key="executive" initialTab="executive" />)} />
          <Route path="subcities" element={guarded(<Executive key="subcities" initialTab="subcities" />)} />
          <Route path="complaints" element={guarded(<ComplaintsModule />)} />

          {/* super_admin only */}
          <Route path="about" element={guarded(<AboutCity />)} />
          <Route path="cityfacts" element={guarded(<CityFacts />)} />
          <Route path="subscribers" element={guarded(<Subscribers />)} />
          <Route path="users" element={guarded(<UserManagement />)} />

          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/admin/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
