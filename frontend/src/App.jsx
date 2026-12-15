import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/common/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { SiteConfigProvider } from "./context/SiteConfigContext";

import PublicLayout from "./layouts/PublicLayout";
import AdminLayout from "./layouts/AdminLayout";

// Public Pages
import Home from "./pages/Home";
import About from "./pages/About";
import Properties from "./pages/Properties";
import PropertyDetail from "./pages/PropertyDetail";
import ConventionHall from "./pages/ConventionHall";
import Resort from "./pages/Resort";
import Rooms from "./pages/Rooms";
import Gallery from "./pages/Gallery";
import Contact from "./pages/Contact";

// Admin Pages
import Login from "./admin/Login";
import Dashboard from "./admin/Dashboard";
import BookingCalendar from "./admin/BookingCalendar";
import InquiryManagement from "./admin/InquiryManagement";
import BookingManagement from "./admin/BookingManagement";
import ConventionHallAdmin from "./admin/ConventionHallAdmin";
import ResortAdmin from "./admin/ResortAdmin";
import RoomsAdmin from "./admin/RoomsAdmin";
import PaymentManagement from "./admin/PaymentManagement";
import CustomerManagement from "./admin/CustomerManagement";
import PropertyManagement from "./admin/PropertyManagement";
import GalleryManagement from "./admin/GalleryManagement";
import AmenitiesManagement from "./admin/AmenitiesManagement";
import ContentManagement from "./admin/ContentManagement";
import Reports from "./admin/Reports";
import StaffManagement from "./admin/StaffManagement";
import Settings from "./admin/Settings";

export default function App() {
  return (
    <AuthProvider>
      <SiteConfigProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Website */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/properties" element={<Properties />} />
              <Route path="/properties/:slug" element={<PropertyDetail />} />
              <Route path="/convention-hall" element={<ConventionHall />} />
              <Route path="/resort" element={<Resort />} />
              <Route path="/rooms" element={<Rooms />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/contact" element={<Contact />} />
            </Route>

            {/* Admin Auth */}
            <Route path="/admin/login" element={<Login />} />

            {/* Protected Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="calendar" element={<BookingCalendar />} />
              <Route path="inquiries" element={<InquiryManagement />} />
              <Route path="bookings" element={<BookingManagement />} />
              <Route path="convention-hall" element={<ConventionHallAdmin />} />
              <Route path="resort" element={<ResortAdmin />} />
              <Route path="rooms" element={<RoomsAdmin />} />
              <Route path="payments" element={<PaymentManagement />} />
              <Route path="customers" element={<CustomerManagement />} />
              <Route path="properties" element={<PropertyManagement />} />
              <Route path="gallery" element={<GalleryManagement />} />
              <Route path="amenities" element={<AmenitiesManagement />} />
              <Route path="content" element={<ContentManagement />} />
              <Route path="reports" element={<Reports />} />
              <Route
                path="staff"
                element={
                  <ProtectedRoute requireSuperAdmin>
                    <StaffManagement />
                  </ProtectedRoute>
                }
              />
              <Route path="settings" element={<Settings />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SiteConfigProvider>
    </AuthProvider>
  );
}
