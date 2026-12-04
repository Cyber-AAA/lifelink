// Routes and sidebar layout for the admin app
import { Routes, Route } from 'react-router-dom';
import SidebarLayout from './components/SidebarLayout';
import DashboardPage from './pages/DashboardPage';
import RequestsPage from './pages/RequestsPage';
import HospitalsPage from './pages/HospitalsPage';
import StockPage from './pages/StockPage';
import CampsPage from './pages/CampsPage';
import DonorsPage from './pages/DonorsPage';
import ReportsPage from './pages/ReportsPage';
import VerificationPage from './pages/VerificationPage';
import UsersPage from './pages/UsersPage';
import FraudPage from './pages/FraudPage';

export default function App() {
  return (
    <SidebarLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/requests" element={<RequestsPage />} />
        <Route path="/hospitals" element={<HospitalsPage />} />
        <Route path="/stock" element={<StockPage />} />
        <Route path="/camps" element={<CampsPage />} />
        <Route path="/donors" element={<DonorsPage />} />
        <Route path="/verification" element={<VerificationPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/fraud" element={<FraudPage />} />
        <Route path="/reports" element={<ReportsPage />} />
      </Routes>
    </SidebarLayout>
  );
}
