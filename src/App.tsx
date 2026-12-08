import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Ringkasan from './pages/Ringkasan';
import Reminder from './pages/Reminder';
import Siklus from './pages/Siklus';
import Campaign from './pages/Campaign';
import Donatur from './pages/Donatur';
import Segmen from './pages/Segmen';
import SumberData from './pages/SumberData';
import Kepatuhan from './pages/Kepatuhan';
import Model from './pages/Model';
import Pengaturan from './pages/Pengaturan';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Ringkasan />} />
        <Route path="reminder" element={<Reminder />} />
        <Route path="siklus" element={<Siklus />} />
        <Route path="campaign" element={<Campaign />} />
        <Route path="donatur" element={<Donatur />} />
        <Route path="donatur/:id" element={<Donatur />} />
        <Route path="segmen" element={<Segmen />} />
        <Route path="sumber-data" element={<SumberData />} />
        <Route path="kepatuhan" element={<Kepatuhan />} />
        <Route path="model" element={<Model />} />
        <Route path="pengaturan" element={<Pengaturan />} />
      </Route>
    </Routes>
  );
}
