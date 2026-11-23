import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import AboutPage from "./pages/AboutPage";
import CasePage from "./pages/CasePage";
import DataPage from "./pages/DataPage";
import LakePage from "./pages/LakePage";
import MapPage from "./pages/MapPage";
import MethodPage from "./pages/MethodPage";
import { EmptyState } from "./components/States";

// The five pages of SPECS §7, all inside the shared layout (header + disclaimer banner).
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<MapPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/lake/:id" element={<LakePage />} />
        <Route path="/case/:caseId" element={<CasePage />} />
        <Route path="/method" element={<MethodPage />} />
        <Route path="/data" element={<DataPage />} />
        <Route path="*" element={<EmptyState text="Page not found." />} />
      </Route>
    </Routes>
  );
}
