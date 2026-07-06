import { Router, Route, Switch, Redirect } from "wouter";
import HomePage from './pages/HomePage';
import AdminPage from './pages/AdminPage';
import CartPage from './pages/CartPage';
import OrderPage from './pages/OrderPage';
import PaymentPage from './pages/PaymentPage';
import OrderHistoryPage from './pages/OrderHistoryPage';
import LoginPage from './pages/LoginPage';
import MyPage from './pages/MyPage';
import CustomerServicePage from './pages/CustomerServicePage';
import ChatWidget from './components/ChatWidget';
import { CategoryConsole } from './features/category/components/CategoryConsole';
import DevPlayground from './pages/playground/DevPlayground';
import IsolatedInventoryPlayground from './pages/playground/IsolatedInventoryPlayground';
import { ProductDetailPage } from './features/product/components/ProductDetailPage';


function AdminRoute() {
  const stored = localStorage.getItem('grmarket_user');
  const user = stored ? JSON.parse(stored) : null;
  if (!user) return <Redirect to="/login" />;
  if (user.role !== '2') return <Redirect to="/" />;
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
        <Route path="/dev/playground/category" component={CategoryConsole} />
        <Route path="/dev/playground/isolated" component={IsolatedInventoryPlayground} />
        <Route path="/dev/playground" component={DevPlayground} />
        <Route path="/" component={HomePage} />
        <Route path="/product" component={ProductDetailPage}/>
      </Switch>
      <ChatWidget />
    </Router>
  );
}

export default App;

