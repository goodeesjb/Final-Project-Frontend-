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
import DevPlayground from './pages/playground/DevPlayground';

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
        <Route path="/dev/playground" component={DevPlayground} />
        {/* <Route path="/search" component={SearchPage} /> */}
        <Route path="/" component={HomePage} />
      </Switch>
      <ChatWidget />
    </Router>
  );
}

export default App;

