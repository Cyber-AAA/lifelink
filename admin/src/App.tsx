import { Routes, Route } from 'react-router-dom';
import { Activity, BarChart3 } from 'lucide-react';

function Dashboard() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Activity className="w-6 h-6" /> LifeLink Admin
      </h1>
      <div className="mt-6">
        <BarChart3 className="w-8 h-8 text-blue-600" />
        <p className="text-sm text-gray-600 mt-2">Dashboard placeholder</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/*" element={<Dashboard />} />
    </Routes>
  );
}
