import { Router, Route, Switch } from "wouter";
import HomePage from './pages/HomePage';
import AdminPage from './pages/AdminPage';
import CartPage from './pages/CartPage';
import OrderPage from './pages/OrderPage';
import PaymentPage from './pages/PaymentPage';
import OrderHistoryPage from './pages/OrderHistoryPage';
import LoginPage from './pages/LoginPage';
import MyPage from './pages/MyPage';
import CustomerServicePage from './pages/CustomerServicePage';
// import SearchPage from './pages/SearchPage';
import ChatWidget from './components/ChatWidget';
import { CategoryConsole } from './features/category/components/CategoryConsole';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import { ProductDetailPage } from './features/product/components/ProductDetailPage';


function AdminRoute() {
  return <AdminPage />;
}

function App() {
  return (
    <Router>
      <Switch>
        <Route path="/admin" component={AdminRoute} />
        <Route path="/cart" component={CartPage} />
        <Route path="/order" component={OrderPage} />
        <Route path="/payment" component={PaymentPage} />
        <Route path="/orders" component={OrderHistoryPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/mypage" component={MyPage} />
        <Route path="/customer-service" component={CustomerServicePage} />
        <Route path="/admin/category" component={CategoryConsole} />
        <Route path="/admin/inventory" component={AdminInventoryPage} />
        <Route path="/" component={HomePage} />
        <Route path="/product" component={ProductDetailPage}/>
      </Switch>
      <ChatWidget />
    </Router>
  );
}

export default App;


