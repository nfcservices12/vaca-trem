import { lazy, Suspense } from 'react';
import { PublicLayout } from './components/Layout';
import { ToastProvider } from './components/overlay';
import { EmptyState, PageLoader } from './components/ui';
import { Link, useRoute, useScrollTopOnRoute } from './lib/router';
import { CartPage } from './pages/Cart';
import { Catalog } from './pages/Catalog';
import { Checkout } from './pages/Checkout';
import { CookieNotice, CookiesPage } from './pages/Cookies';
import { Home } from './pages/Home';
import { OrderDone } from './pages/OrderDone';
import { ProductPage } from './pages/Product';
import { CartProvider } from './state/cart';
import { StoreProvider } from './state/store';
import { UiProvider } from './state/ui';

// O painel só é baixado quando alguém abre /admin.
const AdminApp = lazy(() => import('./admin/AdminApp'));

export function App() {
  const route = useRoute();
  useScrollTopOnRoute(route.path);
  const [first, second] = route.segments;

  if (first === 'admin') {
    return (
      <ToastProvider>
        <Suspense fallback={<PageLoader label="Abrindo o painel…" />}>
          <AdminApp route={route} />
        </Suspense>
      </ToastProvider>
    );
  }

  let page;
  if (!first) page = <Home />;
  else if (first === 'catalogo') page = <Catalog route={route} />;
  else if (first === 'produto' && second) page = <ProductPage id={second} />;
  else if (first === 'carrinho') page = <CartPage />;
  else if (first === 'finalizar') page = <Checkout />;
  else if (first === 'cookies') page = <CookiesPage />;
  else if (first === 'pedido' && second) page = <OrderDone code={decodeURIComponent(second)} />;
  else
    page = (
      <EmptyState title="Página não encontrada">
        <Link to="/" className="font-semibold text-blood">Ir para o início</Link>
      </EmptyState>
    );

  return (
    <ToastProvider>
      <StoreProvider>
        <CartProvider>
          <UiProvider>
            <PublicLayout>{page}</PublicLayout>
            <CookieNotice />
          </UiProvider>
        </CartProvider>
      </StoreProvider>
    </ToastProvider>
  );
}
