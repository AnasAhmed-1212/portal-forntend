import { lazy, Suspense } from "react";
import { WorkspaceFeedback } from "@/components/shared/WorkspaceFeedback";
import { RouteLoading } from "@/components/shared/RouteLoading";
import {BrowserRouter, Routes, Route , Navigate} from 'react-router-dom';
import { useAuth } from './context/authContext.jsx';
import Login from './pages/Login.jsx';
const AdminDashboard = lazy(() => import("./pages/AdminDashboard.jsx"));
const SellerDashboard = lazy(() => import("./pages/SellerDashboard.jsx"));
import PrivateRoute from './utils/PrivateRoute.jsx';
import RoleBaseRoute from './utils/RoleBaseRoute.jsx';
const AdminSummary = lazy(() => import("./components/dashboard/AdminSummary.jsx"));
const SellerSummary = lazy(() => import("./components/dashboard/SellerSummary.jsx"));
const ListOfBuyer = lazy(() => import("./components/buyer/buyerList.jsx"));
const AddBuyer = lazy(() => import("./components/buyer/addBuyer.jsx"));
const BuyerEdit = lazy(() => import("./components/buyer/buyerEdit.jsx"));
const ItemsList = lazy(() => import("./components/items/ItemsList.jsx"));
const AddItems = lazy(() => import("./components/items/addItems.jsx"));
const EditItems = lazy(() => import("./components/items/EditItems.jsx"));
const InvoiceList = lazy(() => import("./components/invoice/list.jsx"));
const AddInvoice = lazy(() => import("./components/invoice/add.jsx"));
const InvoicePdf = lazy(() => import("./components/invoice/invoicePdf.jsx"));
const UserList = lazy(() => import("./components/user/userList.jsx"));
const AddUser = lazy(() => import("./components/user/addUser.jsx"));
const EditUser = lazy(() => import("./components/user/editUser.jsx"));
const SellerList = lazy(() => import("./components/seller/sellerList.jsx"));
const AddSeller = lazy(() => import("./components/seller/addSeller.jsx"));
const EditSeller = lazy(() => import("./components/seller/editSeller.jsx"));
const SandboxPanel = lazy(() => import("./components/sandbox/SandboxPanel.jsx"));
import PetroleumAccess from './components/petroleum/PetroleumAccess.jsx';
const PetroleumList = lazy(() => import("./components/petroleum/PetroleumList.jsx"));
const PetroleumEditor = lazy(() => import("./components/petroleum/PetroleumEditor.jsx"));
import { LoaderCircle } from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';


function App() {
  const { loading, user } = useAuth();
  const homeRoute = user?.role === "admin" ? "/admin-dashboard" : "/seller-dashboard";

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl border bg-card shadow-sm">
            <LoaderCircle className="size-5 animate-spin text-primary" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <WorkspaceFeedback>
     <BrowserRouter>
      <Suspense fallback={<RouteLoading />}>
      <Routes>
      <Route path="/" element={<Navigate to={user ? homeRoute : "/login"} />}></Route>
      <Route path="/login" element={<Login/>}></Route>
      <Route path="/unauthorized" element={<Navigate to={user ? homeRoute : "/login"} />}></Route>
      <Route path="/admin-dashboard" element={
        <PrivateRoute>
          <RoleBaseRoute requiredRole={["admin"]}>
            <AdminDashboard/>
          </RoleBaseRoute>
        </PrivateRoute>


        }>

          <Route index element={<AdminSummary/>}></Route>

          <Route path="/admin-dashboard/users" element={<UserList />}></Route>
          <Route path="/admin-dashboard/users/add" element={<AddUser />}></Route>
          <Route path="/admin-dashboard/users/:id" element={<EditUser />} />

          <Route path="/admin-dashboard/seller" element={<SellerList />}></Route>
          <Route path="/admin-dashboard/seller/add" element={<AddSeller />}></Route>
          <Route path="/admin-dashboard/seller/:id" element={<EditSeller />} />

          <Route path="/admin-dashboard/sandbox" element={<SandboxPanel />}></Route>
          <Route path="/admin-dashboard/petroleum" element={<PetroleumList />} />
          <Route path="/admin-dashboard/petroleum/new" element={<PetroleumEditor />} />
          <Route path="/admin-dashboard/petroleum/:id" element={<PetroleumEditor />} />

          <Route path="/admin-dashboard/buyer/add/" element={<ListOfBuyer />}></Route>
          <Route path="/admin-dashboard/buyer/adding/" element={<AddBuyer />}></Route>
          <Route path="/admin-dashboard/buyer/:id" element={<BuyerEdit />} />

          <Route path="/admin-dashboard/items" element={<ItemsList />}></Route>
          <Route path="/admin-dashboard/items/add" element={<AddItems />}></Route>
          <Route path="/admin-dashboard/items/:id" element={<EditItems />} />

          <Route path="/admin-dashboard/invoice" element={<InvoiceList />}></Route>
          <Route path="/admin-dashboard/invoice/add" element={<AddInvoice />}></Route>
          <Route path="/admin-dashboard/invoice/edit/:id" element={<AddInvoice />}></Route>
          <Route path="/admin-dashboard/invoice/view/:id" element={<InvoicePdf />}></Route>
        </Route>

        {/* Seller Dashboard Routes */}
        <Route path="/seller-dashboard" element={
          <PrivateRoute>
            <RoleBaseRoute requiredRole={["Employee"]}>
              <SellerDashboard/>
            </RoleBaseRoute>
          </PrivateRoute>
        }>
          <Route index element={<SellerSummary/>}></Route>
          <Route path="/seller-dashboard/petroleum" element={<PetroleumAccess><PetroleumList /></PetroleumAccess>} />
          <Route path="/seller-dashboard/petroleum/new" element={<PetroleumAccess><PetroleumEditor /></PetroleumAccess>} />
          <Route path="/seller-dashboard/petroleum/:id" element={<PetroleumAccess><PetroleumEditor /></PetroleumAccess>} />
          <Route path="/seller-dashboard/buyer/add/" element={<ListOfBuyer />}></Route>
          <Route path="/seller-dashboard/buyer/adding/" element={<AddBuyer />}></Route>
          <Route path="/seller-dashboard/buyer/:id" element={<BuyerEdit />} />
          <Route path="/seller-dashboard/items" element={<ItemsList />}></Route>
          <Route path="/seller-dashboard/items/add" element={<AddItems />}></Route>
          <Route path="/seller-dashboard/items/:id" element={<EditItems />} />
          <Route path="/seller-dashboard/invoice" element={<InvoiceList />}></Route>
          <Route path="/seller-dashboard/invoice/add" element={<AddInvoice />}></Route>
          <Route path="/seller-dashboard/invoice/edit/:id" element={<AddInvoice />}></Route>
          <Route path="/seller-dashboard/invoice/view/:id" element={<InvoicePdf />}></Route>
        </Route>

      </Routes>
      </Suspense>
     </BrowserRouter>
      </WorkspaceFeedback>
    </TooltipProvider>
  );
}

export default App
